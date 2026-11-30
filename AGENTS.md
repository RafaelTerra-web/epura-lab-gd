# AGENTS.md — Diretrizes Visuais, Didáticas e de Arquitetura (ExatasLab · UERJ)

Este documento define as regras obrigatórias para qualquer agente ou colaborador que evolua o **ExatasLab (UERJ)** (`Geometria Descritiva`, `Cálculo I` e `Física Teórica I`).

---

## 1. Regra Obrigatória: Modelos de Imagem, Ilustrações e Sprites Animados

1. **Use modelos de geração de imagem sempre que possível** para ilustrar aulas em vídeo, capas de disciplinas, cartões de conceitos, cenários de laboratório e diagramas contextuais. Evite depender apenas de círculos ou retângulos geométricos genéricos quando uma ilustração editorial ou sprite animado elevar a clareza didática e a qualidade de *motion design*.
2. **Crie animações com sprites (frame-by-frame / sprite sheets)** sempre que houver personagens, veículos ou objetos em movimento nas aulas e simuladores:
   - **Consistência entre quadros**: gere primeiro o **Frame 1** (pose base) e use-o como imagem de referência (*image-to-image / edit*) para gerar os Frames 2, 3, 4... mantendo proporções, paleta, iluminação e enquadramento idênticos.
   - **Fundo Chroma-Key Limpo**: gere sprites individuais ou folhas em fundo **verde sólido uniforme `#00FF00`**, sem chão, sem sombra projetada e sem texto, e processe a transparência RGBA via `ffmpeg` (`colorkey` + `despill`) gerando PNGs transparentes em `public/sprites/<animacao>/frame-N.png`.
   - **Sincronia física no render**: atrele a cadência dos quadros à grandeza física real da cena (ex.: velocidade instantânea $v(t)$ controla a frequência de passadas do sprite de Usain Bolt na pista; ônibus desliza em função do deslocamento $\Delta x(t)$ no referencial da calçada).
3. **Zero texto embutido nas artes geradas**: nunca peça palavras, equações, eixos numéricos ou rótulos dentro da imagem gerada pelos modelos de imagem. Toda tipografia em português, setas vetoriais e fórmulas matemáticas devem ser renderizadas em **SVG ou HTML** por cima da arte para permanecerem 100% nítidas em qualquer resolução/tela cheia.

---

## 2. Identidade Visual & Padrões de Diretório

- **Estética do Estúdio (`uerj-atelier`)**: ilustração editorial técnica estilizada (mesmo nível de `public/illustrations/uerj-atelier.png` e `public/avatars/chibi/*.png`), iluminação quente de ateliê/estádio contrastando com tons profundos de *blueprint* noturno (`#060B17`–`#12213D`), sem ruído excessivo.
- **Estrutura de Assets**:
  - `public/illustrations/` — ilustrações gerais e B-roll histórico de GD (`.png`).
  - `public/illustrations/gd/` — artes de Geometria Descritiva (`.webp` `1280×720`).
  - `public/illustrations/calc/` — artes de Cálculo I (`.webp` `1280×720`).
  - `public/illustrations/physics/` — artes de Física Teórica I (`.webp` `1280×720`).
  - `public/sprites/<nome>/` — quadros PNG RGBA transparentes (`256×256` ou `384×192`), carregados com `opacity` alternada (sem flicker) em React/SVG.
  - `public/avatars/chibi/` — quadros de *lip-sync* (`closed`, `small`, `mid`, `open`, `blink`) usados em `LipSyncMascot.tsx`.
- **Composição no Palco de Vídeo 16:9 (`viewBox="0 0 960 540"`)**:
  - Use fundo *Ken Burns* (escala/pan lento controlado pelo tempo `t` da cena) com opacidade controlada (`0.20`–`0.36`) + vinheta escura para que cards, gráficos SVG e legendas tenham contraste AA/AAA.
  - Zona segura de conteúdo: `x: 28..932`, `y: 74..434` (HUD superior em `y: 18..64`, legenda em `y > 445`, mascote apresentador no canto inferior direito `x > 855, y > 430`).
- **Otimização Web**: converta ilustrações de fundo/cartões para **`.webp` (`1280×720`)** com `scripts/process-visual-assets.py` e remova arquivos `*-raw.png` temporários antes de commitar.

---

## 3. Arquitetura do ExatasLab (3 Disciplinas UERJ)

- **Geometria Descritiva (`gd`)**: Laboratório 3D ⇄ Épura 2D (`LabStudio`, `Scene3D`, `Epura2D`), 7 Aulas Motion (`LessonsView`, `MotionVideoPlayer`), **Lista de Épura — Blocos 1 a 3 / 12 Pontos (`GdEpuraListView`, `GdListVideoPlayer`)**, Praticar & Folha UERJ (`PracticeArena`) e Kit de Desenho (`DrawingKitView`).
- **Cálculo I (`calc1`)**: **Lista 1 Resolvida Stewart §§ 1.1–1.2 — Q01 a Q18 em 4 Blocos (`CalcListVideoPlayer`)**, Lab de Funções & Limites (`CalcLabStudio`), Aulas de Teoria & Apostila (`CalcLessonsView`), Arena de Prática (`CalcPracticeArena`) e Ementa/Notas (`CalcSyllabusView`).
- **Física Teórica I (`fis1`)**: **9 Aulas Motion** (Referencial, Usain Bolt 100m, $\Delta t \to 0$, Triângulo de Pascal & Regra da Potência, Derivação Mastigada, Aceleração $x\to v\to a$, Movimento 2D, Top 10 & Especial P1), **Listas P1 & P2 Resolvidas — 33 Questões (`PhysicsExamListsView`)**, **Lab Interativo (`PhysicsLabStudio`)**, Praticar (`PhysicsPracticeArena`) e Guia de Bolso (`PhysicsGuideView`).
- **Áudio & Narração Neural**:
  - Roteiros vivem nos arquivos TypeScript (`src/lib/*-episodes.ts`, `src/lib/gd-epura-list.ts`).
  - Geradores (`scripts/generate-*.mjs` usando `scripts/lib/tts-episode-builder.mjs`) produzem MP3 64 kbps mono + `timings.json` via `gemini-3.8-flash-tts` (voz `"Charon"`) e `scripts/pcm-to-mp3.py`.
- **Processamento de Ilustrações & Sprites**: `scripts/process-visual-assets.py` converte artes 16:9 em `.webp` (`1280×720`) e remove fundo verde `#00FF00` dos sprites via `ffmpeg` (`colorkey` + `despill`). Quando a cota interna do subagente de imagem atingir limite, utilize o fallback em `scripts/generate-sprite-frames.mjs` (chave Gemini do `.env.local`, ex.: `gemini-3.1-flash-image`) ou geração assistida via ChatGPT Plus (GPT Image).
- **Segurança**: **NUNCA** commite `.env.local`, chaves de API (`GEMINI_API_KEY`) ou arquivos brutos temporários (`*.tmp.pcm`, `*-raw.*`).
