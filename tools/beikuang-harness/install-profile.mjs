import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {parseDocument,stringify} from 'yaml';
import {DEFAULT_ROOT} from './client.mjs';

const toolRoot=dirname(fileURLToPath(import.meta.url));
const studioRoot=resolve(toolRoot,'../..');
const profile=resolve(process.env.DSH_HOME || resolve(homedir(),'.dsh'),'profiles/desktop');
const target=resolve(profile,'cordis.patch.yml');
const id='beikuang-local-mcp';
const row={id,name:'@deepseek-ai/dsh-mcp-client',config:{
  serverName:'beikuang',transport:'stdio',command:process.execPath,
  args:[resolve(toolRoot,'server.mjs')],env:{BEIKUANG_ROOT:DEFAULT_ROOT,BEIKUANG_URL:'http://127.0.0.1:17839',
    BEIKUANG_DIAGNOSTICS:resolve(studioRoot,'projects/beikuang/runtime')},
  toolCallTimeoutMs:240000,failOnStartupError:false}};
const old=await readFile(target,'utf8');
const doc=parseDocument(old);
if(doc.errors.length)throw new Error('现有 Harness patch 不能安全解析；未修改。');
const entries=doc.toJSON();
if(!Array.isArray(entries))throw new Error('现有 Harness patch 不是数组；未修改。');
const existing=entries.flatMap(x=>x?.insert || [x]).filter(x=>x?.id===id);
if(existing.length>1)throw new Error('已有重复北矿娘工具条目；未修改。');
const oldWithoutDiagnostic=structuredClone(row);
delete oldWithoutDiagnostic.config.env.BEIKUANG_DIAGNOSTICS;
if(existing.length && JSON.stringify(existing[0])!==JSON.stringify(row) &&
    JSON.stringify(existing[0])!==JSON.stringify(oldWithoutDiagnostic))
  throw new Error('已有北矿娘条目与本次不一致；保留原设置，未覆盖。');
const applying=process.argv.includes('--apply');
let after=old;
if(!existing.length)after=old.trimEnd()+'\n\n# 北矿娘本地连接：只新增工具，不覆盖模型、账号或其他插件。\n'+stringify([{insert:[row]}]);
else if(JSON.stringify(existing[0])!==JSON.stringify(row)){
  const managedTail=stringify([{insert:[existing[0]]}]);
  if(!old.endsWith(managedTail))throw new Error('已有连接条目被重新编排，不能精确更新；未修改。');
  after=old.slice(0,-managedTail.length)+stringify([{insert:[row]}]);
}
let backup;
if(applying && after!==old){
  const hash=s=>createHash('sha256').update(s).digest('hex');
  if(hash(await readFile(target,'utf8'))!==hash(old))throw new Error('Harness 配置已被他人修改，请重新运行。');
  const backupDir=resolve(profile,'beikuang-backups');
  await mkdir(backupDir,{recursive:true});
  backup=resolve(backupDir,'cordis.patch.'+Date.now()+'.yml');
  await writeFile(backup,old,{flag:'wx'});
  const temp=resolve(profile,'.beikuang-patch-'+randomUUID()+'.tmp');
  await writeFile(temp,after,{flag:'wx'});
  await rename(temp,target);
  const loaded=parseDocument(await readFile(target,'utf8')).toJSON();
  if(!loaded.flatMap(x=>x?.insert || [x]).some(x=>x?.id===id))throw new Error('写入后校验失败。');
}
const receipt={status:applying?'REGISTERED':'PREVIEW',profile:'desktop',
  id,patch_file:target,added_tool_server:'beikuang',
  existing_settings_preserved:true,backup_file:backup,
  restart_may_be_required:true,model_configuration_changed:false,
  registered_at:new Date().toISOString()};
if(applying)await writeFile(resolve(studioRoot,'projects/beikuang/HARNESS-REGISTRATION.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify(receipt,null,2));
