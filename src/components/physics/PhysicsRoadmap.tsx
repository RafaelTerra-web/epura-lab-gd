"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, BookOpen, Check, ChevronDown, Compass, ExternalLink, FlaskConical, Focus, GitFork, Minus, Play, Plus, RotateCcw, Target } from "lucide-react";
import { evaluateRoadmap, P1_INTRO_EPISODE, recommendPhysicsNode, ROADMAP_NODE_BY_ID, type P1Attempt } from "@/lib/physics-roadmap";
import { P1_OCCURRENCES, P1_PLAYLIST_RELATIONS, P1_TOP_TEN, physicsPlaylistUrl, type P1Family } from "@/lib/physics-p1-sources";
import { generateP1Exam, generateP1Problem } from "@/lib/physics-p1-practice";
import type { UserProgress } from "@/lib/storage";
import type { ActiveExerciseContext } from "@/lib/tutor-types";
import { PhysicsP1Diagram } from "./PhysicsP1Diagram";
import { PhysicsFoundationCheck, PhysicsP1Practice, type PracticeMode } from "./PhysicsP1Practice";
import s from "./PhysicsRoadmap.module.css";

const STATE_LABEL = {
  new: "Não iniciado", pending: "Pré-requisitos pendentes", available: "Disponível",
  started: "Em andamento", review: "Revisar", mastered: "Dominado",
};
const MODES: Array<{ id: PracticeMode; title: string }> = [
  { id: "learn", title: "Aprender" }, { id: "guided", title: "Guiado" },
  { id: "independent", title: "Independente" }, { id: "variants", title: "Variações" },
];
const COLUMNS = ["Fundamentos", "Ferramentas", "Modelagem", "Princípios e aplicações", "Aplicações", "Movimento circular"];
const WIDTH = 1352;
const HEIGHT = 566;
const CARD = 186;

function coordinates(column: number, lane: number) {
  return { x: 22 + column * 224, y: 60 + lane * 82 };
}

interface Props {
  active: boolean;
  progress: UserProgress;
  selected: string | null;
  onSelect: (id: string) => void;
  onVideo: (id: string, scene?: string) => void;
  onLab: (lab: "derivatives" | "vectors") => void;
  onGlossary: () => void;
  onAttempt: (attempts: P1Attempt[]) => void;
  onContext: (context: ActiveExerciseContext | null) => void;
  publishedEpisodes: readonly string[];
}

function FamilyLab({ family }: { family: P1Family }) {
  const [phase, setPhase] = useState(50);
  const [height, setHeight] = useState(2.5);
  const [radius, setRadius] = useState(2);
  const [masses, setMasses] = useState([1, 2, 3]);
  const [force, setForce] = useState(72);
  const total = masses.reduce((a, b) => a + b);
  return <details className={s.familyLab}>
    <summary><FlaskConical size={17} /> Explorar o diagrama</summary>
    <div className={s.diagramLab}>
      <PhysicsP1Diagram family={family} phase={phase / 100} parameters={{
        radius, startHeight: height * radius, m1: masses[0], m2: masses[1], m3: masses[2],
      }} />
    </div>
    <div className={s.actions}>
      <label className={s.answerLabel}>{family === "painter" ? "Corpo isolado" : "Posição no desenho"}
        <input type="range" min="0" max="100" step={family === "painter" ? 25 : 1} value={phase} onChange={(e) => setPhase(+e.target.value)} />
      </label>
      {family === "loop" && <>
        <label className={s.answerLabel}>H/R = {height.toFixed(2).replace(".", ",")}
          <input type="range" min="1.5" max="3.2" step=".05" value={height} onChange={(e) => setHeight(+e.target.value)} />
        </label>
        <label className={s.answerLabel}>R = {radius} m
          <input type="range" min="1" max="6" step="1" value={radius} onChange={(e) => setRadius(+e.target.value)} />
        </label>
      </>}
      {family === "chain" && <>
        {masses.map((mass, i) => <label className={s.answerLabel} key={i}>m{i+1} = {mass} kg
          <input type="range" min="1" max="6" step="1" value={mass} onChange={(e) => setMasses((old) => old.map((m, j) => i === j ? +e.target.value : m))} />
        </label>)}
        <label className={s.answerLabel}>Força = {force} N
          <input type="range" min="12" max="200" step="1" value={force} onChange={(e) => setForce(+e.target.value)} />
        </label>
        <button className={s.button} onClick={() => setMasses((old) => [...old.slice(1), old[0]])}>Girar ordem</button>
      </>}
    </div>
    {family === "loop" && <p>Altura inicial {(height * radius).toFixed(2).replace(".", ",")} m. {height >= 2.5 ? "O bloco mantém contato no loop ideal." : "A normal chega a zero antes do topo. Veja o desprendimento."}</p>}
    {family === "chain" && <p>a = {(force / total - 10).toFixed(2).replace(".", ",")} m/s² · F₁ sobre ₂ = {((masses[1] + masses[2]) * force / total).toFixed(2).replace(".", ",")} N · F₂ sobre ₃ = {(masses[2] * force / total).toFixed(2).replace(".", ",")} N</p>}
  </details>;
}

