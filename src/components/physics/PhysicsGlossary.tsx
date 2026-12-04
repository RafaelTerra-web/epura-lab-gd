"use client";

import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import { PHYSICS_GLOSSARY } from "@/lib/physics-glossary";
import s from "./PhysicsRoadmap.module.css";

function searchable(value: string) {
  return value.toLowerCase().replace(/ᵧ/g, "y").normalize("NFKD").replace(/\p{M}/gu, "");
}

export function PhysicsGlossary({ onClose, onChapter }: { onClose: () => void; onChapter: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const id = useId();
  const normalized = searchable(query.trim());
  const results = PHYSICS_GLOSSARY.filter((entry) => searchable(entry.slice(0, 5).join(" ")).includes(normalized));
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  return <aside className={s.glossary} aria-labelledby={id}>
    <div className={s.glossaryTitle}><h2 id={id}>Glossário de Física</h2><button className={s.iconButton} aria-label="Fechar glossário" onClick={onClose}><X size={20} /></button></div>
    <label className={s.answerLabel}>Buscar símbolo ou conceito<input autoFocus value={query} placeholder="Ex. vx, dy, tração" onChange={(e) => setQuery(e.target.value)} /></label>
    <div className={s.glossaryList}>
      {results.map(([symbol, pron, unit, definition, example, chapter]) => <article key={symbol}>
        <h3>{symbol}</h3><div className={s.muted}>{pron} · {unit}</div><p>{definition}</p>
        <p className={s.formula}>{example}</p><button onClick={() => onChapter(chapter)}>Ver capítulo de Decifrando a Física</button>
      </article>)}
      {!results.length && <p className={s.muted}>Nenhum termo encontrado.</p>}
    </div>
  </aside>;
}
