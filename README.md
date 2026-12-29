# inglês.

Aplicativo pessoal para treinar inglês falado, no Chrome do Android e do computador. Custo zero, sem servidor próprio.

- `engine.js`: regras de progresso em quatro degraus. `test/parity.json` traz casos do motor de referência.
- `facts.js`: fichas sorteadas e ouvinte cego, por regras.
- `store.js`: diário de tentativas, guardado no aparelho.
- `whisper.html`: teste do reconhecimento de voz local.

Este repositório é público: não contém progresso, gravações nem chaves. Nunca coloque esses dados aqui.

Testes: `node test/run.mjs`
