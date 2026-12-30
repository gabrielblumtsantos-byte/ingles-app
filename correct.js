// Correção por regras: erros comuns de brasileiros, cada um com a causa provável.
// Só aponta o que reconhece com segurança. Silêncio não quer dizer que a frase está certa.
const V='go|do|make|buy|speak|see|send|finish|explain|get|be|have|take|learn|understand|talk|know|leave';
const R=(id,rx,fix,why)=>({id,re:new RegExp(rx,'i'),fix,why});
export const RULES=[
R('idade',"\\bi have (\\d+|twenty|thirty|forty)([- ]\\w+)? years?(?: old\\b|(?=[ .]*$))",(m,n,x)=>`I'm ${n}${x||''} years old`,'Em português a gente “tem” anos. Em inglês a pessoa “é” a idade: I am 30.'),
R('how-long',"\\bhow (?:(?:do|does|is) long(?: (?:is it|does it take|it takes?|takes?|it))?|much time (?:it takes?|is it|takes?))\\b",()=>'how long does it take','How long anda junto. A pergunta “quanto tempo leva” é um bloco pronto: how long does it take?'),
R('can-sem-verbo',"\\bi (can|can'?t) (?:my )+(\\w+)",(m,c,n)=>`I ${c} change my ${n}`,'Depois de can falta o verbo da ação, como change (mudar). Para pedir com educação: I’d like to change my room.'),
R('people-is',"\\bpeople (is|was|has|needs|wants|goes)\\b",(m,v)=>'people '+{is:'are',was:'were',has:'have',needs:'need',wants:'want',goes:'go'}[v.toLowerCase()],'“A pessoa/a gente” é singular em português, mas people é plural: pessoas.'),
R('dont-3a',"\\b(he|she|it) don'?t\\b",(m,p)=>p+" doesn't",'Com he, she e it, o auxiliar muda: doesn’t. O português não usa auxiliar, por isso escapa.'),
R('s-3a',"(?<!\\b(?:did|does|do|can|could|will|would|should|must|may|might|let|make|if|that|have|has|when|and) )\\b(he|she) (go|have|need|want|work|like|live|know|take|make|get|come|say|think)\\b",(m,p,v)=>p+' '+({go:'goes',have:'has'}[v.toLowerCase()]||v+'s'),'No presente, he e she pedem -s no verbo. É a única pessoa que muda, então é fácil esquecer.'),
R('didnt-passado',"\\b(didn'?t|did not) (went|had|was|were|got|came|saw|said|took|made|bought|told|knew|thought|arrived|worked|wanted|needed|called|received)\\b",(m,a,v)=>a+' '+BASE[v.toLowerCase()],'O did já carrega o passado. O verbo volta à forma básica: didn’t go.'),
R('doesnt-s',"\\b(doesn'?t|does not) (has|needs|wants|works|goes|likes|knows|takes|makes)\\b",(m,a,v)=>a+' '+({has:'have',goes:'go'}[v.toLowerCase()]||v.slice(0,-1)),'O doesn’t já leva o -s. O verbo fica na forma básica.'),
R('dont-passado',"\\b(don'?t|do not|doesn'?t|does not|didn'?t|did not) (haved|goed|maked|taked|buyed|speaked|sended|finded|gived|comed|thinked|knowed|sayed|eated|had|went|came|saw|said|took|made|bought|told|knew|thought|arrived|worked|wanted|needed)\\b",(m,a,v)=>a.replace(/nt$/,"n't")+' '+(INV[v.toLowerCase()]||BASE[v.toLowerCase()]),'Depois de don’t, doesn’t e didn’t o verbo fica sempre na forma básica: don’t have, didn’t have.'),
R('passado-inventado',"\\b(haved|goed|maked|taked|buyed|speaked|sended|finded|gived|comed|thinked|knowed|sayed|eated)\\b",(m,v)=>IRR[INV[v.toLowerCase()]],'Este verbo é irregular: o passado não leva -ed, é uma palavra própria.'),
R('did-pergunta',"\\bdid (you|he|she|we|they) (went|had|got|came|saw|said|took|made|bought|told|arrived|received)\\b",(m,p,v)=>`did ${p} ${BASE[v.toLowerCase()]}`,'Na pergunta, o did já indica o passado. O verbo fica na forma básica.'),
R('depend-of',"\\b(depends?|depended|depending) of\\b",(m,v)=>v+' on','“Depender de” vira depend on. A preposição não se traduz.'),
R('explain-me',"\\bexplain(ed)? me\\b(?: (this|that|it)\\b)?",(m,e,o)=>`explain${e||''} ${o?o+' ':''}to me`,'“Me explicar” vira explain to me. Explain pede o to antes da pessoa.'),
R('said-me',"\\b(said|say|says) (me|him|her|us|them)\\b",(m,v,p)=>`${/said/i.test(v)?'told':'tell'} ${p}`,'“Dizer” tem dois verbos: say algo, tell alguém.'),
R('discuss-about',"\\bdiscuss(ed|ing)? about\\b",(m,e)=>'discuss'+(e||''),'Discuss já significa “discutir sobre”. O about sobra.'),
R('arrive-to',"\\barriv(e|ed|es|ing) (?:to|in) (the (?:airport|hotel|office|station|meeting|restaurant|store)|work|home)\\b",(m,e,l)=>`arriv${e} ${/home/i.test(l)?'':'at '}${l}`,'“Chegar em/ao” vira arrive at para lugares. Com home, sem preposição.'),
R('go-to-home',"\\b(go|goes|going|went|gone|come|came) (?:to|for) (?:my )?(?:home|house)\\b(?! office)(?! page)",(m,v)=>v+' home','“Ir para casa” é só go home, sem to.'),
R('listen',"\\blisten(ed|ing|s)? (music|the|a|this|that|him|her|me|you|songs|podcasts)\\b",(m,e,o)=>`listen${e||''} to ${o}`,'“Ouvir música” não tem preposição em português, mas listen pede to.'),
R('look-for',"\\b(i look|looking) (a|an|the|my|your|his|her) (?!lot|bit|little|mess|way|same|part)",(m,v,o)=>(/^i/i.test(v)?"I'm looking":'looking')+' for '+o,'“Procurar uma farmácia” não tem preposição. Em inglês, look sozinho é olhar; procurar é look for.'),
R('wait',"\\bwait(ed|ing|s)? (you|him|her|me|them|us|my|his|the|this)\\b(?! (?:turn|hours|whole|entire))",(m,e,o)=>`wait${e||''} for ${o}`,'“Esperar alguém” não tem preposição em português, mas wait pede for.'),
R('want-to',`\\b(i|we|they|you) (need|want) (${V})\\b`,(m,p,a,v)=>`${p} ${a} to ${v}`,'“Quero fazer” liga direto. Em inglês entra um to entre os verbos: want to do.'),
R('want-that',"\\b(want|wants|wanted) that (you|he|she|they|we)\\b",(m,v,p)=>`${v} ${({he:'him',she:'her',they:'them',we:'us'})[p.toLowerCase()]||p} to`,'“Quero que você faça” vira I want you to do. Não se usa that.'),
R('modal-to',`\\b(can|must|should|could|will|would) to (${V})\\b`,(m,a,v)=>a+' '+v,'Depois de can, must, should e will o verbo vem direto, sem to.'),
R('for-verbo',"\\b(?:for|for to) (buy|make|do|go|see|learn|finish|explain|send|get|speak|solve|help you|understand)\\b",(m,v)=>'to '+v,'“Para comprar” (objetivo) vira to buy. For vem antes de coisa ou pessoa.'),
R('mistake',"\\b(do|did|doing) (a|some|many|the same) (mistakes?|errors?)\\b",(m,v,a,n)=>`${{do:'make',did:'made',doing:'making'}[v.toLowerCase()]} ${a} ${n}`,'“Fazer um erro” usa make: make a mistake.'),
R('question',"\\b(make|made|making) (a|some|one|the) questions?\\b",(m,v,a)=>`${{make:'ask',made:'asked',making:'asking'}[v.toLowerCase()]} ${a} ${/questions/i.test(m)?'questions':'question'}`,'“Fazer uma pergunta” é ask a question.'),
R('lose-flight',"\\b(lose|lost|losing) (the|my|our|his|her) (flight|train|bus|plane|class)\\b",(m,v,a,n)=>`${{lose:'miss',lost:'missed',losing:'missing'}[v.toLowerCase()]} ${a} ${n}`,'“Perder” tem dois verbos: lose um objeto, miss um voo ou horário.'),
R('pass-time',"\\b(pass|passed) (the|my|our) (weekend|holidays?|vacation|day|christmas)\\b",(m,v,a,n)=>`${/ed$/i.test(v)?'spent':'spend'} ${a} ${n}`,'“Passar o fim de semana” usa spend: tempo se gasta.'),
R('more-er',"\\bmore (better|worse|cheaper|bigger|easier|faster|smaller|older|younger|earlier|later)\\b",(m,a)=>a,'“Mais” já está dentro da palavra: better, cheaper. O more sobra.'),
R('more-curto',"\\bmore (big|small|cheap|easy|fast|old|young) than\\b",(m,a)=>({big:'bigger',easy:'easier'}[a.toLowerCase()]||a+'er')+' than','Palavra curta ganha -er em vez de more: cheaper than.'),
R('incontavel',"\\b(informations|advices|equipments|feedbacks|furnitures|homeworks)\\b",(m,a)=>a.slice(0,-1),'Em português tem plural; em inglês esta palavra não leva -s.'),
R('since-tempo',"\\bsince (\\d+|one|two|three|four|five|six|seven|ten|many|some) (years?|months?|weeks?|days?|hours?)\\b(?! ago)",(m,n,u)=>`for ${n} ${u}`,'“Há 5 anos” (duração) é for. Since marca o ponto de início: since 2019.'),
R('work-since',"\\bi (work|live) ((?:\\w+ ){0,3})since\\b",(m,v,x)=>`I've ${v}${v.toLowerCase()==='live'?'d':'ed'} ${x}since`,'“Trabalho aqui desde” é presente em português. Em inglês, o que começou e continua usa have worked.'),
R('agree',"\\b(i'm|i am|we are|we're) agree\\b",(m,p)=>/^w/i.test(p)?'we agree':'I agree','“Estou de acordo” engana. Agree já é o verbo concordar: I agree.'),
R('am-verbo',"\\b(i'm|i am) (work|live|go|need|want|have|think)\\b",(m,p,v)=>'I '+v,'O am sobra: ou “I work” ou “I’m working”.'),
R('very-like',"\\bi very (like|love|want|need)\\b",(m,v)=>'I really '+v,'“Gosto muito” vira I really like. Very não acompanha verbo.'),
R('ontem',"\\byesterday,? (i|we|he|she|they) (go|have|work|need|talk|speak|buy|see|make|do|get|take|come|arrive|call|send|receive)\\b",(m,p,v)=>`yesterday ${p} ${PAST[v.toLowerCase()]}`,'Mesmo com yesterday na frase, o verbo precisa ir para o passado.'),
R('in-dia',"\\b(?:in|at) (?:the )?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\\b(?!')",(m,d)=>'on '+d[0].toUpperCase()+d.slice(1),'“Na segunda” é on Monday. Dia da semana pede on.'),
R('all-days',"\\ball the days\\b(?! of)",()=>'every day','“Todos os dias” é every day.'),
R('born',"\\bi (born|borned)\\b",()=>'I was born','“Nasci” é I was born, com o was.'),
R('assist',"\\bassist(ed|ing)? (a|the) (movie|game|film|show|series|match)\\b",(m,e,a,n)=>`watch${e||''} ${a} ${n}`,'Assist significa ajudar. Assistir a um filme é watch.'),
R('married',"\\bmarried with (?!children|kids|\\w+ (?:children|kids))",()=>'married to ','“Casado com” é married to.'),
R('prep',"\\b(interested on|responsible by|responsible of|different of)\\b",m=>({'interested on':'interested in','responsible by':'responsible for','responsible of':'responsible for','different of':'different from'})[m.toLowerCase()],'A preposição não se traduz palavra por palavra. Estas vêm grudadas: interested in, responsible for, different from.'),
R('there-is',"\\bthere is (many|two|three|four|five|six|seven|eight|nine|ten|[2-9]|some problems|a lot of (?:people|things|problems))\\b",(m,x)=>'there are '+x,'“Tem” serve para um ou muitos. Em inglês, muitos pede there are.'),
R('much',"\\bmuch (people|things|problems|contracts|days|years|companies|documents|times)\\b",(m,n)=>'many '+n,'O que dá para contar pede many: many people.'),
R('no-verbo',"\\bi (no|not) (have|know|want|like|need|understand|remember)\\b",(m,n,v)=>"I don't "+v,'“Não tenho” precisa de auxiliar em inglês: I don’t have.')
];
const BASE={went:'go',had:'have',was:'be',were:'be',got:'get',came:'come',saw:'see',said:'say',took:'take',made:'make',bought:'buy',told:'tell',knew:'know',thought:'think',arrived:'arrive',worked:'work',wanted:'want',needed:'need',called:'call',received:'receive'};
const INV={haved:'have',goed:'go',maked:'make',taked:'take',buyed:'buy',speaked:'speak',sended:'send',finded:'find',gived:'give',comed:'come',thinked:'think',knowed:'know',sayed:'say',eated:'eat'};
const IRR={have:'had',go:'went',make:'made',take:'took',buy:'bought',speak:'spoke',send:'sent',find:'found',give:'gave',come:'came',think:'thought',know:'knew',say:'said',eat:'ate'};
const PAST={...Object.fromEntries(Object.entries(BASE).filter(([k])=>!['was','were'].includes(k)).map(([p,b])=>[b,p])),talk:'talked',speak:'spoke',do:'did',send:'sent'};
export function correct(text){const t=text.replace(/[’`]/g,"'"),out=[];
  for(const r of RULES){const m=r.re.exec(t);if(m)out.push({id:r.id,said:m[0].trim(),better:r.fix(...m).trim(),why:r.why,at:m.index})}
  // Um trecho, um apontamento: se duas regras pegam o mesmo lugar, fica a mais longa.
  out.sort((a,b)=>b.said.length-a.said.length);const keep=[];for(const x of out)if(!keep.some(k=>x.at<k.at+k.said.length&&k.at<x.at+x.said.length))keep.push(x);
  return keep.sort((a,b)=>a.at-b.at)}
// Palavras do modelo que não apareceram no que foi dito, para mostrar a diferença.
export function missing(said,model){const w=s=>s.toLowerCase().replace(/[’`]/g,"'").match(/[a-z0-9']+/g)||[],have=w(said);
  return model.split(' ').map(x=>{const k=w(x)[0],i=have.indexOf(k);if(i>=0)have.splice(i,1);return[x,!k||i>=0]})}
// Quem digita no celular pula o apóstrofo. Só entram formas que não existem como outra palavra.
const APO={dont:"don't",doesnt:"doesn't",didnt:"didn't",cant:"can't",isnt:"isn't",arent:"aren't",wasnt:"wasn't",werent:"weren't",wouldnt:"wouldn't",couldnt:"couldn't",shouldnt:"shouldn't",havent:"haven't",hasnt:"hasn't",im:"I'm",ive:"I've",youre:"you're",theyre:"they're",weve:"we've",thats:"that's",whats:"what's"};
export const apostrophes=t=>t.replace(/[’`]/g,"'").replace(/\bid (like|rather|wait)\b/gi,"I'd $1").replace(/\b[a-z]+\b/gi,(w,i,a)=>a[i-1]==="'"||a[i+w.length]==="'"?w:APO[w.toLowerCase()]||w);
// Forma única para comparar frases: sem pontuação e sem contração.
export const expand=t=>t.toLowerCase().replace(/[’`]/g,"'").replace(/can't|cannot/g,'can not').replace(/won't/g,'will not').replace(/n't\b/g,' not').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'ve\b/g,' have').replace(/'ll\b/g,' will').replace(/'d\b/g,' would').replace(/\b(it|he|she|that|there|what)'s\b/g,'$1 is').replace(/[^a-z0-9 ]+/g,' ').replace(/\bgonna\b/g,'going to').replace(/\s+/g,' ').trim();
// Confere uma resposta: usou a expressão treinada? A frase inteira é aceita? Há erro conhecido?
export function judge(text,b,whole=true){const x=expand(text),hit=b.re.test(text.replace(/[’`]/g,"'")),errors=correct(text),same=x===expand(b.target);
  return{hit,errors,same,right:!errors.length&&(same||whole&&b.also.test(x))}}
// Quase certo: monta o modelo com lacunas no que faltou. stem marca palavra certa na forma errada.
const stem=(a,b)=>{const n=Math.min(a.length,b.length);return n>=3&&a.slice(0,Math.max(3,n-1))===b.slice(0,Math.max(3,n-1))};
export function near(text,target){const have=expand(text).split(' '),left=[...have],slots=target.split(' ').map(show=>({show,need:expand(show).split(' ').filter(Boolean)}));
  const take=w=>{const i=left.indexOf(w);if(i<0)return false;left.splice(i,1);return true};let got=0,all=0;
  for(const s of slots){s.ok=s.need.map(take)}
  for(const s of slots){s.form=null;s.need.forEach((w,i)=>{all++;if(s.ok[i]){got++;return}const k=left.findIndex(x=>stem(x,w));if(k>=0){s.form=left.splice(k,1)[0];got+=.5}})}
  const parts=slots.map(s=>s.ok.every(Boolean)?{t:s.show}:s.form?{t:'('+s.form+')',form:s.form}:{t:s.ok.some(Boolean)?expand(s.show).split(' ').map((w,i)=>s.ok[i]?(w==='i'?'I':w):'___').join(' '):'___'});
  return{close:got/all>=.5&&parts.some(x=>x.form||x.t.includes('___')),parts}}
