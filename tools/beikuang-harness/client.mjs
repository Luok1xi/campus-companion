import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';

export const DEFAULT_ROOT = String.raw`C:\Users\user\Documents\ChatGPT\New project\companion`;
export const SCOPES = ['persona','memories','tasks','plan','recent'];
const MAX_BYTES = 5 * 1024 * 1024;

export function localBase(value) {
  const url = new URL(value);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) throw new Error('北矿娘地址必须是 http://127.0.0.1:端口，禁止远程地址。');
  return url.origin;
}

export async function readBounded(response, limit = MAX_BYTES) {
  if (!response.body) return '';
  const reader = response.body.getReader();
  let bytes = 0;
  const chunks = [];
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > limit) throw new Error('本地服务响应过大，未返回任何截断的状态。');
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks).toString('utf8');
  } finally { await reader.cancel().catch(()=>{}); }
}

export function parseChatStream(text) {
  const events = text.replace(/\r\n/g,'\n').split('\n\n');
  let result;
  for (const block of events) {
    const kind = block.split('\n').find(x=>x.startsWith('event:'))?.slice(6).trim();
    const payload = block.split('\n').filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart()).join('\n');
    if (!payload || !['done','error'].includes(kind)) continue;
    const data = JSON.parse(payload);
    if (kind === 'error') throw new Error(String(data.error || '北矿娘对话失败。'));
    result = data;
  }
  if (!result || typeof result.text !== 'string') throw new Error('连接在完成回执前中断；可能已经执行部分操作。不要换新请求编号自动重发，请先检查原应用。');
  return result;
}

export class CompanionClient {
  #cookie = '';
  #csrf = '';
  #bootstrapPromise;
  constructor({base = process.env.BEIKUANG_URL || 'http://127.0.0.1:17839',
               root = process.env.BEIKUANG_ROOT || DEFAULT_ROOT,
               fetchImpl = fetch, timeoutMs = 180000} = {}) {
    this.base = localBase(base);
    this.root = resolve(root);
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
  }

  async identity() {
    const card = JSON.parse(await readFile(resolve(this.root,'vendor/airi/moyu-card.json'),'utf8'));
    return {id:card.id,name:card.name,nickname:card.nickname,kind:card.kind,
      aliases:card.aliases || [],formerNames:card.formerNames || [],tagline:card.tagline,
      identityVersion:card.identityVersion,
      prompt:[card.identity,card.personality,card.voice,card.care,card.interests,card.lore].filter(Boolean).join('\n'),
      source:'原北矿娘项目的角色卡；未建立第二份人格或数据库'};
  }

