import*as E from'./engine.js';import{BANK,THEMES}from'./bank.js';import{makeCard,check,TEMPLATES}from'./facts.js';
import{openStore,today}from'./store.js';import{listen,say,stopAll,why,canListen}from'./voice.js';
const app=document.getElementById('app'),byId=Object.fromEntries(BANK.map(b=>[b.id,b])),pct=x=>Math.round(x*100)+'%';
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);Object.assign(e,props);e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e};
const btn=(t,fn,go)=>h('button',{textContent:t,onclick:fn,className:go?'go':''}),row=(...b)=>h('div',{className:'row'},b),p=(t,c='')=>h('p',{textContent:t,className:c});
let store,view='hoje',busy=false,token=0;
const show=(...k)=>{app.replaceChildren(...k.flat().filter(Boolean));scrollTo(0,0)};
const nav=()=>{for(const[id,v]of[['tHoje','hoje'],['tProg','progresso']])document.getElementById(id).setAttribute('aria-current',view===v?'page':'false')};
function go(v){stopAll();token++;busy=false;view=v;nav();v==='hoje'?home():progress()}
document.getElementById('tHoje').onclick=()=>go('hoje');document.getElementById('tProg').onclick=()=>go('progresso');
// Uma tela que espera a pessoa. Se ela sair da sessão, a espera nunca continua.
const wait=(build,mine=token)=>new Promise(r=>build(v=>{if(mine===token)r(v)}));

// Um bloco de fala: botão, transcrição ao vivo e resultado.
function mic(label,{max=60,onDone,timer}){
  const out=h('div',{className:'box',ariaLive:'polite',textContent:'A transcrição aparece aqui.'}),b=btn(label,null,true),clock=h('div',{id:'timer'});let s=null,tick;
  b.onclick=async()=>{if(s){s.stop();return}b.textContent='Terminei';out.textContent='Ouvindo…';s=listen({max,onText:t=>out.textContent=t});const t0=Date.now();
    if(timer)tick=setInterval(()=>clock.textContent=Math.max(0,max-Math.round((Date.now()-t0)/1000))+' s',250);
    const r=await s.promise;clearInterval(tick);s=null;b.textContent=label;
    if(r.error||!r.text){out.textContent=why(r.error)||'Nada foi captado. Esta tentativa não conta.';return}
    out.textContent=r.text;onDone(r,b,out)};
  if(timer)clock.textContent=max+' s';return[timer&&clock,row(b),out]}

function home(){
  const s=store.state,d=E.dueItems(s.items,today()).length,done=s.sessions.filter(x=>x.day===today()).length;
  show(h('h1',{textContent:done?'Mais um treino hoje?':'Quanto tempo você tem?'}),
    p(d?`${d} ${d>1?'frases esperam':'frase espera'} revisão. A sessão já vem montada.`:'A sessão já vem montada. Você vai falar desde o primeiro minuto.'),
    row(...[5,15,25].map(m=>btn(m+' minutos',()=>session(m),m===15))),
    !canListen&&p(why('unsupported')),
    p('Fale só de situações inventadas. O Chrome pode enviar sua voz ao serviço do Google para transcrever.','soft'),h('p',{className:'soft',id:'sync',textContent:'Progresso: '+store.mode+'.'}))}

