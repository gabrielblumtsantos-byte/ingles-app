import*as E from'./engine.js';import{BANK,THEMES,THEME_MODELS,THEME_TWISTS}from'./bank.js';import{makeCard,check,TEMPLATES}from'./facts.js';import{LESSONS,PLACEMENT,PASS,LEVEL_NAMES,levelOf,nextLesson}from'./lessons.js';import{correct,missing,judge,apostrophes,near}from'./correct.js';import{getKey,setKey,review as aiReview,reason}from'./ai.js';
import{openStore,today}from'./store.js';import{listen,say,stopAll,why,canListen}from'./voice.js';import{record,stopRecord,prepare,canRecord}from'./rec.js';
const app=document.getElementById('app'),byId=Object.fromEntries(BANK.map(b=>[b.id,b])),pct=x=>Math.round(x*100)+'%';
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);Object.assign(e,props);e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e};
const btn=(t,fn,go)=>h('button',{textContent:t,onclick:fn,className:go?'go':''}),row=(...b)=>h('div',{className:'row'},b),p=(t,c='')=>h('p',{textContent:t,className:c});
let store,view='hoje',busy=false,token=0;
const show=(...k)=>{app.replaceChildren(...k.flat().filter(Boolean));scrollTo(0,0)};
const nav=()=>{for(const[id,v]of[['tHoje','hoje'],['tProg','progresso']])document.getElementById(id).setAttribute('aria-current',view===v?'page':'false')};
function go(v){stopAll();stopRecord();token++;busy=false;view=v;nav();v==='hoje'?home():progress()}
document.getElementById('tHoje').onclick=()=>go('hoje');document.getElementById('tProg').onclick=()=>go('progresso');
// Uma tela que espera a pessoa. Se ela sair da sessão, a espera nunca continua.
const wait=(build,mine=token)=>new Promise(r=>build(v=>{if(mine===token)r(v)}));

// Qual reconhecedor usar: o do navegador, o Whisper no aparelho ou a IA do Google.
const VK='ingles.voz';const engine=()=>{let v='';try{v=localStorage.getItem(VK)||''}catch{}if(self.claude||!canRecord)return'navegador';return v==='google'&&!getKey()?'navegador':v||(canListen?'navegador':'whisper')};
const setEngine=v=>{try{localStorage.setItem(VK,v)}catch{}};
const ENGINES={navegador:'do navegador',whisper:'Whisper, neste aparelho',google:'IA do Google'};
// Troca de reconhecedor. O Whisper só vira padrão depois de baixado.
function engineChoice(done){const now=engine(),msg=p('','soft');msg.ariaLive='polite';if(self.claude||!canRecord)return[p('Este navegador só oferece o reconhecedor padrão.','soft')];
  const use=v=>{setEngine(v);done()},bw=btn('Whisper (baixa cerca de 75 MB)',async()=>{bw.disabled=true;msg.textContent='Preparando…';try{await prepare((a,b)=>msg.textContent=`Baixando: ${(a/1e6).toFixed(0)} de ${(b/1e6).toFixed(0)} MB`);use('whisper')}catch{bw.disabled=false;msg.textContent='Não consegui preparar o Whisper aqui. Confira a internet ou use outra opção.'}}),
    bg=btn('IA do Google',()=>{if(getKey())use('google');else msg.textContent='Primeiro ligue a correção por IA em Progresso. A mesma chave serve para a voz.'}),bn=canListen&&btn('Do navegador',()=>use('navegador'));
  return[p('Whisper: a voz não sai do aparelho; pode ser lento. IA do Google: a gravação vai para o Google, que pode usá-la para melhorar os produtos dele.','soft'),row(now!=='whisper'&&bw,now!=='google'&&bg,now!=='navegador'&&bn),msg].filter(Boolean)}
// Um bloco de fala: botão, transcrição ao vivo e resultado.
function mic(label,{max=60,onDone,timer}){
  const out=h('div',{className:'box',ariaLive:'polite',textContent:'A transcrição aparece aqui.'}),b=btn(label,null,true),alt=h('div'),clock=h('div',{id:'timer'});let s=null,tick;
  b.onclick=async()=>{if(s){s.stop();if(tick)clearInterval(tick);b.disabled=true;b.textContent='Um instante…';return}stopAll();alt.replaceChildren();b.textContent='Terminei';out.textContent='Ouvindo…';const eng=engine(),o={max,onText:t=>out.textContent=t};s=eng==='navegador'?listen(o):record(eng,o);const t0=Date.now();
    if(timer)tick=setInterval(()=>clock.textContent=Math.max(0,max-Math.round((Date.now()-t0)/1000))+' s',250);
    const r=await s.promise;clearInterval(tick);s=null;b.textContent=label;b.disabled=false;
    if(r.error||!r.text){out.textContent=r.message||why(r.error)||'Nada foi captado. Esta tentativa não conta.';alt.replaceChildren(h('details',{},h('summary',{textContent:'Usar outro reconhecedor de voz'}),...engineChoice(()=>{alt.replaceChildren(p('Agora: '+ENGINES[engine()]+'. Fale de novo.','soft'))})));return}
    out.textContent=r.text;onDone(r,b,out)};
  if(timer)clock.textContent=max+' s';return[timer&&clock,row(b),out,alt]}

