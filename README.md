# ExatasLab · Plataforma Interativa de Estudos (Engenharia UERJ)

Estúdio interativo para as disciplinas iniciais de Engenharia da **UERJ**, combinando **videoaulas em *motion design* com ilustrações e sprites animados**, **narração neural Gemini TTS (`Charon`)**, **simuladores 3D/2D e gráficos em tempo real** e **listas oficiais resolvidas passo a passo**.

> **Instruções de desenvolvimento & diretrizes visuais**: consulte [AGENTS.md](./AGENTS.md) para regras obrigatórias de geração de ilustrações com modelos de imagem, pipelines de sprites animados e arquitetura dos módulos.

## Disciplinas Incluídas

### 1. Geometria Descritiva (`gd`) · Prof. André Castro
- **Laboratório 3D ↔ Épura 2D Sincronizado**: rebatimento `0° → 90°` de $\pi$ sobre $\pi'$, alternância de notação **Clássica UERJ (`(A), A, A'`)** e **ISO (`(A), A₁, A₂`)**, Planos Bissetores ($\beta_{13}, \beta_{24}$) e exercícios da Aula 1.
- **Lista de Épura Oficial (12 Pontos · Blocos 1, 2 e 3)**: folha A4 (`1 u = 1 cm`, mesma origem $O$ por bloco) com 3 videoaulas narradas, modo ocultar/revelar gabarito, presets diretos no Lab 3D⇄2D e treino na grade 2D.
- **7 Aulas Motion + Kit de Desenho Técnico**: simulador de esquadros (`45°` + `30°/60°`), grafites e folha ABNT.

### 2. Cálculo I & Pré-Cálculo (`calc1`) · Prof. Mateus Spezia
- **Lista 1 Oficial em Destaque (Stewart 8ª ed., §§ 1.1–1.2 · Q01–Q18)**: 18 videoaulas com áudio Gemini TTS organizadas em **4 blocos temáticos**, com enunciado oficial do PDF, **Dica de Prova**, controle de questões dominadas e **ponte interdisciplinar da Q05 para Física Teórica 1 (EP. 03)**.
- **Lab de Funções, 5 Vídeos de Teoria, Apostila, Quadro de Sinais & Ementa UERJ**.

### 3. Física Teórica I (`fis1`) · Aulas 1–3 + Listas P1 & P2
- **Trilha Física do Zero à Prova** com 19 etapas, 13 videoaulas novas, glossário, exercícios parametrizados, simulados da P1 e progresso por família. Consulte a [documentação da entrega](docs/physics-p1-delivery.md) e a [análise das fontes da P1](docs/physics-playlist-analysis.md).
- **9 Videoaulas Motion + Ilustrações & Sprites Animados**:
  - Referencial (ônibus animado na avenida), **Usain Bolt nos 100m (9,58 s)** com sprite de corrida 4 quadros em sincronia com $v(t)$, limite $\Delta t \to 0$, Triângulo de Pascal e prova de $x = t^n \Rightarrow v = n t^{n-1}$, **Derivação Bem Mastigada** (constantes, soma, frações negativas e raízes), Aceleração $x \to v \to a$, Movimento Plano 2D ("lanternas") e **Exercício "Top 10"** $\vec{r}(t) = (40t, -5t^2 + 30t)$.
- **Listas P1 (18 Q) & P2 (15 Q) de Outra Turma — 33 Questões**: resolução completa passo a passo com 24 diagramas técnicos SVG, filtro *"Só conteúdo já visto até a Aula 3"* e botões *"Abrir no Lab 2D"*.
- **Praticar → Vetores 2D**: treino com dicas e explicações sobre deslocamento, distância, velocidade média e instantânea, rapidez e aceleração; exemplos selecionados abrem no simulador com os tempos do enunciado.
- **Simulador Interativo de Física (`PhysicsLabStudio`)**: Corrida de Usain Bolt em tempo real, Derivador Simbólico passo a passo com gráficos empilhados $(x, v, a)$ e Simulador 2D Vetorial.

## Rodando Localmente

```bash
npm install
cp .env.example .env.local # opcional: adicione GEMINI_API_KEY para chat ao vivo e geração de TTS
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Pipeline Visual e de Áudio

- **Áudios Motion (Gemini TTS → MP3 + `timings.json`)**: `scripts/generate-video-episodes.mjs`, `scripts/generate-calc-video-episodes.mjs`, `scripts/generate-calc-list-episodes.mjs`, `scripts/generate-gd-list-episodes.mjs` e `scripts/generate-physics-episodes.mjs`.
- **Processamento de Ilustrações `.webp` e Sprites RGBA**: `scripts/process-visual-assets.py` (usa `ffmpeg` via `imageio-ffmpeg`).

## Deploy na Vercel

Importe o repositório na Vercel (auto-deploy ativo na branch `main`) e configure opcionalmente `GEMINI_API_KEY` (e credenciais Google OAuth se desejar sincronia em nuvem) nas variáveis de ambiente do projeto.
