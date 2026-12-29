// Motor adaptativo. Mesmo comportamento de engine.py (test/parity.mjs confere).
export const LEVELS=['recognition','recall','guided','spontaneous'];
const GAP={recognition:1,recall:1,guided:1,spontaneous:7},CTX=new Set(['guided','spontaneous']);
export const LEARNING=[1,3,7,16,35],MAINTENANCE=[16,35,75,150];
const LONG=16,LEECH=4,MAX_DUE=40,ix=l=>LEVELS.indexOf(l),utc=d=>Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10));
export const plus=(d,n)=>new Date(utc(d)+n*864e5).toISOString().slice(0,10);
export const days=(a,b)=>Math.round((utc(b)-utc(a))/864e5);
export const newItem=(today,{priority=1,modality='speech',start='recognition'}={})=>({priority,target_modality:modality,frontier:start,evidence:Object.fromEntries(LEVELS.map(l=>[l,[]])),phase:'learning',step:0,due:plus(today,1),added:today,lapses:0,fails_in_row:0,forgotten:[],history:[]});
export function consolidated(it,l){const e=it.evidence[l];return e.length>1&&days(e.at(-2).date,e.at(-1).date)>=GAP[l]}
export const proven=it=>LEVELS.filter(l=>consolidated(it,l)).at(-1)||null;
export const mastered=it=>consolidated(it,'spontaneous');
function addEvidence(it,l,today,context){const e=it.evidence[l],p=e.at(-1);
  if(p&&days(p.date,today)<GAP[l])return false;
  if(CTX.has(l)&&(!context||(p&&context===p.context)))return false;
  e.push({date:today,context});if(e.length>2)e.shift();return true}
function schedule(it,today){let w=(it.phase==='maintenance'?MAINTENANCE:LEARNING)[it.step];
  if(it.phase==='learning'&&it.frontier==='spontaneous'&&it.evidence.spontaneous.length)w=Math.max(w,GAP.spontaneous);it.due=plus(today,w)}
export function review(it,today,level,result,modality='text',context=null,seconds=null){
  if(ix(level)<0||!['ok','partial','fail','unscored'].includes(result)||!['speech','text'].includes(modality))throw Error('valor inválido');
  const gap=days(it.history.at(-1)?.date||it.added,today);if(gap<0)throw Error('data anterior à última tentativa');
  const ev=[],asked=level;
  if(level==='spontaneous'&&it.target_modality==='speech'&&modality==='text'&&result==='ok'){level='guided';ev.push('text_not_speech')}
  it.history.push({date:today,asked,level,result,modality,context,gap,seconds});
  if(result==='unscored')return[...ev,'ignored'];
  const f=ix(it.frontier),i=ix(level);
  if(result==='partial'){if(i>=f)schedule(it,today);return[...ev,'hinted']}
  if(result==='ok'){
    if(i<f)return[...ev,'below_frontier'];
    const due=today>=it.due,ok=addEvidence(it,level,today,context);
    if(i>f&&ok){it.frontier=level;it.step=0;ev.push('jumped')}else if(i>f)return[...ev,'no_new_evidence'];
    it.fails_in_row=0;
    if(!ok){ev.push('no_new_evidence');if(due)schedule(it,today);return ev}
    if(it.phase==='maintenance'){if(!due)return[...ev,'early'];
      if(it.step===MAINTENANCE.length-1){it.phase='retired';return[...ev,'retired']}it.step++}
    else if(it.phase==='retired')return[...ev,'still_known'];
    else if(consolidated(it,level)){ev.push('consolidated:'+level);
      if(level==='spontaneous'){it.phase='maintenance';it.step=0}else{it.frontier=LEVELS[i+1];it.step=1}}
    else if(due&&!ev.includes('jumped'))it.step=Math.min(it.step+1,LEARNING.length-1);
    schedule(it,today);return ev}
  if(i>f)return[...ev,'above_frontier'];
  it.lapses++;it.fails_in_row++;
  if(gap>=LONG){it.forgotten.push({date:today,level,gap});ev.push('forgotten')}
  for(const l of LEVELS.slice(i))it.evidence[l]=[];
  if(i<f){it.frontier=level;ev.push('dropped')}
  else if(it.fails_in_row>=2&&i>0){it.frontier=LEVELS[i-1];it.fails_in_row=0;it.evidence[LEVELS[i-1]]=[];ev.push('dropped')}
  it.phase='learning';it.step=0;it.due=plus(today,1);if(it.lapses>=LEECH)ev.push('redesign');return ev}
export const dueItems=(items,today)=>Object.entries(items).filter(([,v])=>v.phase!=='retired'&&v.due<=today).sort(([a,x],[b,y])=>y.priority-x.priority||(x.due<y.due?-1:x.due>y.due?1:a<b?-1:1));
export function retention(items,levels=LEVELS,min=1,max=Infinity,win=30){
  const h=Object.values(items).flatMap(i=>i.history).filter(h=>h.result!=='unscored'&&levels.includes(h.level)&&h.gap>=min&&h.gap<=max).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0).slice(-win);
  return h.length?[h.filter(x=>x.result==='ok').length/h.length,h.length]:[null,0]}
export function newQuota(items,today,base=6){if(dueItems(items,today).length>MAX_DUE)return 0;
  const[r,n]=retention(items,LEVELS.slice(1));return n<15?base:r<.8?Math.floor(base/2):r>.95?base+3:base}
export function wilson(k,n){const z=1.959964,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[Math.max(0,m-h),Math.min(1,m+h)]}
export function compare(k1,n1,k2,n2,c=1.5){const p=k1/n1,q=k2/n2,[l1,u1]=wilson(k1/c,n1/c),[l2,u2]=wilson(k2/c,n2/c),diff=q-p,low=diff-Math.hypot(q-l2,u1-p),high=diff+Math.hypot(u2-q,p-l1);
  return{diff,low,high,verdict:low>0?'up':high<0?'down':'inconclusive'}}