// Resposta por escrito, para quando não dá para falar.
function writer(onDone){const inp=h('input',{autocapitalize:'off',autocomplete:'off',spellcheck:false,ariaLabel:'Sua resposta em inglês',placeholder:'Escreva em inglês'}),send=()=>inp.value.trim()&&onDone({text:inp.value.trim(),seconds:0},ok);
  const ok=btn('Conferir',send);inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send()}};return h('details',{},h('summary',{textContent:'Prefiro escrever agora'}),inp,row(ok))}
const fixes=(text,max=3,typed=false)=>{const c=correct(text);return c.length?[h('h2',{textContent:c.length>1?'Pontos para acertar':'Um ponto para acertar'}),...c.slice(0,max).map(x=>h('div',{className:'fix'},h('p',{},h('s',{textContent:x.said}),' → ',h('mark',{textContent:x.better})),p(x.why,'soft'))),typed?null:p('Se você não disse assim, foi o reconhecedor. Ignore.','soft')].filter(Boolean):[]};
const compare=(said,model)=>h('div',{className:'fix'},p('Entendi: '+said,'soft'),h('p',{},'Modelo: ',missing(said,model).flatMap(([w,ok])=>[ok?w:h('mark',{textContent:w}),' '])));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// Pergunta de escolha. Em teach, explica na hora; no nivelamento, só segue.
const choice=(head,q,opts,why,{teach=true,audio,above}={})=>wait(next=>{const foot=h('div'),box=h('div',{className:'opt'});let done=false;
  const pick=(b,o)=>{if(done)return;const ok=o===opts[0];if(!teach){done=true;next(o);return}done=true;[...box.children].forEach(x=>{if(x.textContent===opts[0])x.classList.add('right');else if(x===b)x.classList.add('wrong')});
    foot.replaceChildren(p(ok?'Isso.':'A resposta é: '+opts[0]+'.'),p(why),row(btn('Continuar',()=>next(ok),true)));foot.scrollIntoView({block:'nearest'})};
  box.append(...shuffle(opts).map(o=>{const b=btn(o,()=>pick(b,o));return b}),btn('Não sei',()=>pick(null,null)));
  show(p(head,'soft'),above,h('p',{className:'say',textContent:q}),audio&&row(btn('Ouvir',()=>say(audio),true)),box,foot)});

async function placement(){if(busy)return;busy=true;const mine=token;
  await wait(next=>show(h('h1',{textContent:'Vamos achar o seu ponto de partida'}),p('São de 8 a 16 perguntas rápidas de leitura e escuta. Não precisa falar. Na dúvida, toque em “Não sei”: chutar só atrapalha o resultado.'),row(btn('Começar',next,true))));if(mine!==token)return;
  let level=1;const scores=[],answers=[];
  for(const[k,band]of PLACEMENT.entries()){let ok=0;for(const[i,[q,o,a]]of band.entries()){const got=await choice(`Pergunta ${k*8+i+1}`,q,o,'',{teach:false,audio:a||null});if(mine!==token)return;answers.push([k,i,got]);if(got===o[0])ok++}
    scores.push(ok);if(ok<PASS)break;level++}
  store.add('level',{level,scores,answers});busy=false;const lost=answers.length-scores.reduce((a,x)=>a+x,0);
  show(h('h1',{textContent:'Seu ponto de partida'}),p(LEVEL_NAMES[level],'say'),p(`Você acertou ${scores.map(x=>x+' de 8').join(' e depois ')}.`),
    lost?row(btn(lost>1?`Ver os ${lost} erros`:'Ver o erro',()=>mistakes(answers),true)):null,
    level===3?p('O teste não mede além daqui. Quem já é fluente também para neste ponto, e as lições podem parecer fáceis.'):null,
    p('Isso mede leitura e escuta, não a sua fala. É uma estimativa curta, não um certificado. As lições sobem ou descem sozinhas conforme você acerta.','soft'),row(btn('Começar a primeira lição',()=>session(15),!lost),btn('Hoje não',()=>go('hoje'))))}

// Cada erro do nivelamento: o que você marcou, o certo, o porquê e o áudio.
function mistakes(answers){const bad=answers.filter(([k,i,g])=>g!==PLACEMENT[k][i][1][0]);
  show(h('h1',{textContent:'O que você errou'}),...bad.map(([k,i,g])=>{const[q,o,a,w]=PLACEMENT[k][i],fill=x=>q.includes('___')?q.replace('___',x):x;
    return h('div',{className:'fix'},a?h('p',{},'Foi dito: ',h('b',{textContent:a})):q.includes('___')?null:p(q),g?h('p',{},'Você marcou: ',h('s',{textContent:fill(g)})):p('Você marcou: Não sei','soft'),h('p',{},'Certo: ',h('mark',{textContent:fill(o[0])})),p(w,'soft'),(a||q.includes('___'))&&row(btn('Ouvir',()=>say(a||fill(o[0])))))}),
    p('Fica guardado em Progresso.','soft'),row(btn('Começar a lição',()=>session(15),true),btn('Hoje não',()=>go('hoje'))))}

