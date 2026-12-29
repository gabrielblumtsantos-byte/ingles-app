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