async function session(min){
  if(busy)return;busy=true;const mine=token,t0=Date.now(),shown=new Set(),speak={s:0};
  const max=min===5?4:min===15?8:12,st=store.state;
  // Item apresentado e nunca respondido (página recarregada, sessão interrompida) volta primeiro.
  const pending=Object.entries(st.items).filter(([k,v])=>!v.history.length&&byId[k]).map(([k])=>k);
  const due=[...new Set([...pending,...E.dueItems(st.items,today()).filter(([k,v])=>v.frontier!=='spontaneous'&&byId[k]).map(([k])=>k)])].slice(0,max);
  const free=BANK.filter(b=>!st.items[b.id]).map(b=>b.id),q=Math.max(0,Math.min(free.length,E.newQuota(st.items,today()),(min===5?1:min===15?3:5)-pending.length,max-due.length));
  // Alterna cotidiano e trabalho entre os itens novos.
  const fresh=['cotidiano','trabalho'].map(a=>free.filter(i=>byId[i].area===a)),news=[];for(let i=0;news.length<q&&i<free.length*2;i++){const x=fresh[i%2].shift();if(x)news.push(x)}
  news.forEach(i=>store.add('add',{item:i,start:'recall'}));
  const list=[...due,...news];
  for(let i=0;i<list.length;i++){await reviewItem(list[i],`Revisão ${i+1} de ${list.length}`,shown,speak);if(mine!==token)return}
  await rounds(min===5?[60]:[90,60,45],shown,speak);if(mine!==token)return;
  for(let i=0;i<(min===5?0:min===15?1:2);i++){await factCard(shown,speak);if(mine!==token)return}
  store.add('session',{minutes:Math.max(1,Math.round((Date.now()-t0)/6e4)),spoken:speak.s});busy=false;
  const c=store.state.cards.filter(x=>x.day===today());
  show(h('h1',{textContent:'Treino concluído'}),p(`Você falou por ${Math.floor(speak.s/60)} min ${speak.s%60} s.`),c.length?p(`Fatos que chegaram ao ouvinte hoje: ${c.reduce((a,x)=>a+x.ok,0)} de ${c.length*8}.`):null,p('Uma sessão não mostra evolução. O progresso aparece com várias fichas ao longo das semanas.','soft'),row(btn('Voltar',()=>go('hoje'),true)))}

