import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import*as E from'../engine.js';import{makeCard,check,TEMPLATES,norm,join}from'../facts.js';import{BANK}from'../bank.js';
const P=JSON.parse(readFileSync(new URL('./parity.json',import.meta.url)));let n=0;
for(const r of P.runs){const it=E.newItem('2026-01-30',{start:r.start,modality:r.mod});
  for(const[a,...want]of r.steps){const ev=E.review(it,...a);assert.deepEqual([ev,it.frontier,it.phase,it.due,it.step,E.proven(it),it.lapses],want);n++}
  assert.deepEqual(E.retention({x:it},E.LEVELS.slice(1)),r.ret)}
for(const[a,w]of P.cmp){const g=E.compare(...a);assert.equal(g.verdict,w.verdict);assert.ok(Math.abs(g.low-w.low)<1e-9)}
for(const k of TEMPLATES)for(let i=0;i<400;i++){const c=makeCard(k),o=makeCard(k);
  const r=check(c,c.sample);assert.ok(r.every(Boolean),k+': '+c.sample+' -> '+c.facts.filter((_,j)=>!r[j]).map(f=>f.label));
  if(o.sample!==c.sample)assert.ok(!check(c,o.sample).every(Boolean));
  assert.equal(check(c,'').filter(Boolean).length,0);assert.equal(c.facts.length,8);
  for(const x of TEMPLATES.filter(x=>x!==k))assert.ok(check(c,makeCard(x).sample).filter(Boolean).length<=4,k+'/'+x)}
assert.match(norm('at 8:00 on Monday'),/ at 8 on monday /);assert.match(norm('after 15:00 on'),/ after 3 on /);
assert.deepEqual(join(['a b'],'a b c'),['a b c']);
for(const b of BANK){assert.ok(b.re.test(b.target),b.id);assert.equal(b.s.length,3);for(const o of BANK)if(o!==b)assert.ok(!b.re.test(o.target),b.id+'~'+o.id)}
console.log('OK',n,'passos iguais ao motor de referência;',TEMPLATES.length*400,'fichas;',BANK.length,'itens');
// Lições, nivelamento e correção.
import{LESSONS,PLACEMENT,levelOf,nextLesson}from'../lessons.js';import{RULES,correct,missing}from'../correct.js';
const ids=new Set(BANK.map(b=>b.id)),used=LESSONS.flatMap(l=>l.items);assert.equal(new Set(used).size,BANK.length);
for(const b of BANK)assert.ok(b.tip,b.id);
for(const l of LESSONS){assert.ok(l.items.every(i=>ids.has(i)));const low=l.text.toLowerCase();
  for(const g of Object.keys(l.gloss))assert.match(low,new RegExp('\\b'+g+'\\b'),l.id+': '+g);
  for(const i of l.items)assert.ok(BANK.find(b=>b.id===i).re.test(l.text),l.id+' não mostra '+i);
  for(const[q,o,w]of[...l.q,...l.d]){assert.ok(q&&w);assert.equal(new Set(o).size,3)}
  assert.deepEqual(correct(l.text),[],l.id);for(const[bad,good]of l.ex)assert.deepEqual(correct(good),[],good);
  for(const[q,o]of l.d)assert.deepEqual(correct(q.replace('___',o[0]==='(nada)'?'':o[0])),[],q)}
