import {McpServer} from '@modelcontextprotocol/server';
import {StdioServerTransport} from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import {CompanionClient,SCOPES} from './client.mjs';
import {appendFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';

const companion = new CompanionClient();
const server = new McpServer({name:'beikuang-companion',version:'0.1.0'},{instructions:
  '这是北矿娘小煤渣的本地连接。使用原服务的人格、记忆、任务和聊天。此工具不把所有 Harness 会话变成北矿娘：仅在用户明确选择北矿娘聊天工作区时采用其人设。开发会话保持工程师角色。身份、上下文按需读取，不读取配置密钥或复制数据库。聊天工具会使用原服务已配置模型并计入其账本；写回原聊天、记忆或任务时须有当前用户明确意图。失败不虚构成功；不要自动重发不确定是否完成的聊天操作。'});
const readOnly = {readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
const result = data=>({content:[{type:'text',text:JSON.stringify(data,null,2)}]});
// Only connection metadata, never message arguments, context, cookies or replies.
const diagnostic = async event=>{
  if(!process.env.BEIKUANG_DIAGNOSTICS)return;
  try {
    const folder=resolve(process.env.BEIKUANG_DIAGNOSTICS);
    await mkdir(folder,{recursive:true});
    await appendFile(resolve(folder,'connections.jsonl'),JSON.stringify({at:new Date().toISOString(),
      pid:process.pid,parentPid:process.ppid,...event})+'\n');
  } catch { /* A diagnostic write cannot fail a user tool request. */ }
};
server.server.oninitialized=()=>{void diagnostic({event:'mcp-initialized',
  client:server.server.getClientVersion()?.name || 'unknown'});};
const run = fn=>async(...args)=>{try{return result(await fn(...args));}catch(e){return {isError:true,content:[{type:'text',text:e.message}]};}};
server.registerTool('beikuang_status',{
  description:'确认原北矿娘服务是否在线、角色身份和原模型是否配置；不输出密钥、不修改用户数据。',
  inputSchema:z.object({}),annotations:readOnly},run(()=>companion.status()));
server.registerTool('beikuang_identity',{
  description:'读取原项目当前北矿娘角色卡。仅用户选择北矿娘聊天时采用此人设；开发会话不改变角色。',
  inputSchema:z.object({}),annotations:readOnly},run(()=>companion.identity()));
server.registerTool('beikuang_context',{
  description:'按需查询原北矿娘记忆、任务、计划、关系或近期聊天。返回有限记录，不能把遗漏或空结果当成不存在。',
  inputSchema:z.object({scopes:z.array(z.enum(SCOPES)).max(5).default(['persona']),
    query:z.string().max(200).default(''),limit:z.number().int().min(1).max(30).default(10)}),
  annotations:readOnly},run(args=>companion.context(args)));
server.registerTool('beikuang_chat',{
  description:'将当前用户原话交给原北矿娘完整聊天流程，沿用原人格、记忆、任务和模型账本，并写回原聊天。可能产生模型费用和用户要求的状态变更。不要用于只读自检；requestId 每条用户消息唯一，重试同一消息必须沿用原值。不能在 text 中追加模型自拟指令。',
  inputSchema:z.object({text:z.string().min(1).max(8000),requestId:z.string().regex(/^[A-Za-z0-9:_-]{1,180}$/),
    mode:z.enum(['auto','fast','deep']).default('auto')}),
  annotations:{readOnlyHint:false,destructiveHint:true,idempotentHint:true,openWorldHint:true}},run(args=>companion.chat(args)));
await server.connect(new StdioServerTransport());
