// Itens iniciais: metade trabalho, metade cotidiano. re = formas aceitas do alvo; s = três situações.
const I=(id,area,target,mean,rx,s)=>({id,area,target,mean,re:new RegExp(rx,'i'),s,tip:TIP[id]});
// Por que um brasileiro costuma tropeçar em cada uma.
const TIP={
'waiting-for':'“Esperar o contrato” não tem preposição. Em inglês, wait sempre pede for antes do que se espera.',
'how-long':'Tempo de duração é how long, não how much time. E a pergunta precisa do does: how long does it take.',
'walk-me':'Walk me through é “me conduzir pelo assunto”. Soa mais natural que explain me, que em inglês está errado.',
'dont-have':'O “isso” não pode sumir: I don’t have it. Em português a gente diz só “não tenho aqui”.',
'get-back':'“Te retorno” não é return you. É get back to you.',
'would-like':'I want soa seco em pedido. I’d like to é o “eu gostaria de”, e o to antes do verbo é obrigatório.',
'because-of':'Because of vem antes de coisa: because of the rain. Because sozinho vem antes de frase: because it rained.',
'used-to':'“Eu morava” não tem tradução de uma palavra só. Hábito ou situação que acabou: used to + verbo.',
'make-sure':'“Garantir” não é guarantee no dia a dia. Quase sempre é make sure.',
'looking-for':'Look sozinho é olhar. Procurar é look for, com o for grudado.',
'have-worked':'“Trabalho aqui desde” é presente em português. O que começou no passado e continua pede have worked.',
'what-happens':'Depois do if o verbo fica no presente: if I miss. Não use “if I will miss”.',
'went':'“Fui” e “era” confundem. Fui para algum lugar é went to; go é o presente.',
'didnt-have':'O did já marca o passado. Por isso é didn’t have, nunca didn’t had.',
'work-with':'Sem am: I work with. “I am work” mistura duas formas.',
'takes-care':'Com he, she ou nome de uma pessoa, o verbo ganha -s: she takes care of.',
'missed':'Perder objeto é lose. Perder voo, trem ou horário é miss.',
'going-to':'Plano já decidido usa going to + verbo. Não esqueça o am, is ou are antes.',
'have-to':'“Tenho que” é have to. O to fica entre os dois verbos.',
'if-i-were':'Conselho imaginando estar no lugar do outro: if I were you, I’d… O were vale até para I.',
'supposed':'“Era para ter chegado” não se traduz ao pé da letra. É was supposed to + verbo.',
'should-have':'“Devíamos ter visto” é should have + particípio. Na fala soa “shudav”.',
'see-point':'“Entendo seu ponto” com o but na sequência é a forma educada de discordar.',
'would-rather':'“Prefiro” fazer algo: I’d rather + verbo, sem to.'};
export const BANK=[
I('waiting-for','trabalho',"We're still waiting for the contract.",'Ainda estamos esperando o contrato.',"\\b(still )?waiting for\\b",['O fornecedor não mandou os documentos. Avise seu chefe.','Seu pedido no restaurante não chegou. Fale com o garçom.','O banco não respondeu. Explique por que o projeto parou.']),
I('how-long','cotidiano','How long does it take?','Quanto tempo leva?',"\\bhow long (does|do|did|will|would)\\b.*\\btake\\b",['Pergunte o tempo do aeroporto ao hotel.','Pergunte quanto demora a aprovação de um pagamento.','Pergunte o tempo do conserto do seu celular.']),
I('walk-me','trabalho','Could you walk me through it?','Você pode me explicar passo a passo?',"\\b(could|can|would) you walk me through\\b",['Um colega mostra uma planilha difícil. Peça que explique.','O técnico instalou o roteador. Peça que explique como usar.','O auditor cita um procedimento novo. Peça que explique.']),
I('dont-have','cotidiano',"I don't have it with me.",'Não estou com isso aqui.',"\\bi (don't|do not) have (it|them|my|the)\\b",['Pedem seu passaporte, que ficou no hotel.','Pedem um relatório que está em outro computador.','Pedem o recibo na loja e você esqueceu.']),
I('get-back','trabalho',"Let me check and get back to you.",'Vou verificar e te retorno.',"\\bget back to you\\b",['Pedem um número que você não sabe de cabeça.','Um amigo pergunta se você pode viajar no sábado.','O diretor pergunta o prazo final do projeto.']),
I('would-like','cotidiano',"I'd like to change my reservation.",'Eu gostaria de mudar minha reserva.',"\\b(i'd|i would) like to\\b",['Você quer mudar o dia do hotel.','Você quer devolver um casaco na loja.','Você quer marcar uma conversa com o gerente.']),
I('because-of','trabalho','Costs went up because of the new system.','Os custos subiram por causa do novo sistema.',"\\bbecause of\\b",['Explique por que a despesa do mês subiu.','Explique por que você chegou atrasado: trânsito.','Explique por que o voo atrasou: chuva.']),
I('used-to','cotidiano','I used to live near here.','Eu morava perto daqui.',"\\b(i|we|he|she|they|it) used to\\b",['Conte onde você morava antes.','Conte um hábito que você não tem mais.','Conte como sua equipe trabalhava antes do sistema novo.']),
I('make-sure','trabalho','I want to make sure the numbers are right.','Quero garantir que os números estão certos.',"\\bmake sure\\b",['Diga por que quer revisar o relatório de novo.','Antes de viajar, você confere se fechou a janela. Explique.','Peça a um colega que confirme o envio do arquivo.']),
I('looking-for','cotidiano',"I'm looking for a pharmacy.",'Estou procurando uma farmácia.',"\\blooking for\\b",['Você precisa de remédio e não conhece o bairro.','Você entra em uma loja atrás de um presente.','Sua área quer contratar um analista. Conte isso.']),
I('have-worked','trabalho',"I've worked here since 2019.",'Trabalho aqui desde 2019.',"\\b(i've|i have) (worked|been working)\\b",['Diga há quanto tempo você está na área.','Em uma entrevista, conte sua experiência com auditoria.','Conte há quanto tempo cuida desse projeto.']),
I('what-happens','cotidiano','What happens if I miss the train?','O que acontece se eu perder o trem?',"\\bwhat happens if\\b",['Pergunte sobre perder o último trem.','Pergunte sobre perder o prazo da entrega.','Pergunte sobre cancelar a reserva hoje.']),
I('went','cotidiano',"I went to my parents' house.",'Fui à casa dos meus pais.',"\\bwent to\\b",['Conte aonde você foi no domingo.','Conte aonde você foi depois do trabalho ontem.','Conte sobre uma viagem do ano passado.']),
I('didnt-have','trabalho',"I didn't have time to finish.",'Não tive tempo de terminar.',"\\b(didn't|did not) have\\b",['O relatório não está pronto. Explique.','Você não jantou ontem. Explique.','Você não respondeu a mensagem de um amigo. Explique.']),
I('work-with','trabalho','I work with financial reports.','Eu trabalho com relatórios financeiros.',"\\b(i|we) work with\\b",['Em um jantar, perguntam o que você faz.','Apresente-se em uma reunião com gente de fora.','Diga com quais ferramentas você trabalha.']),
I('takes-care','trabalho','She takes care of the payments.','Ela cuida dos pagamentos.',"\\btakes care of\\b",['Perguntam quem paga os fornecedores.','Diga quem cuida do cachorro quando você viaja.','Diga quem cuida dos contratos na sua área.']),
I('missed','cotidiano','I missed my flight.','Perdi meu voo.',"\\bmissed (my|the|our|his|her)\\b",['Você chegou tarde ao aeroporto. Ligue para o hotel.','Você se atrasou para a reunião por causa do ônibus.','Explique por que não falou com o diretor: perdeu a ligação.']),
I('going-to','trabalho',"We're going to start on Monday.",'Vamos começar na segunda.',"\\b(i'm|i am|we're|we are|he's|he is|she's|she is|they're|they are|it's|it is) (not )?(going to|gonna) (?!the\\b|a\\b|my\\b|work\\b)",['Conte o plano do projeto novo.','Conte o que vai fazer no fim de semana.','Avise quando a equipe vai testar o sistema.']),
I('have-to','cotidiano','I have to finish this today.','Tenho que terminar isso hoje.',"\\b(have|has|had) to\\b",['Um amigo chama para sair, mas você tem uma obrigação.','Explique por que vai sair mais cedo.','Diga o que a equipe precisa entregar nesta semana.']),
I('if-i-were','cotidiano',"If I were you, I'd wait.",'Se eu fosse você, esperaria.',"\\bif i (were|was) you\\b",['Um amigo quer comprar um celular caro hoje.','Um colega quer mandar um e-mail com raiva.','Alguém quer trocar de emprego sem ter outro.']),
I('supposed','trabalho','It was supposed to arrive yesterday.','Era para ter chegado ontem.',"\\bsupposed to\\b",['A encomenda está atrasada. Reclame.','O arquivo não chegou. Avise o colega.','Você e um amigo tinham marcado às 8 e ele não veio.']),
I('should-have','trabalho','We should have checked it earlier.','Devíamos ter verificado antes.',"\\bshould( have|'ve| of) \\w+",['Descobriram um erro no fim do prazo. Comente.','Choveu e ninguém levou guarda-chuva.','O hotel lotou porque vocês demoraram a reservar.']),
I('see-point','trabalho',"I see your point, but I don't agree.",'Entendo seu ponto, mas não concordo.',"\\bsee your point\\b",['Um colega quer pular uma etapa da revisão.','Um amigo quer viajar de carro à noite.','O fornecedor pede um prazo maior.']),
I('would-rather','cotidiano',"I'd rather talk about it tomorrow.",'Prefiro falar sobre isso amanhã.',"\\b(i'd|i would|we'd|we would) rather\\b",['Querem discutir um assunto difícil às 19h.','Convidam para um bar; você prefere ficar em casa.','Oferecem reunião por vídeo; você prefere presencial.'])];
export const THEMES=['Conte como foi a sua semana.','Explique a alguém de fora o que a sua área faz.','Descreva um problema recente em casa e como resolveu.','Conte uma viagem que não saiu como planejado.','Explique por que um projeto atrasou e o que vai fazer.','Compare o seu trabalho de hoje com o de cinco anos atrás.'];

// Uma resposta possível para cada tema, na mesma ordem.
export const THEME_MODELS=["My week was busy. I worked a lot, and on Wednesday I had dinner with a friend. Today I'm tired, but happy.","My team checks the company's numbers. We compare the reports with the documents. If something is wrong, we find out why.","Last week the kitchen sink broke. There was water on the floor. I called a plumber, and he fixed it in an hour.","We wanted to go to the beach, but it rained every day. We stayed in the hotel and played cards. In the end, it was fun.","The project is late because we didn't get the files on time. I'm going to call the supplier tomorrow and make a new plan.","Five years ago, I did the same thing every day. Now I solve problems and talk to more people. It's harder, but I like it."];