function home(){
  const s=store.state,lv=levelOf(s.events),d=E.dueItems(s.items,today()).length,done=s.sessions.some(x=>x.day===today()),les=lv&&nextLesson(s.events,lv),week=new Set(s.sessions.filter(x=>x.day>=E.plus(today(),-6)).map(x=>x.day)).size;
  if(!lv)return show(h('h1',{textContent:'Primeiro, o seu nível'}),p('Leva uns 4 minutos. Depois disso, cada treino começa ensinando algo do seu tamanho, antes de pedir que você fale.'),row(btn('Descobrir meu nível',placement,true)),p('O treino que você já fez continua salvo.','soft'),h('p',{className:'soft',id:'sync',textContent:'Progresso: '+store.mode+'.'}));
  show(h('h1',{textContent:done?'Mais um treino hoje?':'Quanto tempo você tem?'}),
    les&&p(`Lição de hoje: ${les.title}. Você lê, entende e pratica antes de falar.`),d?p(`${d} ${d>1?'frases voltam':'frase volta'} para revisão.`):null,
    row(...[5,15,25].map(m=>btn(m+' minutos',()=>session(m),m===15))),
    p(`${week} de 7 dias nesta semana. Em noite ruim, 5 minutos já contam.`,'soft'),
    !canListen&&!canRecord&&p(why('unsupported')),
    p('Fale só de situações inventadas. Para transcrever, o navegador pode enviar sua voz ao Google ou à Apple.','soft'),h('p',{className:'soft',id:'sync',textContent:'Progresso: '+store.mode+'.'}))}

function reader(les){const g=Object.fromEntries(Object.entries(les.gloss)),box=h('p',{className:'text'}),note=p('Toque nas palavras sublinhadas para ver o significado.','soft');
  les.text.split(/(\b[A-Za-z]+\b)/).forEach(w=>{const m=g[w.toLowerCase()];box.append(m?h('button',{className:'w',textContent:w,onclick:()=>{note.textContent=w+' = '+m}}):w)});note.ariaLive='polite';
  return[box,note,row(btn('Ouvir',()=>say(les.text)),btn('Mais devagar',()=>say(les.text,.75)),btn('Parar',stopAll))]}

