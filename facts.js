// Fichas sorteadas e conferência por regras (ouvinte cego). Sem IA.
const NUM={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,forty:40,fifty:50};
export function norm(t){
  t=' '+t.toLowerCase().replace(/[’`]/g,"'").replace(/(\d)[:.h]00\b/g,'$1').replace(/(\d)[:.h](\d\d)/g,'$1 $2').replace(/\b([ap])\.?\s?m\b\.?/g,'$1m').replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ')+' ';
  t=t.replace(/ (?:a )?quarter past ([a-z0-9]+)/g,' $1 fifteen').replace(/ half past ([a-z0-9]+)/g,' $1 thirty').replace(/ o'clock/g,'');
  t=t.replace(/[a-z]+/g,w=>w in NUM?String(NUM[w]):w);
  return t.replace(/ (1[3-9]|2[0-3])(?= (?:15|30|45|and|on|at|to|because|please) )/g,(m,h)=>` ${h-12}`)}
const DAY={Monday:'segunda',Tuesday:'terça',Wednesday:'quarta',Thursday:'quinta',Friday:'sexta'},D=Object.keys(DAY);
const NAMES=['Karen','Linda','Robert','David','Maria'];
const re=s=>{const r=new RegExp(s);return t=>r.test(t)},lo=s=>s.toLowerCase(),both=(...f)=>t=>f.every(x=>x(t)),not=f=>t=>!f(t);
const by=d=>re(` (by|until|before|deadline is|on|at|till) (the |next |this )?${lo(d)} `),who=n=>re(` ${lo(n)}('s)? `);
const T={
 reuniao(p){const[a,b,c]=p.days,h=p.of([2,3,4,5]),m=p.of(['15','30']),n=p.of([2,3,4,5,6]),w=p.of(NAMES);return{
  title:'Reunião remarcada',role:'Avise um colega por telefone.',ask:"Hi, it's me. What's going on with the meeting?",
  facts:[['Há uma reunião',re(' meetings? ')],
  [`Antes era na ${DAY[a]}`,re(` (from|not( on)?|instead of|was( on| for| scheduled for| planned for)?|originally( on)?|before( it was| was| is)?( on)?) (the )?${lo(a)} |${lo(a)}('s)? meeting| ${lo(a)} to `)],
  [`Agora é na ${DAY[b]}`,both(re(` (to|for|now|now on|will be( on)?|is( on)?|it's( on)?|moved|next|new day is|happen on|meet on|have it on) (the |next )?${lo(b)} `),not(re(` (from|instead of|not( on)?|was( on| for)?) ${lo(b)} `)))],
  [`Horário: ${h+12}h${m}`,re(` ${h} ${m} `)],[`Faltam ${n} contratos`,re(` ${n} (\\w+ ){0,2}contracts? `)],
  ['Os contratos ainda não chegaram',both(re(" (missing|waiting|need|needs|don't have|do not have|didn't|did not|haven't|have not|hasn't|not arrived|not received|pending|without|lack|lacking) "),re(' contracts? '))],
  [`${w} deve confirmar`,both(who(w),re(' confirm(s|ed|ation)? '))],[`Prazo da confirmação: ${DAY[c]}`,by(c)]],
  sample:`The meeting moved from ${a} to ${b} at ${h}:${m}. We are waiting for ${n} contracts. ${w} needs to confirm by ${c}.`}},
 entrega(p){const[a,b]=p.days,n=p.of([2,3,4,6]),[c1,c1p,c2,c2p]=p.of([['black','pretas','white','brancas'],['red','vermelhas','blue','azuis'],['green','verdes','brown','marrons']]),h=p.of([2,3,4,5]),w=p.of(NAMES);return{
  title:'Entrega errada',role:'Reclame com a loja, por telefone.',ask:'Customer service, good morning. How can I help you?',
  facts:[[`Você comprou ${n} cadeiras`,re(` ${n} (\\w+ ){0,2}chairs? `)],[`Chegaram na ${DAY[a]}`,re(` (arrived|came|delivered|received|got|get|delivery)( \\w+){0,5} ${lo(a)} | ${lo(a)}( \\w+){0,4} (arrived|came|received|got) `)],
  [`Vieram ${c1p}`,both(re(` ${c1} `),not(re(` (ordered|wanted|asked for|bought|buy|need)( \\w+){0,3} ${c1} `)))],[`Você pediu ${c2p}`,re(` (ordered|order|wanted|want|asked for|bought|instead of|not|should be|supposed to be|need)( \\w+){0,4} ${c2} | ${c2} (\\w+ ){0,2}(instead|not) `)],
  ['Você quer trocar',re(' (exchange|replace|replacement|change|swap|switch) ')],[`Podem buscar na ${DAY[b]}`,re(` (pick|collect|come|take|available|free|home|get)( \\w+){0,6} ${lo(b)} | ${lo(b)}( \\w+){0,6} (pick|collect|come|available|free|home) `)],
  [`Depois das ${h+12}h`,re(` (after|from|past) ${h} `)],[`Já falou com ${w}`,both(who(w),re(' (spoke|talked|talk|speak|spoken|told|called|contacted|conversation) '))]],
  sample:`I bought ${n} chairs. They arrived on ${a}, but they are ${c1}. I ordered ${c2} ones. I want to exchange them. You can pick them up on ${b} after ${h}. I already spoke with ${w}.`}},
 voo(p){const[a,b]=p.days,h=p.of([2,3,4,5,6]),m=p.of(['15','30']),n=p.of([2,3,4]),w=p.of(NAMES);return{
  title:'Voo cancelado',role:'Avise o escritório.',ask:'Hello! Are you at the airport? Is everything okay?',
  facts:[[`O voo de ${DAY[a]} foi cancelado`,both(re(" (cancel|cancelled|canceled|cancellation) "),re(` ${lo(a)} `))],['Motivo: chuva',re(' (rain|rains|raining|rainy|storm|weather) ')],
  [`Novo voo na ${DAY[b]}`,re(` (new|next|other|another|now|will|leave|leaving|fly|flying|moved to|rebooked|to|for|is)( \\w+){0,5} ${lo(b)} `)],[`Horário: ${h+12}h${m}`,re(` ${h} ${m} `)],
  [`Precisa de hotel por ${n} noites`,both(re(` ${n} (\\w+ )?nights? `),re(' hotel '))],[`${w} deve apresentar no seu lugar`,both(who(w),re(' (present|presents|presentation|presenting) '))],
  ['Os slides estão prontos',re(' slides? (\\w+ ){0,3}(ready|done|finished|complete|completed) ')],['Você entra por vídeo',re(' (video|online|remotely|call|zoom|teams) ')]],
  sample:`My ${a} flight was cancelled because of the rain. The new flight is on ${b} at ${h}:${m}. I need a hotel for ${n} nights. Can ${w} present for me? The slides are ready and I will join by video.`}}};
export const TEMPLATES=Object.keys(T);
export function makeCard(kind,rnd=Math.random){const of=a=>a[Math.floor(rnd()*a.length)],pool=[...D],ds=[0,0,0].map(()=>pool.splice(Math.floor(rnd()*pool.length),1)[0]);
  const c=T[kind]({of,days:ds});return{kind,...c,facts:c.facts.map(([label,test])=>({label,test}))}}
export const check=(card,text)=>{const t=norm(text);return card.facts.map(f=>f.test(t))};
// Alguns Androids repetem o trecho já entregue; fica a versão mais completa.
export function join(parts,next){next=next.trim();const l=parts.at(-1);if(!next)return parts;
  return l&&next.toLowerCase().startsWith(l.toLowerCase())?[...parts.slice(0,-1),next]:[...parts,next]}