for(const b of PLACEMENT){assert.equal(b.length,8);for(const[q,o,a,w]of b)assert.ok(o.length===3&&w?.length>20,q)}
for(const b of BANK)assert.deepEqual(correct(b.target),[],b.id);
for(const k of TEMPLATES)for(let i=0;i<200;i++){const c=makeCard(k);assert.deepEqual(correct(c.sample),[],c.sample)}
const BAD={'look-for':'I look a pharmacy','dont-passado':'i dont haved','passado-inventado':'we haved lunch','how-long':'hi how do how how do long is it','can-sem-verbo':'sorry I can\'t my my room',idade:'I have 30 years old',"people-is":'people is busy','dont-3a':"she don't know",'s-3a':'yes she work here','didnt-passado':"I didn't went",'doesnt-s':"he doesn't has it",'did-pergunta':'did you went there','depend-of':'it depends of you','explain-me':'can you explain me this','said-me':'he said me no','discuss-about':'we discussed about it','arrive-to':'I arrived to the hotel','go-to-home':'I went to home',listen:'I listen music',wait:'I am waiting the contract','want-to':'I want buy a car','want-that':'I want that you come','modal-to':'I must to go','for-verbo':'I came for buy bread',mistake:'I did a mistake',question:'can I make a question','lose-flight':'I lost my flight','pass-time':'I passed the weekend at home','more-er':'it is more better','more-curto':'it is more cheap than that',incontavel:'I need informations','since-tempo':'since 5 years','work-since':'I work here since 2019',agree:"I'm agree",'am-verbo':'I am work at a bank','very-like':'I very like it',ontem:'yesterday I go to work','in-dia':'in monday','all-days':'I run all the days',born:'I born in Brazil',assist:'I assisted a movie',married:'she is married with Paul',prep:'interested on it','there-is':'there is many problems',much:'much people','no-verbo':'I no have time'};
for(const r of RULES){const c=correct(BAD[r.id]||'').find(x=>x.id===r.id);assert.ok(c&&r.why,'regra não dispara: '+r.id);assert.ok(!/undefined/.test(c.better),r.id+': '+c.better);
  const fixed=(BAD[r.id]).replace(new RegExp(c.said.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),c.better);assert.ok(!correct(fixed).some(x=>x.id===r.id),fixed);if(process.env.V)console.log(r.id.padEnd(15),BAD[r.id],'->',fixed)}
// Frases corretas que não podem ser marcadas.
for(const s of ['Does he go there often?','I have 10 years of experience','Let her know','Did she take the train?','Wait your turn','I would like to go','Can he come tomorrow?','She made him go home',"I didn't have time",'I have two years left','people are nice','What I need is help','we went home early','I need work','He said he was tired','more good news','I waited two hours','I am waiting here','she can go now','I have worked here since May','I had to wait the whole day','he and she have two kids','married with children','I asked a question','I spoke to the people','the people who need it','make sure he knows','I will go to the house of my friend','I listen to music','what did you do yesterday','that is all','he might need it','I arrived in Brazil','I lost my keys','I lost my phone on the train','for example','we need changes','I had some questions'])assert.deepEqual(correct(s),[],s);
const lv=(...e)=>levelOf(e),P1={type:'level',level:1},ls=(l,s,feel)=>({type:'lesson',level:l,score:s,total:6,feel});
assert.equal(lv(),null);assert.equal(lv(P1,ls(1,6),ls(1,6)),2);assert.equal(lv(P1,ls(1,6),ls(1,6,'dificil')),1);assert.equal(lv({type:'level',level:2},ls(2,2),ls(2,3)),1);assert.equal(lv(P1,ls(1,0),ls(1,0)),1);
assert.equal(nextLesson([],2).level,2);assert.equal(nextLesson(LESSONS.map(l=>({type:'lesson',lesson:l.id})),1),null);
assert.deepEqual(missing('waiting the contract','waiting for the contract').filter(x=>!x[1]).map(x=>x[0]),['for']);
console.log('OK',LESSONS.length,'lições;',RULES.length,'regras de correção');