async function lesson(les,level,shown,speak){const mine=token,T='Lição: '+les.title;let ok=0;
  await wait(next=>show(p(T,'soft'),h('h2',{textContent:'Leia e ouça'}),...reader(les),row(btn('Já li',next,true))));if(mine!==token)return false;
  for(const[i,[q,o,w]]of les.q.entries()){stopAll();if(await choice(`Entendeu? ${i+1} de 3`,q,o,w,{above:h('details',{},h('summary',{textContent:'Ver o texto de novo'}),h('p',{className:'text',textContent:les.text}))}))ok++;if(mine!==token)return false}
  await wait(next=>show(p(T,'soft'),h('h2',{textContent:'O ponto de hoje'}),p(les.point),...les.ex.map(([a,b])=>h('div',{className:'fix'},h('p',{},h('s',{textContent:a})),h('p',{},h('mark',{textContent:b})))),h('h2',{textContent:'Duas frases para levar'}),
    ...les.items.map(id=>byId[id]).map(b=>h('div',{},h('p',{className:'say',textContent:b.target}),p(b.mean),p(b.tip,'soft'),row(btn('Ouvir',()=>say(b.target))))),row(btn('Praticar',next,true))));if(mine!==token)return false;
  for(const[i,[q,o,w]]of les.d.entries()){stopAll();if(await choice(`Prática ${i+1} de 3`,q,o,w))ok++;if(mine!==token)return false}
  for(const id of les.items){const b=byId[id];await wait(next=>{const foot=h('div'),res=(r,ob)=>{speak.s+=r.seconds;const hit=b.re.test(r.text.replace(/[’`]/g,"'"));foot.replaceChildren(p(hit?'Chegou.':'Compare com o modelo e tente mais uma vez, se quiser.'),compare(r.text,b.target),hit?'':p(b.tip),...fixes(r.text,1),row(btn('Ouvir modelo',()=>say(b.target)),btn('Continuar',next,true)))};
    show(p('Agora fale. Isto é treino, não prova.','soft'),h('h2',{textContent:'Ouça e repita'}),h('p',{className:'say',textContent:b.target}),p(b.mean,'soft'),row(btn('Ouvir',()=>say(b.target))),mic('Falar',{max:20,onDone:res}),foot,row(btn('Pular',next)))});if(mine!==token)return false}
  const feel=await wait(next=>show(h('h2',{textContent:'Como foi esta lição?'}),p(`Você acertou ${ok} de 6. A sua resposta ajuda a escolher a próxima.`),row(btn('Fácil',()=>next('facil')),btn('No ponto',()=>next('ponto')),btn('Difícil',()=>next('dificil')))));if(mine!==token)return false;
  // Praticar no mesmo dia não prova nada: as frases entram na revisão a partir de amanhã.
  les.items.forEach(id=>{shown.add(id);if(!store.state.items[id])store.add('add',{item:id,start:'recall'})});
  store.add('lesson',{lesson:les.id,level:les.level,score:ok,total:6,feel});return true}

async function session(min){
  if(busy)return;busy=true;const mine=token,t0=Date.now(),shown=new Set(),speak={s:0},st=store.state,before=levelOf(st.events),les=nextLesson(st.events,before);
  // Sorteio da revisão é fixado antes da lição. Item criado hoje só volta amanhã.
  const due=E.dueItems(st.items,today()).filter(([k,v])=>v.frontier!=='spontaneous'&&byId[k]).map(([k])=>k).slice(0,min===5?4:min===15?6:12);
  const learn=les&&(min>5||due.length<3);
  if(learn){if(!await lesson(les,before,shown,speak)||mine!==token)return}
  const back=due.filter(i=>!shown.has(i));
  for(let i=0;i<back.length;i++){await reviewItem(back[i],`Revisão ${i+1} de ${back.length}`,shown,speak);if(mine!==token)return}
  if(min>5||!learn){await rounds(min===5?[60]:min===15?[60,45,45]:[90,60,45,60],shown,speak,learn?les:null,min>5);if(mine!==token)return}
  const cards=min===25?1:min===15&&(!learn||st.sessions.length%2)?1:0;
  for(let i=0;i<cards;i++){await factCard(shown,speak);if(mine!==token)return}
  store.add('session',{minutes:Math.max(1,Math.round((Date.now()-t0)/6e4)),spoken:speak.s});busy=false;
  const now=levelOf(store.state.events);
  show(h('h1',{textContent:'Treino concluído'}),learn?[p('Hoje você aprendeu:'),h('ul',{},les.items.map(i=>h('li',{textContent:byId[i].target})))]:null,p(`Você falou por ${Math.floor(speak.s/60)} min ${speak.s%60} s.`),
    now!==before?p('As próximas lições mudam para: '+LEVEL_NAMES[now]+'.'):null,learn?p('Amanhã elas voltam sem o modelo na tela. É essa lembrança que fixa.','soft'):null,row(btn('Voltar',()=>go('hoje'),true)))}

function reviewItem(id,head,shown,speak){return wait(next=>{
  const b=byId[id],it=store.state.items[id];shown.add(id);
  const level=it.frontier==='spontaneous'?'guided':it.frontier,last=it.evidence.guided.at(-1)?.context;
  const k=[0,1,2].find(i=>id+'-'+i!==last&&!it.history.some(x=>x.context===id+'-'+i))??[0,1,2].find(i=>id+'-'+i!==last),ctx=level==='guided'?id+'-'+k:null;
  let hinted=false,closed=false,modality='speech',said='';const rec=result=>{if(closed)return;closed=true;store.add('try',{item:id,level,result,context:ctx,modality,said})};
  const foot=h('div');
  if(level==='recognition'){const others=BANK.filter(x=>x!==b).sort(()=>Math.random()-.5).slice(0,3),opts=[b,...others].sort(()=>Math.random()-.5);
    show(p(head,'soft'),h('h2',{textContent:'O que você ouviu?'}),row(btn('Ouvir',()=>say(b.target),true)),h('div',{className:'row'},opts.map(o=>btn(o.mean,()=>{rec(o===b?'ok':'fail');foot.replaceChildren(p(o===b?'Isso.':'Era: '+b.mean),p(b.target,'say'),row(btn('Continuar',next,true)))})),btn('Não sei',()=>{rec('fail');foot.replaceChildren(p(b.target,'say'),p(b.mean),row(btn('Continuar',next,true)))})),foot);return}
  const explain=()=>[said?compare(said,b.target):p(b.target,'say'),p(b.tip),...(said?fixes(said,2):[])];
  const answer=()=>{foot.replaceChildren(...explain(),row(btn('Ouvir modelo',()=>say(b.target))),p('E então?','soft'),row(btn('Eu já tinha dito isso',()=>{rec('unscored');next()}),btn('Não tinha lembrado',()=>{rec('fail');foot.replaceChildren(p(b.target,'say'),p('Diga uma vez em voz alta e siga. Ela volta amanhã.'),row(btn('Ouvir modelo',()=>say(b.target)),btn('Continuar',next,true)))})));foot.scrollIntoView({block:'nearest'})};
  // Depois de registrada, outra tentativa ainda é conferida, mas não muda o resultado.
  const res=mode=>(r,b0)=>{speak.s+=r.seconds;const text=mode==='text'?apostrophes(r.text):r.text,j=judge(text,b,level==='recall'),late=closed,spelled=text!==r.text.replace(/[’`]/g,"'")?p('Na escrita, use o apóstrofo: '+[...new Set(text.split(/\s+/).filter(w=>w.includes("'")&&!r.text.replace(/[’`]/g,"'").includes(w)))].join(', ')+'.','soft'):'';
      if(!late){modality=mode;said=text}const more=[spelled,late?p('Tentativa extra: não muda o que já foi registrado.','soft'):''],go=row(btn('Ouvir modelo',()=>say(b.target)),btn('Continuar',next,true)),two=h('div',{className:'fix'},p('Você: '+text),p('Modelo: '+b.target));
      if(j.hit){if(!late)rec(hinted?'partial':'ok');const help=!late&&hinted?p('Com dica, ela volta logo para você tentar sozinho.','soft'):'';
        foot.replaceChildren(...(j.same?[p('Certo.')]:j.right?[p('Certo. O modelo é só outra forma de dizer.'),two]:j.errors.length?[p('Você usou a expressão certa, mas há um ajuste.'),compare(text,b.target),...fixes(text,2,mode==='text')]:[p('A expressão treinada está certa. Compare o resto com o modelo.'),two]),help,...more,go)}
      else if(j.right)foot.replaceChildren(p('Está certo também.'),two,p('Esta revisão treina outra expressão. Quer tentar com ela?','soft'),...more,row(late?'':btn('Tentar com ela',()=>{hinted=true;foot.replaceChildren(p('Começa com: “'+b.target.split(' ').slice(0,2).join(' ')+'…”'))}),btn('Continuar',()=>{rec('unscored');next()},true)));
      else if(late)foot.replaceChildren(...(j.errors.length?fixes(text,2,mode==='text'):[p('Entendi “'+text+'”. Compare com o modelo.')]),compare(text,b.target),...more,go);
      else if(near(text,b.target).close){const q=near(text,b.target);hinted=true;foot.replaceChildren(p('Quase. Você já tem boa parte da frase.'),h('div',{className:'fix'},p('Você: '+text,'soft'),h('p',{className:'say',textContent:q.parts.map(x=>x.t).join(' ')}),...q.parts.filter(x=>x.form).map(x=>p('('+x.form+'): a palavra é essa, mas muda a forma.','soft'))),...(j.errors.length?j.errors.slice(0,2).map(x=>p(x.why)):[]),p('Complete o que falta e tente de novo.'),...more,row(btn('Ver resposta e explicação',answer)))}
      else foot.replaceChildren(...(j.errors.length?fixes(text,2,mode==='text'):[p('Ouvi: “'+text+'”. Ainda está longe da frase de hoje.'),p(mode==='text'?'Peça uma pista ou veja a resposta com a explicação.':'Se você disse outra coisa, fale de novo. Se foi isso mesmo, peça uma pista ou veja a resposta com a explicação.','soft')]),...more,row(btn('Dar uma pista',()=>{hinted=true;foot.replaceChildren(p('Começa com: “'+b.target.split(' ').slice(0,2).join(' ')+'…”'),row(btn('Ver resposta e explicação',answer)))}),btn('Ver resposta e explicação',answer)));
      foot.scrollIntoView({block:'nearest'})};
  // Dica antes de tentar: uma associação, sem entregar a frase. Com ela o acerto não vira prova.
  const tipBox=h('div'),tipBtn=btn('Quero uma dica',()=>{if(closed)return;hinted=true;tipBox.replaceChildren(h('div',{className:'fix'},p(b.cue),p('Com dica, a frase volta logo para você tentar sem ela.','soft')))});tipBox.append(row(tipBtn),p('Tente lembrar por uns 5 segundos antes de pedir.','soft'));
  show(p(head,'soft'),h('h2',{textContent:level==='recall'?'Diga em inglês':'O que você diria?'}),p(level==='recall'?b.mean:b.s[k],'say'),
    mic('Falar',{max:30,onDone:res('speech')}),writer(res('text')),tipBox,foot,row(btn('Não lembro',()=>{if(!closed)answer()})))})}

// Uso sem aviso: só acerto conta. Expressão mostrada hoje não vale como espontânea.
function spotted(text,shown,context){const t=text.replace(/[’`]/g,"'"),got=[];
  for(const b of BANK)if(b.re.test(t)&&!shown.has(b.id)){if(!store.state.items[b.id])store.add('add',{item:b.id,start:'recall'});store.add('try',{item:b.id,level:'spontaneous',result:'ok',context});shown.add(b.id);got.push(b)}
  return got}

// Depois da fala livre: a própria fala corrigida primeiro, depois as frases da lição.
// onBetter recebe a versão corrigida, que vira o modelo da rodada seguinte.
function feedback(text,theme,model,les,onBetter=()=>{}){const box=h('div'),ex=h('div'),used=les?les.items.map(i=>byId[i]).map(b=>[b,b.re.test(text.replace(/[’`]/g,"'"))]):[];
  const miss=used.filter(x=>!x[1]).map(x=>x[0]),hit=used.filter(x=>x[1]).map(x=>x[0]);
  const parts=[hit.length?p('Você usou da lição: '+hit.map(b=>b.target).join(' ')):'',...(miss.length?[h('h2',{textContent:'Faltou da lição'}),...miss.map(b=>h('div',{className:'fix'},h('p',{},h('mark',{textContent:b.target})),p(b.mean,'soft'),p(b.tip,'soft'),row(btn('Ouvir',()=>say(b.target)))))]:[])];
  const sample=own=>model&&ex.replaceChildren(own?h('details',{},h('summary',{textContent:'Ver outro exemplo'}),h('p',{className:'text',textContent:model})):h('h2',{textContent:'Um exemplo de outra pessoa'}),own?'':h('p',{className:'text',textContent:model}),own?'':row(btn('Ouvir',()=>say(model,.9))));
  const meant=()=>{const inp=h('input',{ariaLabel:'O que você quis dizer, em português',placeholder:'Ex.: fui com minha irmã, de moto'}),send=()=>inp.value.trim()&&run(inp.value.trim());inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send()}};
    return h('details',{},h('summary',{textContent:'Não era isso? Diga em português'}),inp,row(btn('Corrigir de novo',send)))};
  const turnOn=()=>h('details',{},h('summary',{textContent:'Corrigir a minha fala inteira'}),...aiPanel(()=>run(),false));
  const fallback=note=>box.replaceChildren(...fixes(text),note?p(note,'soft'):'',getKey()?row(btn('Tentar de novo',()=>run())):turnOn());
  const run=(pt='')=>{box.replaceChildren(p('Corrigindo a sua fala…','soft'));aiReview(text,theme,levelOf(store.state.events),getKey(),pt).then(a=>{onBetter(a.melhor);sample(true);
      box.replaceChildren(h('h2',{textContent:'A sua fala, corrigida'}),h('div',{className:'fix'},p('Você: '+text,'soft'),h('p',{className:'text'},missing(text,a.melhor).flatMap(([w,ok])=>[ok?w:h('mark',{textContent:w}),' ']))),p('Em destaque, o que mudou.','soft'),row(btn('Ouvir',()=>say(a.melhor,.9))),
        ...(a.erros.length?[h('h2',{textContent:'O que acertar'}),...a.erros.map(x=>h('div',{className:'fix'},h('p',{},h('s',{textContent:x.disse}),' → ',h('mark',{textContent:x.certo})),p(x.porque,'soft')))]:[p('Nenhum erro importante nesta fala.')]),meant(),p('Correção feita por IA. Ela pode errar e não conta no seu progresso.','soft'))},e=>fallback(reason(e)))};
  sample(false);getKey()?run():fallback('');
  return[box,...parts,ex]}

// As primeiras rodadas repetem a mesma mensagem; a última muda um detalhe (twist).
async function rounds(times,shown,speak,les,twist=false){const topic=les?.talk;
  // Prefere um tema que crie a necessidade de um item já pronto para uso livre, sem avisar.
  const ready=E.dueItems(store.state.items,today()).filter(([k,v])=>v.frontier==='spontaneous'&&!shown.has(k)).map(([k])=>byId[k])[0];
  const n=store.state.talks.length,theme=topic||(ready?ready.s[n%3]+' Dê detalhes e diga o que vai fazer.':THEMES[n%THEMES.length]),ctx='fala-'+today()+'-'+n,model=les?les.model:ready?ready.target:THEME_MODELS[n%THEMES.length],alt=les?les.twist:ready?[ready.s[(n+1)%3],ready.target]:THEME_TWISTS[n%THEMES.length],easy=levelOf(store.state.events)===1;let prev='',mine='';
  for(let i=0;i<times.length;i++)await wait(next=>{const foot=h('div'),last=twist&&i===times.length-1,task=last?alt[0]:theme,sample=last?alt[1]:model;
    show(p(times.length>1?`Rodada ${i+1} de ${times.length}`:'Fala livre','soft'),h('h2',{textContent:last?'Agora muda um detalhe':i?'De novo, com menos tempo':'Fale sem preparar'}),p(task,'say'),
      last?p('Use as mesmas frases e troque só o que mudou.'):i?p('Mesma mensagem, menos pausas. Não precisa correr. Escolha um ponto para dizer melhor.'):p('Travou? Diga com outras palavras e siga. Ninguém interrompe.'),
      les&&easy&&!i?[p('Pode usar estas frases:','soft'),h('ul',{},les.items.map(x=>h('li',{textContent:byId[x].target+' — '+byId[x].mean})))]:null,
      prev&&(easy||mine)?h('details',{},h('summary',{textContent:mine?'Espiar a minha fala corrigida':last?'Espiar o exemplo anterior':'Espiar o exemplo'}),h('p',{className:'text',textContent:mine||model})):null,
      prev?h('details',{},h('summary',{textContent:'Ver o que foi transcrito antes'}),p(prev)):null,
      mic('Começar',{max:times[i],timer:true,onDone(r,b){b.disabled=true;speak.s+=r.seconds;prev=r.text;const got=spotted(r.text,shown,ctx);store.add('talk',{round:i+1,seconds:r.seconds,words:r.text.split(/\s+/).length,theme:task,heard:r.text});
        foot.replaceChildren(...[got.length?p('Você usou sem ninguém pedir: '+got.map(x=>x.target.replace(/[.?]$/,'')).join('; ')+'.'):null,...feedback(r.text,task,sample,les,t=>{if(!last)mine=t}),row(btn(i<times.length-1?'Próxima rodada':'Continuar',next,true))].filter(Boolean))}}),foot,row(btn('Pular',next)))})}

function factCard(shown,speak){return wait(next=>{
  const n=store.state.cards.length,c=makeCard(TEMPLATES[n%TEMPLATES.length]),ul=h('ul',{},c.facts.map(f=>h('li',{textContent:f.label}))),foot=h('div');
  show(p('Ouvinte cego','soft'),h('h2',{textContent:c.title}),p(c.role+' Faça os 8 fatos chegarem, com as suas palavras.'),ul,row(btn('Ouvir a outra pessoa',()=>say(c.ask))),
    mic('Falar',{max:120,timer:true,onDone(r,b){b.disabled=true;speak.s+=r.seconds;const got=check(c,r.text),ok=got.filter(Boolean).length;spotted(r.text,shown,'ficha-'+today()+'-'+n);
      store.add('card',{kind:c.kind,ok,total:8,missed:c.facts.filter((_,i)=>!got[i]).map(f=>f.label),heard:r.text});[...ul.children].forEach((l,i)=>l.className=got[i]?'ok':'no');
      foot.replaceChildren(p(`Chegaram ${ok} de 8 fatos.`),ok<8?p('O traço significa “não confirmado”: pode ter sido a fala, o reconhecedor ou uma forma que a regra não previu.'):'',...fixes(r.text),h('h2',{textContent:'Uma forma de dizer'}),h('p',{className:'text',textContent:c.sample}),row(btn('Ouvir',()=>say(c.sample,.9)),btn('Continuar',next,true)))}}),foot,row(btn('Pular',next)))})}

function aiPanel(done=progress,title=true){const on=getKey(),inp=h('input',{type:'password',autocomplete:'off',ariaLabel:'Chave gratuita do Google AI Studio',placeholder:'Cole a chave aqui'}),msg=p('','soft');msg.ariaLive='polite';
  const save=async()=>{const k=inp.value.trim();if(!k)return;msg.textContent='Testando…';try{const a=await aiReview('I has a dog','Fale do seu animal.',1,k);setKey(k);done();if(title)alert('Funcionou. A IA corrigiu a frase de teste para: '+a.melhor)}catch(e){msg.textContent=reason(e)+(e.message==='limite'?' A chave não foi salva; tente mais tarde.':'')}};
  return[title&&h('h2',{textContent:'Correção por IA'}),...(on?[p('Ligada neste aparelho. O texto das falas livres vai para o Google, que pode usá-lo para melhorar os produtos dele.'),row(btn('Desligar e apagar a chave',()=>{setKey('');progress()}))]:[
    p('Corrige a fala inteira e explica o porquê. Usa o plano gratuito do Google.'),h('details',{open:!title},h('summary',{textContent:'Ligar agora'}),h('ol',{},h('li',{},'Abra o ',h('a',{href:'https://aistudio.google.com/apikey',target:'_blank',rel:'noopener',textContent:'Google AI Studio',style:'color:var(--hot)'}),' com a sua conta Google.'),h('li',{textContent:'Crie uma chave e copie. Não ative cobrança nem cadastre cartão.'}),h('li',{textContent:'Cole aqui. Ela fica só neste aparelho.'})),inp,row(btn('Testar e ligar',save,true)),msg,p('O texto das falas livres vai para o Google, que pode usá-lo para melhorar os produtos dele. Fale só de situações inventadas.','soft')),])]}

// Apagar o dia, para quando outra pessoa usou o aparelho. Dá para desfazer.
function dayPanel(){if(self.claude)return[];const R=store.removal,c=R.count(today()),old=R.removed,br=d=>d.split('-').reverse().slice(0,2).join('/');
  const what=[[c.lessons,'lição','lições'],[c.tries,'resposta','respostas'],[c.talks,'fala livre','falas livres'],[c.levels,'nivelamento','nivelamentos']].filter(x=>x[0]).map(([n,a,b])=>`${n} ${n>1?b:a}`).join(', ');
  return[h('details',{},h('summary',{textContent:'Apagar o treino de hoje'}),p(c.total?`Tira tudo o que foi registrado hoje neste aparelho${what?': '+what:''}. Os outros dias ficam.`:'Não há nada registrado hoje.'),
    c.total?row(btn('Apagar o dia de hoje',()=>{if(!confirm('Apagar tudo o que foi registrado hoje? Os outros dias ficam.'))return;try{R.removeDay(today());progress();alert('Pronto. O treino de hoje foi apagado.')}catch{alert('Não consegui guardar uma cópia de segurança, então não apaguei nada.')}})):null),
    old?row(btn('Desfazer: trazer de volta o dia '+br(old.day),()=>{R.undoRemove();progress()})):null].filter(Boolean)}

function progress(){
  const s=store.state,names={recall:'Lembra',guided:'Usa quando pedem',spontaneous:'Usa sem aviso'},items=Object.values(s.items),since=E.plus(today(),-27),ses=s.sessions.filter(x=>x.day>=since);
  const count=l=>items.filter(i=>E.proven(i)===l).length,none=items.filter(i=>!['recall','guided','spontaneous'].includes(E.proven(i))).length;
  const sum=c=>c.reduce((a,x)=>a+x.ok,0),bar=(t,n)=>h('div',{className:'bar'},h('span',{textContent:t}),h('i',{style:`width:${items.length?n/items.length*100:0}%`}),h('span',{textContent:n}));
  let facts;if(s.cards.length<3)facts=p(`${s.cards.length} de 3 fichas necessárias para mostrar uma faixa.`);
  else{const k=sum(s.cards.slice(-6)),n=Math.min(6,s.cards.length)*8,[a,b]=E.wilson(k/1.5,n/1.5);facts=[p(`${pct(k/n)} nas últimas ${n/8} fichas (provável entre ${pct(a)} e ${pct(b)}).`)];
    if(s.cards.length>=12){const r=E.compare(sum(s.cards.slice(0,6)),48,k,48);facts.push(p({up:'Melhorou em relação às seis primeiras.',down:'Caiu em relação às seis primeiras.',inconclusive:'Comparado às seis primeiras: ainda inconclusivo.'}[r.verdict]))}else facts.push(p('A comparação com o início aparece a partir de 12 fichas.','soft'))}
  const inp=h('textarea',{ariaLabel:'Dados para importar'});const ta=h('textarea',{readOnly:true,ariaLabel:'Seus dados',value:JSON.stringify(store.books)}),cp=p('','soft');
  const lv=levelOf(s.events),seen={};[...s.cards,...s.talks].forEach(x=>correct(x.heard||'').forEach(c=>{(seen[c.id]??={n:0,...c}).n++}));const errs=Object.values(seen).sort((a,b)=>b.n-a.n).slice(0,5);
  show(h('h1',{textContent:'O que já está comprovado'}),h('h2',{textContent:'Seu nível de leitura e escuta'}),p(lv?LEVEL_NAMES[lv]+'.':'Ainda não medido.'),row(btn(lv?'Refazer o nivelamento':'Descobrir meu nível',()=>{go('hoje');placement()})),(l=>l&&l.answers.some(([k,i,g])=>g!==PLACEMENT[k][i][1][0])?row(btn('Ver o que errei no nivelamento',()=>{go('hoje');mistakes(l.answers)})):null)(s.events.filter(e=>e.type==='level'&&e.answers).at(-1)),s.lessons.length?p(`Lições feitas: ${s.lessons.length} de ${LESSONS.length}.`,'soft'):null,
    h('h2',{textContent:'Erros que mais apareceram'}),errs.length?errs.map(x=>h('div',{className:'fix'},h('p',{},h('s',{textContent:x.said}),' → ',h('mark',{textContent:x.better}),x.n>1?` (${x.n} vezes)`:''),p(x.why,'soft'))):p('Nenhum dos tipos que sei reconhecer apareceu nas suas falas gravadas até agora.'),h('h2',{textContent:'Mensagens que chegaram'}),facts,h('h2',{textContent:'Frases por domínio'}),
    items.length?[...Object.entries(names).reverse().map(([l,t])=>bar(t,count(l))),bar('Ainda sem prova',none)]:p('Faça a primeira sessão para começar o mapa.'),
    p('Cada degrau pede duas provas em dias diferentes. “Usa sem aviso” pede 7 dias entre elas.','soft'),
    h('h2',{textContent:'Hábito, 28 dias'}),p(`${(n=>n+(n===1?' dia, ':' dias, '))(new Set(ses.map(x=>x.day)).size)}${Math.round(ses.reduce((a,x)=>a+x.spoken,0)/60)} minutos falando. Hábito não é prova de aprendizagem.`),
    h('h2',{textContent:'Reconhecimento de voz'}),p('Agora: '+ENGINES[engine()]+'.'),h('details',{},h('summary',{textContent:'Trocar'}),...engineChoice(progress)),
    ...aiPanel(),
    h('h2',{textContent:'Seus dados'}),p('Situação: '+store.mode+'.','soft'),h('details',{},h('summary',{textContent:'Ver e copiar tudo'}),ta,row(btn('Copiar',async()=>{try{await navigator.clipboard.writeText(ta.value);cp.textContent='Copiado.'}catch{ta.select();cp.textContent='Selecionei o texto. Copie pelo menu do aparelho.'}})),cp),
    ...dayPanel(),
    h('details',{},h('summary',{textContent:'Trazer dados de outra versão'}),p('Cole aqui o texto copiado de “Ver e copiar tudo”. Nada é apagado; o que já existe não se repete.'),inp,row(btn('Importar',()=>{try{const n=store.merge(inp.value);progress();alert(n?n+' registros importados.':'Nada novo para importar.')}catch{alert('Não reconheci esse texto. Copie de novo, inteiro.')}}))),
    !self.claude&&h('h2',{textContent:'Teste do Whisper'}),!self.claude&&p('Compara o reconhecedor que roda no aparelho com o do Chrome.'),!self.claude&&h('p',{},h('a',{href:'./whisper.html',textContent:'Abrir o teste',style:'color:var(--hot)'})))}
if(!self.claude&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

store=await openStore(()=>{const e=document.getElementById('sync');if(e)e.textContent='Progresso: '+store.mode+'.';else if(view==='progresso'&&!busy&&store)progress()});
nav();home();
