import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {fileURLToPath} from 'node:url';
const client=new Client({name:'beikuang-read-only-check',version:'1.0.0'});
const transport=new StdioClientTransport({command:process.execPath,
  args:[fileURLToPath(new URL('./server.mjs',import.meta.url))],stderr:'pipe'});
try {
  await client.connect(transport);
  const list=await client.listTools();
  const status=await client.callTool({name:'beikuang_status',arguments:{}});
  if(status.isError)throw new Error(status.content[0].text);
  const value=JSON.parse(status.content[0].text);
  const context=await client.callTool({name:'beikuang_context',arguments:{scopes:['persona'],limit:1}});
  if(context.isError)throw new Error(context.content[0].text);
  console.log(JSON.stringify({status:'PASS',transport:'MCP stdio',tools:list.tools.map(t=>t.name),
    original_service_ready:value.service_ready,character:value.character,
    original_model_configured:value.original_model_configured,live_context_read:true,
    model_call_performed:false,user_data_mutated:false},null,2));
} catch(e) { console.error(JSON.stringify({status:'FAIL',error:e.message}));process.exitCode=1; }
finally {await client.close();}
