import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {CompanionClient,DEFAULT_ROOT,localBase,parseChatStream} from '../client.mjs';

const {createApp} = await import(pathToFileURL(resolve(DEFAULT_ROOT,'src/server.mjs')));
async function fixture() {
  const app = await createApp({dbPath:':memory:',background:false,
    models:{config:()=>({deepseekKey:'',openaiEnabled:false}),usage:()=>({}),
      complete:()=>{throw new Error('Tests must not call a model');}}});
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const base = 'http://127.0.0.1:'+app.server.address().port;
  return {app,base,client:new CompanionClient({base}),close:()=>app.close()};
}

test('only a credential-free IPv4 loopback endpoint is admitted',()=>{
  assert.equal(localBase('http://127.0.0.1:1234'),'http://127.0.0.1:1234');
  for (const url of ['https://127.0.0.1:1234','http://example.com','http://localhost:1234',
    'http://user:pass@127.0.0.1','http://127.0.0.1/path','http://127.0.0.1?x=1']) {
    assert.throws(()=>localBase(url));
  }
});

test('stream parser requires a completion receipt and surfaces original errors',()=>{
  assert.equal(parseChatStream('event: delta\r\ndata: {"text":"hello"}\r\n\r\nevent: done\r\ndata: {"text":"你好"}\r\n\r\n').text,'你好');
  assert.throws(()=>parseChatStream('event: delta\ndata: {"text":"partial"}\n\n'),/完成回执/);
  assert.throws(()=>parseChatStream('event: error\ndata: {"error":"预算已满"}\n\n'),/预算已满/);
});

test('bridge reads identity and selective state without exposing the session token',async()=>{
  const f=await fixture();
  try {
    f.app.service.command('memory.add',{content:'bridge-test-only-memory'},'test-memory');
    const id=await f.client.identity();
    assert.equal(id.name,'小煤渣');
    const context=await f.client.context({scopes:['memories'],query:'bridge-test',limit:1});
    assert.equal(context.memories.length,1);
    assert.equal(context.tasks,undefined);
    assert.equal(context.persona,undefined);
    assert.ok(!JSON.stringify(context).includes('csrf'));
    assert.ok(!JSON.stringify(context).includes('miku_session'));
    const empty=await f.client.context({scopes:['memories'],query:'not-present'});
    assert.deepEqual(empty.memories,[]);
  } finally { await f.close(); }
});

test('chat uses original Service and Store, preserving request deduplication',async()=>{
  const f=await fixture();
  try {
    const first=await f.client.chat({text:'今天想休息',requestId:'same-message'});
    assert.ok(first.results.length);
    const revision=f.app.service.state().revision;
    const second=await f.client.chat({text:'今天想休息',requestId:'same-message'});
    assert.equal(second.text,first.text);
    assert.equal(f.app.service.state().revision,revision);
    assert.equal(f.app.store.db.prepare('SELECT COUNT(*) n FROM chat').get().n,2);
    await assert.rejects(f.client.chat({text:'重新规划',requestId:'same-message'}),/编号冲突/);
  } finally { await f.close(); }
});

test('a restarted original service refreshes authentication only after 403',async()=>{
  const f=await fixture();
  let requests=0;
  const client=new CompanionClient({base:f.base,fetchImpl:async(url,opts)=>{
    if(String(url).endsWith('/api/state') && requests++===0) return new Response('{}',{status:403});
    return fetch(url,opts);
  }});
  try { await client.context(); assert.equal(requests,2); }
  finally { await f.close(); }
});

test('an uncertain POST failure is never automatically resent',async()=>{
  let posts=0;
  const token='a'.repeat(64);
  const client=new CompanionClient({fetchImpl:async(url,opts)=>{
    if(String(url).endsWith('/api/bootstrap')) return new Response(JSON.stringify({csrf:token}),
      {headers:{'set-cookie':'miku_session='+token+'; HttpOnly'}});
    posts++; throw new Error('connection dropped');
  }});
  await assert.rejects(client.chat({text:'今天想休息',requestId:'uncertain'}),/不会自动重发/);
  assert.equal(posts,1);
});

test('MCP SDK negotiation, discovery, state reading and original chat work over stdio',async()=>{
  const f=await fixture();
  const mcp=new Client({name:'beikuang-integration-test',version:'1.0.0'});
  const transport=new StdioClientTransport({command:process.execPath,
    args:[fileURLToPath(new URL('../server.mjs',import.meta.url))],
    env:{...process.env,BEIKUANG_URL:f.base,BEIKUANG_ROOT:DEFAULT_ROOT},stderr:'pipe'});
  try {
    await mcp.connect(transport);
    const {tools}=await mcp.listTools();
    assert.deepEqual(tools.map(t=>t.name).sort(),['beikuang_chat','beikuang_context','beikuang_identity','beikuang_status']);
    const id=await mcp.callTool({name:'beikuang_identity',arguments:{}});
    assert.equal(JSON.parse(id.content[0].text).name,'小煤渣');
    const reply=await mcp.callTool({name:'beikuang_chat',arguments:{text:'今天想休息',requestId:'mcp-task'}});
    assert.notEqual(reply.isError,true);
    assert.ok(JSON.parse(reply.content[0].text).results.length);
    assert.equal(f.app.store.db.prepare('SELECT COUNT(*) n FROM chat').get().n,2);
    const invalid=await mcp.callTool({name:'beikuang_context',arguments:{scopes:['secrets']}});
    assert.equal(invalid.isError,true);
  } finally { await mcp.close(); await f.close(); }
});
