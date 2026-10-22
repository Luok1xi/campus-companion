import {randomUUID} from 'node:crypto';
import {clip} from './research-tools.mjs';

// "Go learn it, then teach me": her own sourced research becomes a small syllabus, so teaching
// continues lesson by lesson across days instead of restarting from a vague promise.
export function ensureTutor(s){return s.tutor??={version:1,plans:[]};}
export const activePlan=s=>ensureTutor(s).plans.find(p=>p.status==='active')||null;

export function tutorContext(s){
  const p=activePlan(s);if(!p)return null;const l=p.lessons[p.current];
  return {planId:p.id,topic:p.topic,assumedLevel:p.level,progress:`第 ${p.current+1}/${p.lessons.length} 节`,
    lesson:l?{title:l.title,goal:l.goal,points:l.points,practice:l.practice,check:l.check}:null,
    next:p.lessons[p.current+1]?.title||null,done:p.lessons.slice(0,p.current).map(x=>x.title),
    learnerNotes:p.notes.slice(-4),gaps:p.gaps.slice(0,3),sources:p.sources.slice(0,8)};
}

const planInstruction=`你刚为了教会对方而自学了一个主题，下面是你带来源编号的调研结果。把它整理成一份能一步步教的小课程，输出 JSON：
{"topic":"主题，15字内","level":"假定的起点，例如“零基础，会一点 C 语言”","lessons":[{"title":"本节标题","goal":"学完能做到什么，一句话","points":[{"text":"要讲的一个要点，口语化，60字内","refs":["S1"]}],"practice":"一个今天就能动手或想一想的小练习","check":"一个用来确认他懂了的问题"}],"gaps":["调研里没查清、讲的时候要提醒他去核对的地方"]}
要求：4 到 8 节，由浅入深；第一节必须是零基础今天就能开始的。points 里的事实只能来自调研结果，并写上对应来源编号；没有来源支撑的经验之谈不要写成事实。不要编比赛日期、分数、价格或规则细节；调研里没有的就放进 gaps。`;

export function parsePlan(raw,{question,result,projectId}){
  let d;try{d=JSON.parse(raw);}catch{throw new Error('课程结构无效。');}
  const refs=new Map((result?.sources||[]).map(s=>[s.ref,s]));
  const lessons=(Array.isArray(d.lessons)?d.lessons:[]).slice(0,8).map(l=>({
    title:clip(l?.title,40),goal:clip(l?.goal,120),
    points:(Array.isArray(l?.points)?l.points:[]).slice(0,6).map(p=>({text:clip(p?.text,160),refs:(Array.isArray(p?.refs)?p.refs:[]).filter(r=>refs.has(r)).slice(0,3)})).filter(p=>p.text),
    practice:clip(l?.practice,160),check:clip(l?.check,120)})).filter(l=>l.title&&l.points.length);
  if(lessons.length<2)throw new Error('课程节数太少，没有生成教学计划。');
  const used=new Set(lessons.flatMap(l=>l.points.flatMap(p=>p.refs)));
  return {id:randomUUID(),projectId,question:clip(question,200),topic:clip(d.topic||question,40),level:clip(d.level||'',60),lessons,current:0,status:'active',
    gaps:(Array.isArray(d.gaps)?d.gaps:[]).map(g=>clip(g,120)).filter(Boolean).slice(0,6),
    sources:[...used].map(r=>refs.get(r)).map(s=>({ref:s.ref,title:clip(s.title,100),url:s.url})),notes:[]};
}

export async function buildPlan(models,{question,result,projectId}){
  const material={question,answer:clip(result.answer,3000),sections:(result.sections||[]).slice(0,8).map(s=>({heading:s.heading,content:clip(s.content,1500)})),
    findings:(result.findings||[]).slice(0,20).map(f=>({claim:f.claim,sources:f.sources})),gaps:result.gaps||[],sources:(result.sources||[]).slice(0,20).map(({ref,title,url})=>({ref,title,url}))};
  const out=await models.complete([{role:'system',content:planInstruction},{role:'user',content:JSON.stringify(material)}],{provider:'deepseek',json:true,maxOutput:3500,thinking:'fast',purpose:'learning-tutor-plan'});
  return parsePlan(out.text,{question,result,projectId});
}

export function addPlan(s,plan,now){
  const t=ensureTutor(s);for(const p of t.plans)if(p.status==='active'){p.status='paused';p.updatedAt=now;}
  t.plans.push({...plan,createdAt:now,updatedAt:now});t.plans=t.plans.slice(-12);return plan;
}

// The learner decides the pace: only an explicit statement in the current message moves the syllabus.
export function tutorCommand(s,{action,planId,note},now){
  const t=ensureTutor(s),p=planId?t.plans.find(x=>x.id===planId):action==='resume'?t.plans.filter(x=>x.status==='paused').at(-1):activePlan(s);
  if(!p)throw new Error('没有正在进行的教学计划。');
  if(typeof note==='string'&&note.trim())p.notes=[...p.notes,{at:now,text:clip(note,160)}].slice(-12);
  if(action==='advance'){if(p.current<p.lessons.length-1){p.current++;p.status='active';}else p.status='finished';}
  else if(action==='pause')p.status='paused';
  else if(action==='resume'){for(const x of t.plans)if(x.status==='active'&&x!==p)x.status='paused';p.status='active';}
  else if(action==='finish')p.status='finished';
  else if(action!=='note')throw new Error('未知的教学操作。');
  p.updatedAt=now;
  return {message:p.status==='finished'?`「${p.topic}」这份课程学完了。`:action==='advance'?`进入「${p.topic}」第 ${p.current+1} 节：${p.lessons[p.current].title}`:action==='pause'?`「${p.topic}」先暂停。`:action==='resume'?`继续「${p.topic}」第 ${p.current+1} 节。`:'记下了学习情况。'};
}