export function PhysicsRoadmap(props: Props) {
  const { active, progress, onSelect, selected, onVideo, onLab, onGlossary, onAttempt, onContext, publishedEpisodes } = props;
  const [now] = useState(Date.now);
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<PracticeMode | null>(null);
  const [examFamily, setExamFamily] = useState<P1Family | null>(null);
  const [seed, setSeed] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const activity = useRef<HTMLDivElement>(null);
  const mapPanel = useRef<HTMLElement>(null);
  const detailPanel = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);
  const roadmap = useMemo(() => evaluateRoadmap(progress.fisP1Attempts ?? {}, progress.fisWatchedEpisodes, now), [progress.fisP1Attempts, progress.fisWatchedEpisodes, now]);
  const recommendation = recommendPhysicsNode(roadmap);
  const detail = roadmap.find((entry) => entry.node.id === selected) ?? recommendation ?? roadmap[0];
  const { node, pending, state } = detail;
  const combined = roadmap.filter((entry) => entry.state === "mastered").length;
  const archive = node.family ? P1_OCCURRENCES.filter((occurrence) => occurrence.family === node.family) : [];
  const relation = node.family ? P1_PLAYLIST_RELATIONS[node.family] : null;
  const familyId = node.family ? `fis-p1-${node.family}` : null;
  const lesson = familyId && publishedEpisodes.includes(familyId) ? familyId : node.episode;
  const problems = useMemo(() => mode === "exam"
    ? examFamily ? [generateP1Problem(examFamily, seed)] : generateP1Exam(seed)
    : node.family && mode ? [generateP1Problem(node.family, seed)] : [], [examFamily, mode, node.family, seed]);

  useEffect(() => {
    const target = recommendation?.node;
    const box = viewport.current;
    if (!active || !target || !box || selected || !window.matchMedia("(min-width: 768px)").matches) return;
    const { x, y } = coordinates(target.column, target.lane);
    box.scrollLeft = Math.max(0, (x + CARD/2) * zoom - box.clientWidth/2);
    box.scrollTop = Math.max(0, (y + 36) * zoom - box.clientHeight/2);
  }, [active, recommendation?.node, selected, zoom]);

  function select(id: string) {
    if (mode !== "exam") setMode(null);
    onSelect(id);
    if (window.matchMedia("(max-width: 767px)").matches) {
      window.requestAnimationFrame(() => detailPanel.current?.scrollIntoView({ block: "start" }));
    }
  }

  function start(nextMode: PracticeMode, family: P1Family | null = null) {
    setSeed(nextMode === "learn" ? 1 : crypto.getRandomValues(new Uint32Array(1))[0]);
    setExamFamily(family);
    setMode(nextMode);
    window.requestAnimationFrame(() => activity.current?.scrollIntoView({ block: "nearest" }));
  }

  function panStart(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as Element).closest("button,a")) return;
    const box = event.currentTarget;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: box.scrollLeft, top: box.scrollTop };
    box.setPointerCapture(event.pointerId);
    box.dataset.dragging = "true";
  }

  return <div className={s.roadmap}>
    <header className={s.hero}>
      <div>
        <p className={s.kicker}><Compass size={16} /> Física Teórica I</p>
        <h1>Do zero à prova</h1>
        <p>Aprenda a ler os símbolos, pratique o método e resolva variações das questões da P1.</p>
        <div className={s.actions}>
          {recommendation && <button className={s.primary} onClick={() => select(recommendation.node.id)}>
            <ArrowRight size={17} /> {recommendation.node.title}
          </button>}
          <button className={s.button} onClick={onGlossary}><BookOpen size={17} /> Glossário</button>
          <button className={s.button} onClick={() => start("exam")}><Target size={17} /> Simulado P1</button>
        </div>
      </div>
      <div className={s.heroStatus}>
        <span>Etapas dominadas</span><strong>{combined}<small> / {roadmap.length}</small></strong>
        <progress value={combined} max={roadmap.length} aria-label="Etapas dominadas" />
        <span>Com base nas resoluções independentes</span>
      </div>
    </header>
    <section ref={mapPanel} className={s.mapPanel} aria-label="Mapa de aprendizagem">
      <div className={s.toolbar}>
        <h2><GitFork size={19} /> Mapa de aprendizagem</h2>
        <div className={s.zoom} aria-label="Controles do mapa">
          <button className={s.iconButton} aria-label="Diminuir zoom" onClick={() => setZoom((v) => Math.max(.45, v - .12))}><Minus size={17} /></button>
          <output>{Math.round(zoom * 100)}%</output>
          <button className={s.iconButton} aria-label="Aumentar zoom" onClick={() => setZoom((v) => Math.min(1.6, v + .12))}><Plus size={17} /></button>
          <button className={s.iconButton} aria-label="Enquadrar a trilha" title="Enquadrar a trilha" onClick={() => {
            const box = viewport.current;
            if (!box) return;
            setZoom(Math.min((box.clientWidth - 2) / WIDTH, (box.clientHeight - 2) / HEIGHT));
            box.scrollTo({ left: 0, top: 0 });
          }}><Focus size={17} /></button>
          <button className={s.iconButton} aria-label="Voltar a 100%" title="Voltar a 100%" onClick={() => setZoom(1)}><RotateCcw size={16} /></button>
        </div>
      </div>
      <div tabIndex={0} aria-label="Trilha horizontal, role ou arraste para explorar" ref={viewport} className={s.viewport}
        onPointerDown={panStart}
        onPointerMove={(event) => {
          if (drag.current?.id !== event.pointerId) return;
          event.currentTarget.scrollLeft = drag.current.left - event.clientX + drag.current.x;
          event.currentTarget.scrollTop = drag.current.top - event.clientY + drag.current.y;
        }}
        onLostPointerCapture={(event) => {
          drag.current = null;
          delete event.currentTarget.dataset.dragging;
        }}>
        <div className={s.canvasSize} style={{ width: WIDTH * zoom, height: HEIGHT * zoom }}>
          <div className={s.canvas} style={{ width: WIDTH, height: HEIGHT, transform: `scale(${zoom})` }}>
            {COLUMNS.map((name, column) => <span className={s.columnTitle} key={name + column} style={{ left: coordinates(column, 0).x }}>{name}</span>)}
            <svg className={s.links} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
              {roadmap.flatMap(({ node: target }) => target.prerequisites.map((from) => {
                const previous = ROADMAP_NODE_BY_ID.get(from)!;
                const a = coordinates(previous.column, previous.lane);
                const b = coordinates(target.column, target.lane);
                const active = target.id === node.id || from === node.id;
                const end = a.x + CARD;
                const bend = (end + b.x) / 2;
                return <path key={from + "/" + target.id} data-active={active}
                  d={`M${end} ${a.y+33} C${bend} ${a.y+33}, ${bend} ${b.y+33}, ${b.x} ${b.y+33}`} />;
              }))}
            </svg>
            {roadmap.map(({ node: entry, state }) => {
              const { x, y } = coordinates(entry.column, entry.lane);
              return <button key={entry.id} className={s.node} data-state={state} data-selected={entry.id === node.id}
                title={entry.description} aria-pressed={entry.id === node.id}
                style={{ left: x, top: y, width: CARD }} onClick={() => select(entry.id)}>
                <span>{state === "mastered" ? <Check size={16} /> : entry.family ? <Target size={16} /> : <span className={s.nodeDot} />}{entry.title}</span>
                <small>{entry.id === recommendation?.node.id ? "Próxima etapa" : STATE_LABEL[state]}</small>
              </button>;
            })}
          </div>
        </div>
      </div>
      <div className={s.mobileMap} aria-label="Trilha vertical">
        {roadmap.map(({ node: entry, state, pending: remaining }) => <button key={entry.id} className={s.mobileNode} data-state={state}
          aria-pressed={entry.id === node.id} onClick={() => select(entry.id)}>
          <strong>{entry.title}</strong><span>{STATE_LABEL[state]}</span>
          {remaining.length > 0 && <small>Antes: {remaining.map((id) => ROADMAP_NODE_BY_ID.get(id)?.title).join(", ")}</small>}
        </button>)}
      </div>
    </section>
    <div className={s.lower}>
      <section ref={detailPanel} className={s.detail} aria-labelledby="fis-roadmap-node-title">
        <div className={s.toolbar}>
          <span className={s.kicker}>{STATE_LABEL[state]}</span><span className={s.muted}>{node.minutes} min de estudo</span>
          <button className={`${s.link} ${s.mobileBack}`} onClick={() => mapPanel.current?.scrollIntoView({ block: "start" })}>Voltar ao mapa</button>
        </div>
        <h2 id="fis-roadmap-node-title">{node.title}</h2>
        <p>{node.description}</p>
        {node.prerequisites.length > 0 && <div className={s.requirements}>
          <strong>Pré-requisitos</strong>
          <div className={s.actions}>{node.prerequisites.map((id) => <button className={s.button} data-pending={pending.includes(id)} key={id} onClick={() => select(id)}>
            {pending.includes(id) ? <ArrowRight size={14} /> : <Check size={14} />}{ROADMAP_NODE_BY_ID.get(id)?.title}
          </button>)}</div>
        </div>}
        {detail.reviewSkills.length > 0 && <div className={s.requirements}>
          <strong>Revisão sugerida pelas últimas respostas</strong>
          <div className={s.actions}>{detail.reviewSkills.map((id) => <button className={s.button} key={id} onClick={() => select(id)}>
            <RotateCcw size={14} />{ROADMAP_NODE_BY_ID.get(id)?.title}
          </button>)}</div>
        </div>}
        <div className={s.actions}>
          {lesson && publishedEpisodes.includes(lesson) && <button className={s.primary} onClick={() => onVideo(lesson)}><Play size={16} /> Assistir à aula</button>}
          {node.lab && <button className={s.button} onClick={() => onLab(node.lab!)}><FlaskConical size={16} /> Abrir no Lab</button>}
          {node.playlist.length > 0 && <details className={s.references}>
            <summary><ExternalLink size={15} /> Playlist <ChevronDown size={14} /></summary>
            <div className={s.actions}>{node.playlist.map((position) => <a key={position} href={physicsPlaylistUrl(position) ?? undefined} target="_blank" rel="noreferrer">Vídeo {position}</a>)}</div>
          </details>}
        </div>
        {!node.family && <PhysicsFoundationCheck key={node.id} node={node} onAttempt={(attempts) => {
          onSelect(node.id);
          onAttempt(attempts);
        }} />}
        {node.family && <>
          {relation && <details className={s.references}>
            <summary><ExternalLink size={15} /> Correspondência {relation.status} com a playlist</summary>
            <p>{relation.note}</p>
            <a href={physicsPlaylistUrl(relation.position, relation.start) ?? undefined} target="_blank" rel="noreferrer">Abrir o trecho no YouTube</a>
          </details>}
          <div className={s.nav} aria-label="Modos de estudo">
            {MODES.map((m) => <button key={m.id} className={s.button} aria-pressed={m.id === mode} onClick={() => start(m.id)}>{m.title}</button>)}
            <button className={s.button} aria-pressed={mode === "exam" && examFamily === node.family} onClick={() => start("exam", node.family)}><Target size={16} /> Simular família</button>
          </div>
          <FamilyLab key={node.id} family={node.family} />
          <details className={s.references}>
            <summary>Variações históricas · {archive.length} de 16 versões</summary>
            <ul>{archive.map((exam) => <li key={exam.page}>Página {exam.page}, Q{exam.question} (a–e)</li>)}</ul>
            <ol type="a">{archive[0]?.items.map((item) => <li key={item.letter}>{item.objective}</li>)}</ol>
          </details>
        </>}
      </section>
      <aside className={s.detail} aria-labelledby="fis-top-ten-title">
        <h2 id="fis-top-ten-title">Top Ten <span>· Preparação para a prova</span></h2>
        <p><strong>{P1_TOP_TEN.title}</strong><br /><span className={s.formula}>{P1_TOP_TEN.notation}</span></p>
        <p className={s.muted}>{P1_TOP_TEN.comparison}</p>
        <div className={s.actions}>
          <button className={s.button} onClick={() => onVideo(P1_TOP_TEN.episodeId)}><Play size={15} /> Resolução da lousa</button>
          <button className={s.button} onClick={() => select(P1_TOP_TEN.family)}>Treinar a família</button>
          <a className={s.button} href={physicsPlaylistUrl(P1_TOP_TEN.playlistPosition, P1_TOP_TEN.startSec) ?? undefined} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Aula do professor</a>
          <a className={s.link} href={physicsPlaylistUrl(P1_TOP_TEN.continuation.position, P1_TOP_TEN.continuation.startSec) ?? undefined} target="_blank" rel="noreferrer">Continuação na Aula 6</a>
        </div>
        <div className={s.readiness}>
          <h3>Preparo por família</h3>
          {roadmap.filter((entry) => entry.node.family).map((entry) => <button key={entry.node.id} onClick={() => select(entry.node.id)}>
            <span>{entry.node.title}</span><strong>{entry.readiness === null ? "Sem tentativa" : `${entry.readiness}%`}</strong>
          </button>)}
          <button className={s.link} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>Como o indicador é calculado</button>
          {expanded && <p className={s.muted}>Considera o último desempenho independente, a variedade de tentativas e uma revisão após sete dias. Uma família é dominada após duas versões independentes completas e mantém o domínio com revisões.</p>}
        </div>
      </aside>
    </div>
    {problems.length > 0 && mode && <div ref={activity}>
      <PhysicsP1Practice key={`${mode}/${seed}/${mode === "exam" ? examFamily ?? "P1" : node.id}`} active={active} problems={problems}
        mode={mode} onAttempt={onAttempt} onContext={onContext} onNewVersion={() => setSeed((current) => (current + 1) >>> 0)}
        onReview={(id) => { setMode(null); select(id); }} />
    </div>}
    {!publishedEpisodes.includes(P1_INTRO_EPISODE) && <p className={s.muted}>A videoaula introdutória requer o arquivo de narração do pack.</p>}
  </div>;
}
