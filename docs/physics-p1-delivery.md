# Física do Zero à Prova

Em **Física Teórica I → Trilha P1**, o ExatasLab abre o grafo com 19 etapas, da leitura de símbolos às aplicações. As conexões representam pré-requisitos. As etapas avançadas podem ser consultadas a qualquer momento. No desktop, a trilha tem rolagem, arraste, zoom e enquadramento. No celular, a lista vertical mostra os pré-requisitos pendentes. O endereço aceita, por exemplo, `?disciplina=fis1&aba=roadmap&etapa=loop`.

## Preparação para a P1

- O [catálogo](../src/lib/physics-p1-sources.ts) indexa 16 versões, 64 ocorrências e 320 subitens da P1 de 23/05/2025. A central Top Ten vincula o exercício da lousa, as Aulas 5 e 6 do professor e as 16 ocorrências de cinemática. O registro com ângulos, minutagens, conteúdos e correspondências das 20 transcrições está na [análise das fontes](physics-playlist-analysis.md).
- O [banco parametrizado](../src/lib/physics-p1-practice.ts) fornece exemplares de oito famílias nos modos aprender, guiado, independente e variações. O simulado completo combina quatro questões com cinco subitens cada. Há também um simulado por família. Ambos oferecem cronômetro opcional. Diagramas, projeções, sistemas de corpos, energia e condições de contato têm resoluções explicadas no próprio fluxo.
- A [correção](../src/lib/physics-p1-grading.ts) aceita decimais, frações, raízes numéricas e polinômios equivalentes em t. Componentes vetoriais entram em campos separados. Há pontos parciais por subitem, diagnóstico de sinal, unidade e expressão, e um campo de rascunho para autocorreção do raciocínio.
- O [progresso](../src/lib/physics-roadmap.ts) sincroniza tentativas com a conta existente, conserva a evidência independente por variante e recomenda fundamentos associados aos erros. O sistema sinaliza revisão após sete dias. Vídeos vistos entram como atividade iniciada.
- O glossário abre sobre a atividade e navega para os capítulos. O tutor recebe o histórico recente existente e o contexto da etapa, dos pré-requisitos e do exercício. Durante o simulado, oferece ajuda de navegação. Os laboratórios da trilha se conectam ao Lab 2D e ao derivador existentes. A corrente permite variar ordem, massas e força. O loop permite variar altura e raio, com desprendimento quando a força normal chega a zero.

## Pack audiovisual

| Aula | Duração | Segmentos |
|---|---:|---:|
| Decifrando a Física | 5:52,38 | 8 |
| Como interpretar um enunciado | 0:54,96 | 1 |
| Vetores e decomposição | 0:43,87 | 1 |
| Derivadas aplicadas à Física | 0:52,28 | 1 |
| Como escolher o princípio físico | 0:56,35 | 1 |
| Cinemática vetorial | 1:16,40 | 1 |
| Pêndulo | 1:05,66 | 1 |
| Semiesfera externa | 1:25,57 | 1 |
| Loop circular | 1:18,10 | 1 |
| Vasilha semiesférica | 1:10,88 | 1 |
| Pintor e plataforma | 1:04,51 | 1 |
| Corrente de três elos | 1:07,16 | 1 |
| Plano inclinado | 1:17,82 | 1 |
| **Total** | **19:05,94** | **20** |

Os MP3 foram gerados com **Gemini 3.8 Flash TTS** e voz **Charon**. São cerca de 19:03 de áudio de segmentos, mais 2,94 s de pausas entre capítulos. O custo estimado da saída TTS, pela tarifa paga anunciada para dezembro de 2026, é de cerca de **US$ 0,26**. A cobrança efetiva depende da conta e da franquia. [Tabela oficial de preços](https://ai.google.dev/gemini-api/docs/pricing)

O Motion gerou a vinheta de 8 s usada como fundo no pack. Gráficos, trajetórias, vetores e equações foram animados em SVG e ligados ao tempo do áudio. As legendas foram sincronizadas por transcrição com marcas de tempo e revisão de termos e valores. Gemini 3.5 Transcribe gerou as duas primeiras faixas. Após HTTP 429, faster-whisper gerou as demais localmente. O mesmo player oferece capítulos, velocidade, legendas e tela cheia.

A análise dos 20 vídeos usou aproximadamente US$ 0,15 em tokens de texto do Gemini 3.5 Flash-Lite, à tarifa padrão paga. As duas transcrições de aula do Gemini correspondem a cerca de US$ 0,04 pela estimativa oficial por minuto. A primeira geração do Motion foi patrocinada. [Tabela oficial de preços](https://ai.google.dev/gemini-api/docs/pricing)

## Execução e manutenção

```sh
npm install
npm run dev
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Para gerar somente a narração de um episódio, configure `GEMINI_API_KEY` no ambiente e rode `node scripts/generate-physics-episodes.mjs --p1 --only=fis-p1-decifrando`. O cache por segmento usa o texto falado, o modelo e a voz. `--force` recria o episódio selecionado. Confira as marcas no manifesto, as legendas e os pontos de destaque sempre que alterar o áudio. O gerador de legendas por Gemini aceita `node scripts/generate-physics-captions.mjs --only=fis-p1-decifrando`.

## Limites desta entrega

A análise das transcrições confirma um exemplo identificado como Top Ten na lousa e o localiza em duas aulas. A lista oficial completa de Top Ten e o conteúdo exclusivamente visual das gravações ainda exigem verificação. O desenvolvimento escrito, os diagramas feitos pelo aluno e equivalências entre referenciais diferentes usam revisão manual. As resoluções de famílias usam uma cena narrada cada, com destaques temporizados. A introdução possui oito capítulos navegáveis.

## Verificações

- Os 12 testes unitários passaram. Eles cobrem o grafo, as frequências das famílias, 128 sementes por família, fórmulas aceitas pelo corretor e sincronização das tentativas.
- Lint, TypeScript e build de produção passaram.
- Os testes de navegador verificaram autenticação, progresso autenticado, funções do tutor e navegação de vídeo em Chromium e WebKit. A trilha de Física foi exercitada em desktop e em tela móvel com zoom, arraste, glossário, capítulos, áudio, tela cheia, recarregamento, simulado e diagrama do loop.
- Os 13 MP3 foram decodificados e suas durações conferidas. As 13 faixas de legenda foram verificadas quanto à ordem e à duração das marcas de tempo.
