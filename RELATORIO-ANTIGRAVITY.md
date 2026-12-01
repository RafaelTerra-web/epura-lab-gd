# ExatasLab — passagem para o Antigravity

Entrega de 1º de dezembro de 2026 na branch `feat/exataslab-evolution`, a partir de `ede39ef`.

## Mudanças entregues

- **Progresso e sessões.** Um perfil vazio não compete com o banco como se fosse o estado mais recente. Alterações reais recebem um timestamp consistente no estado e no armazenamento local. A aplicação só envia progresso após uma leitura bem-sucedida da mesma conta. Em falhas de leitura, mantém a cópia local e tenta novamente. O servidor usa uma revisão para rejeitar gravações concorrentes sobre o mesmo estado. O cliente relê e mescla após conflito. Ao sair, tenta sincronizar e preserva uma cópia local da conta se a gravação não for confirmada.
- **Checkpoints.** Erro ou timeout não bloqueia o XP de uma tentativa correta posterior. Entradas antigas com `xpAwarded: true` e `correct: false` são tratadas como pendentes de recompensa. Os atalhos respeitam o checkpoint aberto e a pausa deixa de registrar retomadas indevidas no coordenador de áudio.
- **Players.** O motor compartilhado vincula a duração ao episódio certo, aplica saltos após a montagem do áudio do novo episódio e invalida promessas de reprodução antigas. O botão central exige que um clique de ponteiro comece no próprio botão. Isso protege o primeiro toque com os controles ocultos. A timeline libera seu estado ao perder a captura, o menu de velocidade fecha por clique externo ou Escape, e a pergunta ao professor sai de tela cheia antes de abrir o chat. A chamada WebKit sem confirmação tem fallback CSS.
- **Professor.** O endpoint autentica antes de recorrer à resposta local, rejeita JSON inválido e valida os campos de contexto. Usa o catálogo do servidor para capítulos e timestamps. O streaming preserva espaços e letras na junção dos fragmentos, consome a última linha do provedor e suprime delimitadores parciais. O chat cancela geração e voz na troca de disciplina ou conta, preserva o rascunho ao minimizar e guarda o histórico por conta. A ação de Cálculo aplica o preset indicado.
- **Voz.** A limpeza do áudio silencioso não apaga um segmento já carregado. A fila mantém ocupada a vaga de concorrência durante a retentativa, protege blobs em uso e distingue a pausa do bloqueio de autoplay. A voz de fallback de Física usa a posse de áudio do próprio player. Pedidos longos de TTS recebem fallback explícito e podem ser lidos por inteiro pelo navegador.
- **Conteúdo.** Restaurei acentos e símbolos nas cenas extraídas de Geometria Descritiva e Cálculo I e no player da lista de Épura.

## Validação

- TypeScript, ESLint e build de produção. A carga inicial da rota `/` ficou em **171 kB de First Load JS**, ante **170 kB** no build da integração do Antigravity e **516 kB** na baseline anterior, conforme o Next.js.
- A suíte `npm run test:evolution` testa a aplicação compilada com SQLite e usuários descartáveis. Cobre a rejeição de gravações concorrentes e de conta divergente, a autenticação do tutor, JSON inválido, contexto malformado, SSE com provedor simulado e limite de TTS. Nenhuma chamada saiu para o Gemini.
- **Chromium com perfil Pixel 7** e **WebKit com perfil iPhone 13** passaram no teste de toque em duas etapas, reabertura do chat com rascunho, resposta do tutor e recuperação de progresso após uma leitura HTTP 503. A abertura do chat também foi validada ao sair de fullscreen nativo no Chromium e de fullscreen CSS no WebKit.

Para repetir, execute `npm run build` seguido de `npm run test:evolution`. Para incluir os navegadores, instale Chromium e WebKit com o Playwright e passe o caminho absoluto do `index.mjs` do pacote como argumento a `npm run test:evolution -- <caminho>`. A suíte usa porta local e apaga o SQLite temporário ao terminar.

## O que vale revisar antes de promover para produção

1. **Safari e Android em aparelho físico.** Testar rotação e restauração do scroll, retomada da aula com a narração, interrupção por fone ou pelo sistema, autoplay do primeiro segmento, pausa e repetição. A emulação no Windows não reproduz as políticas de áudio e orientação do aparelho.
2. **Gemini e Neon em homologação.** Validar o streaming e a fala reais com credencial renovada e checar a atualização condicional no Postgres. A regressão de concorrência foi executada em SQLite. Medir tempo até primeiro texto, primeiro áudio e consumo de API em uma conta de teste.
3. **Conflitos entre dispositivos.** O servidor rejeita gravar sobre uma revisão desatualizada. A mesclagem preserva progresso acumulado e escolhe preferências pelo timestamp do conjunto. Vale exercitar alterações simultâneas em preferências distintas e o reset em uma conta com duas sessões ativas.
4. **Auditoria complementar.** Revisar a confirmação de identidade no primeiro acesso, os limites por IP e entre instâncias, a performance do Scene3D ao arrastar o rebatimento e a matriz de contraste no tema escuro. Testar os cinco players de ponta a ponta, inclusive checkpoints e XP, com os áudios reais. O fluxo da lista de Cálculo e as aulas de Física merecem atenção por usarem fontes e fallbacks diferentes.
5. **Dependências.** O log anterior indicava duas vulnerabilidades no npm, uma de severidade alta. Confirmar a incidência da versão efetiva e tratar em uma atualização separada, com build e regressão.

A chave enviada no chat do Antigravity deve ser revogada se ainda estiver ativa. A suíte usa apenas valores locais descartáveis.