function reviewItem(id,head,shown,speak){return wait(next=>{
  const b=byId[id],it=store.state.items[id];shown.add(id);
  const level=it.frontier==='spontaneous'?'guided':it.frontier,last=it.evidence.guided.at(-1)?.context;
  const k=[0,1,2].find(i=>id+'-'+i!==last&&!it.history.some(x=>x.context===id+'-'+i))??[0,1,2].find(i=>id+'-'+i!==last),ctx=level==='guided'?id+'-'+k:null;
  let hinted=false,closed=false;const rec=result=>{if(closed)return;closed=true;store.add('try',{item:id,level,result,context:ctx})};
  const foot=h('div');
  if(level==='recognition'){const others=BANK.filter(x=>x!==b).sort(()=>Math.random()-.5).slice(0,3),opts=[b,...others].sort(()=>Math.random()-.5);
    show(p(head,'soft'),h('h2',{textContent:'O que você ouviu?'}),row(btn('Ouvir',()=>say(b.target),true)),h('div',{className:'row'},opts.map(o=>btn(o.mean,()=>{rec(o===b?'ok':'fail');foot.replaceChildren(p(o===b?'Isso.':'Era: '+b.mean),p(b.target,'say'),row(btn('Continuar',next,true)))})),btn('Não sei',()=>{rec('fail');foot.replaceChildren(p(b.target,'say'),p(b.mean),row(btn('Continuar',next,true)))})),foot);return}
  const answer=()=>{foot.replaceChildren(p(b.target,'say'),row(btn('Ouvir modelo',()=>say(b.target)),btn('Eu já tinha dito isso',()=>{rec('unscored');next()}),btn('Não tinha lembrado',()=>{rec('fail');foot.replaceChildren(p('Diga uma vez em voz alta e siga. Ela volta amanhã.'),p(b.target,'say'),row(btn('Ouvir modelo',()=>say(b.target)),btn('Continuar',next,true)))})))};
  show(p(head,'soft'),h('h2',{textContent:level==='recall'?'Diga em inglês':'O que você diria?'}),p(level==='recall'?b.mean:b.s[k],'say'),
    mic('Falar',{max:30,onDone(r,btnMic){speak.s+=r.seconds;if(closed)return;
      if(b.re.test(r.text.replace(/[’`]/g,"'"))){rec(hinted?'partial':'ok');btnMic.disabled=true;foot.replaceChildren(p(hinted?'Chegou, com ajuda. Ela volta logo, sem pista.':'Chegou.'),p('Uma forma possível: '+b.target,'soft'),row(btn('Ouvir modelo',()=>say(b.target)),btn('Continuar',next,true)))}
      else foot.replaceChildren(p('Não reconheci a expressão que esta frase treina. Pode ter sido o reconhecedor, ou outra forma correta de dizer.'),row(btn('Dar uma pista',()=>{hinted=true;foot.replaceChildren(p('Começa com: “'+b.target.split(' ').slice(0,2).join(' ')+'…”'),row(btn('Ver resposta',answer)))}),btn('Ver resposta',answer)))}}),
    foot,row(btn('Não lembro',()=>{if(!closed)answer()})))})}

// Uso sem aviso: só acerto conta. Expressão mostrada hoje não vale como espontânea.
function spotted(text,shown,context){const t=text.replace(/[’`]/g,"'"),got=[];
  for(const b of BANK)if(b.re.test(t)&&!shown.has(b.id)){if(!store.state.items[b.id])store.add('add',{item:b.id,start:'recall'});store.add('try',{item:b.id,level:'spontaneous',result:'ok',context});shown.add(b.id);got.push(b)}
  return got}

async function rounds(times,shown,speak){
  // Prefere um tema que crie a necessidade de um item já pronto para uso livre, sem avisar.
  const ready=E.dueItems(store.state.items,today()).filter(([k,v])=>v.frontier==='spontaneous'&&!shown.has(k)).map(([k])=>byId[k])[0];
  const n=store.state.talks.length,theme=ready?ready.s[n%3]+' Dê detalhes e diga o que vai fazer.':THEMES[n%THEMES.length],ctx='fala-'+today()+'-'+n;let prev='';
  for(let i=0;i<times.length;i++)await wait(next=>{const foot=h('div');
    show(p(times.length>1?`Rodada ${i+1} de ${times.length}`:'Fala livre','soft'),h('h2',{textContent:i?'De novo, com menos tempo':'Fale sem preparar'}),p(theme,'say'),
      i?p('Mesma mensagem, menos pausas. Não precisa correr. Escolha um ponto para dizer melhor.'):p('Travou? Diga com outras palavras e siga. Ninguém interrompe.'),
      prev?h('details',{},h('summary',{textContent:'Ver o que foi transcrito antes'}),p(prev)):null,
      mic('Começar',{max:times[i],timer:true,onDone(r,b){b.disabled=true;speak.s+=r.seconds;prev=r.text;const got=spotted(r.text,shown,ctx);store.add('talk',{round:i+1,seconds:r.seconds,words:r.text.split(/\s+/).length,theme});
        foot.replaceChildren(got.length?p('Você usou sem ninguém pedir: '+got.map(x=>x.target.replace(/[.?]$/,'')).join('; ')+'.'):p('Transcrito. Aqui não há correção automática: leia e escolha um ponto para melhorar.'),row(btn(i<times.length-1?'Próxima rodada':'Continuar',next,true)))}}),foot,row(btn('Pular',next)))})}

function factCard(shown,speak){return wait(next=>{
  const n=store.state.cards.length,c=makeCard(TEMPLATES[n%TEMPLATES.length]),ul=h('ul',{},c.facts.map(f=>h('li',{textContent:f.label}))),foot=h('div');
  show(p('Ouvinte cego','soft'),h('h2',{textContent:c.title}),p(c.role+' Faça os 8 fatos chegarem, com as suas palavras.'),ul,row(btn('Ouvir a outra pessoa',()=>say(c.ask))),
    mic('Falar',{max:120,timer:true,onDone(r,b){b.disabled=true;speak.s+=r.seconds;const got=check(c,r.text),ok=got.filter(Boolean).length;spotted(r.text,shown,'ficha-'+today()+'-'+n);
      store.add('card',{kind:c.kind,ok,total:8,missed:c.facts.filter((_,i)=>!got[i]).map(f=>f.label),heard:r.text});[...ul.children].forEach((l,i)=>l.className=got[i]?'ok':'no');
      foot.replaceChildren(p(`Chegaram ${ok} de 8 fatos.`),ok<8?p('O traço significa “não confirmado”: pode ter sido a fala, o reconhecedor ou uma forma que a regra não previu.'):null,h('details',{},h('summary',{textContent:'Ver uma forma de dizer'}),p(c.sample),btn('Ouvir',()=>say(c.sample,.95))),row(btn('Continuar',next,true)))}}),foot,row(btn('Pular',next)))})}

function progress(){
  const s=store.state,names={recall:'Lembra',guided:'Usa quando pedem',spontaneous:'Usa sem aviso'},items=Object.values(s.items),since=E.plus(today(),-27),ses=s.sessions.filter(x=>x.day>=since);
  const count=l=>items.filter(i=>E.proven(i)===l).length,none=items.filter(i=>!['recall','guided','spontaneous'].includes(E.proven(i))).length;
  const sum=c=>c.reduce((a,x)=>a+x.ok,0),bar=(t,n)=>h('div',{className:'bar'},h('span',{textContent:t}),h('i',{style:`width:${items.length?n/items.length*100:0}%`}),h('span',{textContent:n}));
  let facts;if(s.cards.length<3)facts=p(`${s.cards.length} de 3 fichas necessárias para mostrar uma faixa.`);
  else{const k=sum(s.cards.slice(-6)),n=Math.min(6,s.cards.length)*8,[a,b]=E.wilson(k/1.5,n/1.5);facts=[p(`${pct(k/n)} nas últimas ${n/8} fichas (provável entre ${pct(a)} e ${pct(b)}).`)];
    if(s.cards.length>=12){const r=E.compare(sum(s.cards.slice(0,6)),48,k,48);facts.push(p({up:'Melhorou em relação às seis primeiras.',down:'Caiu em relação às seis primeiras.',inconclusive:'Comparado às seis primeiras: ainda inconclusivo.'}[r.verdict]))}else facts.push(p('A comparação com o início aparece a partir de 12 fichas.','soft'))}
  const inp=h('textarea',{ariaLabel:'Dados para importar'});const ta=h('textarea',{readOnly:true,ariaLabel:'Seus dados',value:JSON.stringify(store.books)}),cp=p('','soft');
  show(h('h1',{textContent:'O que já está comprovado'}),h('h2',{textContent:'Mensagens que chegaram'}),facts,h('h2',{textContent:'Frases por domínio'}),
    items.length?[...Object.entries(names).reverse().map(([l,t])=>bar(t,count(l))),bar('Ainda sem prova',none)]:p('Faça a primeira sessão para começar o mapa.'),
    p('Cada degrau pede duas provas em dias diferentes. “Usa sem aviso” pede 7 dias entre elas.','soft'),
    h('h2',{textContent:'Hábito, 28 dias'}),p(`${(n=>n+(n===1?' dia, ':' dias, '))(new Set(ses.map(x=>x.day)).size)}${Math.round(ses.reduce((a,x)=>a+x.spoken,0)/60)} minutos falando. Hábito não é prova de aprendizagem.`),
    h('h2',{textContent:'Seus dados'}),p('Situação: '+store.mode+'.','soft'),h('details',{},h('summary',{textContent:'Ver e copiar tudo'}),ta,row(btn('Copiar',async()=>{try{await navigator.clipboard.writeText(ta.value);cp.textContent='Copiado.'}catch{ta.select();cp.textContent='Selecionei o texto. Copie pelo menu do aparelho.'}})),cp),
    h('details',{},h('summary',{textContent:'Trazer dados de outra versão'}),p('Cole aqui o texto copiado de “Ver e copiar tudo”. Nada é apagado; o que já existe não se repete.'),inp,row(btn('Importar',()=>{try{const n=store.merge(inp.value);progress();alert(n?n+' registros importados.':'Nada novo para importar.')}catch{alert('Não reconheci esse texto. Copie de novo, inteiro.')}}))),
    !self.claude&&h('h2',{textContent:'Teste do Whisper'}),!self.claude&&p('Compara o reconhecedor que roda no aparelho com o do Chrome.'),!self.claude&&h('p',{},h('a',{href:'./whisper.html',textContent:'Abrir o teste',style:'color:var(--hot)'})))}
if(!self.claude&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

store=await openStore(()=>{const e=document.getElementById('sync');if(e)e.textContent='Progresso: '+store.mode+'.';else if(view==='progresso'&&!busy&&store)progress()});
nav();home();
