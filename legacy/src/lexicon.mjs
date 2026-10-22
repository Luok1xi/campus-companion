import {Ledger,clip} from './research-tools.mjs';

// Slang and memes she has actually looked up, kept with their sources so the next chat starts from what she learned.
export function ensureLexicon(s){return s.lexicon??={version:1,terms:[]};}
const cleanTerm=t=>typeof t==='string'?t.trim().replace(/^[「“"']+|[」”"']+$/g,''):'';
export function lexiconMatches(s,texts){
  const joined=texts.filter(Boolean).join('\n');
  return ensureLexicon(s).terms.filter(t=>t.term&&joined.includes(t.term)).slice(-8)
    .map(({term,meaning,tone,usage,confidence,sources,learnedAt})=>({term,meaning,tone,usage,confidence,source:sources?.[0]?.url||null,learnedAt}));
}
// Only terms that literally occur in the current message and are not already known; at most two per turn.
export function termsToLearn(s,terms,message){
  if(!Array.isArray(terms))return [];const known=new Set(ensureLexicon(s).terms.map(t=>t.term));
  return [...new Set(terms.map(cleanTerm))].filter(t=>t.length>=1&&t.length<=20&&message.includes(t)&&!known.has(t)).slice(0,2);
}
export function rememberTerm(s,entry,now){
  const lx=ensureLexicon(s);lx.terms=lx.terms.filter(t=>t.term!==entry.term);
  lx.terms.push({term:entry.term,meaning:entry.meaning,tone:entry.tone,usage:entry.usage,confidence:entry.confidence,sources:entry.sources,learnedAt:now});
  lx.terms=lx.terms.slice(-300);
}

export class SlangLearner{
  constructor({toolkit,models}){Object.assign(this,{toolkit,models});}
  async lookup(term,message){
    const ledger=new Ledger([]),results=[],tries=[];
    if(this.toolkit.status().webSearch.length)tries.push(['web_search',{query:term+' 是什么梗 什么意思',max:6}]);
    tries.push(['community_search',{platform:'bilibili',query:term+' 梗'}],['community_search',{platform:'zhihu',query:term+' 是什么意思'}]);
    for(const [name,args] of tries){
      try{const r=await this.toolkit.execute(name,args,{ledger});for(const x of r.results||[])results.push({title:clip(x.title,120),snippet:clip(x.snippet||x.description||'',260),url:ledger.get(x.ref)?.url||x.url||null});}catch{}
      if(results.length>=8)break;
    }
    if(!results.length)return {term,status:'not-found'};
    const out=await this.models.complete([
      {role:'system',content:'你在帮一个聊天角色弄懂中文网络用语。只根据给出的搜索结果判断，不凭印象补充。输出 JSON：{"meaning":"一句话解释，30字内","tone":"常见语气，如调侃、疑惑、无语、夸张、开心","usage":"一个常见用法，20字内","confidence":"high|medium|low","sources":[用到的结果序号，从0开始]}。结果不足以判断时 confidence 为 low，meaning 写“没查清”。'},
      {role:'user',content:JSON.stringify({term,sentence:clip(message,200),results:results.slice(0,10).map((r,i)=>({i,...r}))})}
    ],{provider:'deepseek',json:true,maxOutput:400,thinking:'fast',purpose:'dialogue-slang'});
    let d;try{d=JSON.parse(out.text);}catch{return {term,status:'not-found'};}
    if(typeof d.meaning!=='string'||!d.meaning.trim()||d.confidence==='low'||/没查清/.test(d.meaning))return {term,status:'unclear'};
    const sources=(Array.isArray(d.sources)?d.sources:[]).map(i=>results[i]).filter(r=>r?.url).slice(0,3).map(({title,url})=>({title,url}));
    return {term,status:'learned',meaning:clip(d.meaning,80),tone:clip(d.tone||'',30),usage:clip(d.usage||'',40),confidence:d.confidence==='high'?'high':'medium',sources};
  }
}