import{THEMES,THEME_MODELS}from'../bank.js';import{parse}from'../ai.js';
assert.equal(THEMES.length,THEME_MODELS.length);for(const m of THEME_MODELS)assert.deepEqual(correct(m),[],m);
for(const l of LESSONS){assert.deepEqual(correct(l.model),[],l.id);for(const i of l.items)assert.ok(BANK.find(b=>b.id===i).re.test(l.model),l.id+' modelo sem '+i)}
assert.deepEqual(correct('How long is it? How long does it take? How much time do we have?'),[]);
const ok={disse:'how do long',certo:'how long',porque:'x'};
assert.equal(parse('```json\n'+JSON.stringify({melhor:'Hi',erros:[ok,{disse:'nunca dito',certo:'a',porque:'b'},{disse:'is it',certo:'is it',porque:'b'}]})+'\n```','how do long is it').erros.length,1);
for(const bad of['','oi','{"melhor":""}','{"melhor":"a"}'])assert.throws(()=>parse(bad,'x'),/formato/);
console.log('OK modelos de resposta e leitura da IA');

import{THEME_TWISTS}from'../bank.js';assert.equal(THEME_TWISTS.length,THEMES.length);for(const[q,m]of THEME_TWISTS){assert.ok(q);assert.deepEqual(correct(m),[],m)}
for(const l of LESSONS){assert.equal(l.twist.length,2);assert.notEqual(l.twist[0],l.talk);assert.deepEqual(correct(l.twist[1]),[],l.twist[1]);assert.ok(l.items.some(i=>BANK.find(b=>b.id===i).re.test(l.twist[1])),l.id);
  const miss=l.items.filter(i=>!BANK.find(b=>b.id===i).re.test(l.twist[1]));if(miss.length)console.log('variação sem',l.id,miss)}
for(const b of BANK){assert.ok(b.cue?.length>30,b.id);assert.ok(!b.re.test(b.cue),'dica entrega '+b.id)}
console.log('OK',LESSONS.length,'lições com variação;',BANK.length,'dicas')

import{judge,apostrophes,expand}from'../correct.js';const J=(id,t,typed)=>{const j=judge(typed?apostrophes(t):t,BANK.find(b=>b.id===id));return[j.hit,j.right,j.errors.length]};
for(const b of BANK){const j=judge(b.target,b);assert.ok(j.hit&&j.right&&j.same,b.id);for(const o of BANK)if(o!==b)assert.ok(!b.also.test(expand(o.target)),b.id+' aceita '+o.id)}
assert.deepEqual(J('dont-have',"I don't have it"),[true,true,0]);assert.deepEqual(J('dont-have','i dont have it',true),[true,true,0]);assert.deepEqual(J('dont-have','i dont haved',true).slice(1),[false,1]);assert.equal(correct(apostrophes('i dont haved'))[0].better,"don't have");
assert.deepEqual(J('waiting-for','we are still waiting for the contract'),[true,true,0]);assert.deepEqual(J('waiting-for',"we're awaiting the contract"),[false,true,0]);assert.equal(J('waiting-for','we are waiting the contract')[1],false);
assert.deepEqual(J('was-late','I arrived late to the meeting'),[false,true,0]);assert.deepEqual(J('see-point','I understand your point, but I disagree.'),[false,true,0]);assert.deepEqual(J('went','I went to a party'),[true,false,0]);
assert.equal(apostrophes("im late, id like it, i can't, its ok, ill, were"),"I'm late, I'd like it, i can't, its ok, ill, were");
for(const t of ["I don't have it","we don't need it","I don't think so","it doesn't work"])assert.deepEqual(correct(t),[],t);
console.log('OK respostas equivalentes');

import{near}from'../correct.js';const nr=(id,t)=>{const q=near(t,BANK.find(b=>b.id===id).target);return[q.close,q.parts.map(x=>x.t).join(' ')]};
assert.deepEqual(nr('looking-for','I look a pharmacy'),[true,'I ___ (look) ___ a pharmacy.']);
assert.deepEqual(nr('waiting-for','we are still waiting the contract'),[true,"We're still waiting ___ the contract."]);
assert.equal(nr('looking-for','banana split')[0],false);assert.equal(nr('how-long','yes')[0],false);for(const b of BANK)assert.equal(near(b.target,b.target).close,false);
for(const t of ['I look a lot better','I look tired','looking the same','I look at the screen'])assert.deepEqual(correct(t),[],t);
console.log('OK frases quase certas');