  async bootstrap() {
    if (this.#bootstrapPromise) return this.#bootstrapPromise;
    this.#bootstrapPromise = (async()=>{
      const res = await this.fetchImpl(this.base+'/api/bootstrap',{
        redirect:'error',signal:AbortSignal.timeout(Math.min(this.timeoutMs,15000))});
      if (!res.ok) throw new Error('北矿娘本地服务初始化失败（HTTP '+res.status+'）。');
      const cookie = res.headers.get('set-cookie')?.split(';')[0];
      const boot = JSON.parse(await readBounded(res));
      if (!/^miku_session=[a-f0-9]{64}$/.test(cookie || '') || !/^[a-f0-9]{64}$/.test(boot.csrf || ''))
        throw new Error('响应不是预期的北矿娘本机会话，拒绝继续。');
      this.#cookie = cookie;
      this.#csrf = boot.csrf;
      return boot;
    })();
    try { return await this.#bootstrapPromise; }
    finally { this.#bootstrapPromise = undefined; }
  }

  async request(path, {method='GET',body,refreshed=false} = {}) {
    if (!this.#cookie) await this.bootstrap();
    let response;
    try {
      response = await this.fetchImpl(this.base+path,{
        method,redirect:'error',headers:{Cookie:this.#cookie,
          ...(method==='POST'?{'Content-Type':'application/json','X-Miku-Token':this.#csrf}:{})},
        ...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(this.timeoutMs)});
    } catch {
      throw new Error(method==='POST'
        ? '未收到对话完成回执，可能已执行部分操作；请检查原应用。重试必须使用同一 requestId，连接工具不会自动重发。'
        : '无法访问北矿娘本地服务。请打开原北矿娘启动入口，确认 127.0.0.1:17839 可访问。');
    }
    // The original server rejects 403 before entering its action handlers.
    if (response.status === 403 && !refreshed) {
      await response.body?.cancel();
      await this.bootstrap();
      return this.request(path,{method,body,refreshed:true});
    }
    if (!response.ok) { await response.body?.cancel(); throw new Error('北矿娘请求失败（HTTP '+response.status+'）。'); }
    return response;
  }

  async status() {
    const res = await this.fetchImpl(this.base+'/health',{
      redirect:'error',signal:AbortSignal.timeout(Math.min(this.timeoutMs,10000))});
    const health = JSON.parse(await readBounded(res));
    if (!res.ok || health.app !== 'miku-local' || health.ready !== true) throw new Error('北矿娘原服务未就绪。');
    const boot = await this.bootstrap();
    const identity = await this.identity();
    return {service_ready:true,character:identity.name,identityVersion:identity.identityVersion,
      original_model_configured:boot.config?.deepseekConfigured === true,
      original_database_reused:true,workspace_root:this.root,base_url:this.base,
      chat_uses:'北矿娘原服务的模型与用量管理；Harness 模型用量另计',
      reminders:'仍由原北矿娘服务送达；连接工具不新增后台提醒或重复发送器'};
  }

  async context({scopes=['persona'],query='',limit=10}={}) {
    if (!Array.isArray(scopes) || scopes.length > SCOPES.length || scopes.some(x=>!SCOPES.includes(x))) throw new Error('未知上下文范围。');
    if (!Number.isInteger(limit) || limit < 1 || limit > 30 || typeof query !== 'string' || query.length > 200) throw new Error('上下文查询参数无效。');
    const res = await this.request('/api/state');
    const {state} = JSON.parse(await readBounded(res));
    if (!state || typeof state !== 'object') throw new Error('原服务未返回有效状态。');
    const result = {source:'北矿娘原服务实时状态',revision:state.revision};
    const matches = s=>!query || String(s || '').toLowerCase().includes(query.toLowerCase());
    if (scopes.includes('persona')) result.persona = {
      name:state.persona?.stable?.name,address:state.persona?.stable?.address,
      stage:state.persona?.stage,paused:state.persona?.paused,
      traits:state.persona?.stable?.traits};
    if (scopes.includes('memories')) result.memories = (state.memories || []).filter(m=>matches(m.content)).slice(-limit)
      .map(({id,content,category,confirmed,source,at})=>({id,content,category,confirmed,source,at}));
    if (scopes.includes('tasks')) result.tasks = (state.tasks || []).filter(t=>matches(t.title)).slice(-limit)
      .map(({id,title,status,remaining,deadline,priority})=>({id,title,status,remaining,deadline,priority}));
    if (scopes.includes('plan')) result.plan = state.plan ? {
      allocations:(state.plan.allocations || []).slice(0,limit),unscheduled:(state.plan.unscheduled || []).slice(0,limit)} : null;
    if (scopes.includes('recent')) result.recent = (state.chat || []).filter(t=>matches(t.text)).slice(-limit)
      .map(({role,text,at})=>({role,text,at}));
    return result;
  }

  async chat({text,requestId=randomUUID(),mode='auto'}={}) {
    if (typeof text !== 'string' || !text.trim() || text.length > 8000) throw new Error('消息应为 1–8000 个字符。');
    if (typeof requestId !== 'string' || !/^[A-Za-z0-9:_-]{1,180}$/.test(requestId)) throw new Error('requestId 无效。');
    if (!['auto','fast','deep'].includes(mode)) throw new Error('未知对话模式。');
    const res = await this.request('/api/chat',{method:'POST',body:{text,requestId:'harness:'+requestId,mode}});
    const result = parseChatStream(await readBounded(res));
    return {requestId,...result,source:'原北矿娘聊天服务',original_history_updated:true};
  }
}
