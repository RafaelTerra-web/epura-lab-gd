"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GDPoint } from "@/lib/gd-math";
import { TutorDirectorCommand } from "@/lib/director";
import { getCopilotStorageKey, SubjectKey } from "@/lib/storage";
import { TtsModelTier } from "@/lib/voice";
import {
  audioCoordinator,
  useAudioCoordinatorSnapshot,
} from "@/lib/audio-coordinator";
import {
  professorSpeechQueue,
  useProfessorSpeechState,
} from "@/lib/professor-speech-queue";
import { IncrementalSentenceExtractor } from "@/lib/speech-formatter";
import type {
  TutorAction,
  TutorChatMessage,
  TutorContextPacket,
} from "@/lib/tutor-types";
import { ProfessorAvatar } from "./ProfessorAvatar";
import { TypingIndicatorBubble } from "./TypingIndicatorBubble";
import { SafeMathText } from "./SafeMathText";
import { formatVideoTime } from "./video/useUnifiedVideoEngine";
import {
  ArrowDown,
  Compass,
  FlaskConical,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  Send,
  Square,
  Trash2,
  TrendingUp,
  Volume2,
  VolumeX,
} from "lucide-react";

interface ProfessorCopilotProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasBottomNav?: boolean;
  userId?: string | null;
  subject: SubjectKey;
  contextPacket: TutorContextPacket;
  contextPoints: GDPoint[];
  autoVoice: boolean;
  onToggleAutoVoice: (next: boolean) => void;
  voiceRate: number;
  onChangeVoiceRate: (rate: number) => void;
  customApiKey?: string;
  ttsModelTier: TtsModelTier;
  onExecuteDirector: (cmd: TutorDirectorCommand) => void;
  onExecuteAction: (action: TutorAction) => void;
}

const CONTEXTUAL_VIDEO_CHIPS = [
  "Explique esta parte",
  "Não entendi",
  "Explique de outra forma",
  "Por que essa fórmula funciona?",
  "Mostre o passo anterior",
  "Dê outro exemplo",
  "Crie um exercício parecido",
];

const LAB_CHIPS_BY_SUBJECT: Record<SubjectKey, string[]> = {
  gd: [
    "Circula o afastamento e explica +Y na épura",
    "Mostra um ponto no 2º diedro rebatido",
    "Explica o Exercício 1 da UERJ",
    "Explica o 2º bissetor (A ≡ A')",
  ],
  calc1: [
    "O que é domínio natural?",
    "Por que o limite 0/0 pode existir?",
    "Como a secante vira a tangente?",
    "Crie um exercício parecido",
  ],
  fis1: [
    "Por que a v_méd do Usain Bolt engana?",
    "Como derivar x = 3t⁴ passo a passo?",
    "Explica o Top 10 r(t) = (40t, -5t²+30t)",
    "Crie um exercício parecido",
  ],
};

const INTRO_BY_SUBJECT: Record<SubjectKey, string> = {
  gd: "Olá! Sou seu Professor IA de Geometria Descritiva. Pergunte qualquer dúvida sobre a aula, épura, diedros ou exercícios — respondo em texto e voz conectado ao que você está vendo!",
  calc1:
    "Olá! Sou seu Professor IA de Cálculo I. Estou acompanhando sua aula e exercícios — pergunte qualquer dúvida sobre funções, limites, derivadas ou a Lista 1!",
  fis1: "Olá! Sou seu Professor IA de Física Teórica I. Pergunte sobre qualquer trecho da aula, Usain Bolt, derivação, aceleração ou as Listas P1 e P2!",
};

const VOICE_SPEEDS = [0.85, 1.0, 1.25, 1.5];

function makeInitialHistories(): Record<SubjectKey, TutorChatMessage[]> {
  const now = new Date().toISOString();
  return {
    gd: [
      {
        id: "intro-gd",
        role: "tutor",
        professor: "monge",
        text: INTRO_BY_SUBJECT.gd,
        createdAt: now,
      },
    ],
    calc1: [
      {
        id: "intro-calc1",
        role: "tutor",
        professor: "monge",
        text: INTRO_BY_SUBJECT.calc1,
        createdAt: now,
      },
    ],
    fis1: [
      {
        id: "intro-fis1",
        role: "tutor",
        professor: "monge",
        text: INTRO_BY_SUBJECT.fis1,
        createdAt: now,
      },
    ],
  };
}

const WAVEFORM_BARS = [42, 78, 56, 95, 64, 88, 48, 82, 60, 92, 54, 74];

export function ProfessorCopilot({
  open,
  onOpenChange,
  hasBottomNav = true,
  userId,
  subject,
  contextPacket,
  contextPoints,
  autoVoice,
  onToggleAutoVoice,
  voiceRate,
  onChangeVoiceRate,
  customApiKey,
  ttsModelTier,
  onExecuteDirector,
  onExecuteAction,
}: ProfessorCopilotProps) {
  const [histories, setHistories] = useState<Record<SubjectKey, TutorChatMessage[]>>(
    makeInitialHistories
  );
  const [drafts, setDrafts] = useState<Record<SubjectKey, string>>({
    gd: "",
    calc1: "",
    fis1: "",
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [awaitingFirstDelta, setAwaitingFirstDelta] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileTall, setMobileTall] = useState(false);
  const [listening, setListening] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [hasNewBelow, setHasNewBelow] = useState(false);
  const isNearBottomRef = useRef(true);

  // Optional desktop bubble drag offset
  const [bubbleOffset, setBubbleOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const justDraggedRef = useRef(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const openRef = useRef(open);
  openRef.current = open;
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const speechState = useProfessorSpeechState();
  const audioSnap = useAudioCoordinatorSnapshot();

  const [historyOwner, setHistoryOwner] = useState<typeof userId>();

  // Hydrate per-user persisted chat history
  useEffect(() => {
    if (typeof window === "undefined") return;
    setHistoryOwner(userId);
    setDrafts({ gd: "", calc1: "", fis1: "" });
    try {
      const raw = window.localStorage.getItem(getCopilotStorageKey(userId));
      if (!raw) {
        setHistories(makeInitialHistories());
        return;
      }
      const parsed = JSON.parse(raw) as Partial<
        Record<SubjectKey, TutorChatMessage[]>
      >;
      const base = makeInitialHistories();
      setHistories({
        gd: Array.isArray(parsed.gd) && parsed.gd.length ? parsed.gd.slice(-30) : base.gd,
        calc1:
          Array.isArray(parsed.calc1) && parsed.calc1.length
            ? parsed.calc1.slice(-30)
            : base.calc1,
        fis1:
          Array.isArray(parsed.fis1) && parsed.fis1.length
            ? parsed.fis1.slice(-30)
            : base.fis1,
      });
    } catch {
      setHistories(makeInitialHistories());
    }
  }, [userId]);

  // Persist per-user chat history (excluding transient streaming flags)
  useEffect(() => {
    if (typeof window === "undefined" || historyOwner !== userId) return;
    try {
      const clean: Record<SubjectKey, TutorChatMessage[]> = {
        gd: histories.gd.filter((m) => !m.streaming).slice(-30),
        calc1: histories.calc1.filter((m) => !m.streaming).slice(-30),
        fis1: histories.fis1.filter((m) => !m.streaming).slice(-30),
      };
      window.localStorage.setItem(
        getCopilotStorageKey(userId),
        JSON.stringify(clean)
      );
    } catch {
      // ignore quota errors
    }
  }, [histories, historyOwner, userId]);

  // Clear unread badge & Escape key minimize when expanded
  useEffect(() => {
    if (!open) return;
    setUnreadCount(0);
    setConfirmClear(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  // Sync voice speed live
  useEffect(() => {
    professorSpeechQueue.setRate(voiceRate);
  }, [voiceRate]);

  // Cancel requests and speech when leaving the subject or changing accounts.
  useEffect(() => {
    setIsGenerating(false);
    setAwaitingFirstDelta(false);
    setListening(false);
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
      recognitionRef.current?.stop();
      professorSpeechQueue.stop();
    };
  }, [subject, userId]);

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const messages = histories[subject] ?? histories.gd;
  const draft = drafts[subject] ?? "";

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    if (isNearBottomRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      setHasNewBelow(false);
    } else {
      setHasNewBelow(true);
    }
  }, [messages, awaitingFirstDelta, open, subject]);

  const contextLabel = useMemo(() => {
    if (contextPacket.video) {
      const v = contextPacket.video;
      return `${formatVideoTime(v.currentTimeSec)} — ${v.activeSceneLabel}`;
    }
    if (contextPacket.exercise) {
      return `Exercício · ${contextPacket.exercise.topicKey}`;
    }
    if (contextPacket.reading?.title) {
      return `Apostila · ${contextPacket.reading.title}`;
    }
    if (subject === "gd") return "Lab 3D ↔ Épura 2D";
    if (subject === "calc1") return "Cálculo I · UERJ";
    return "Física Teórica I · UERJ";
  }, [contextPacket.exercise, contextPacket.reading?.title, contextPacket.video, subject]);

  const quickChips = useMemo(() => {
    if (contextPacket.video || contextPacket.exercise) {
      return CONTEXTUAL_VIDEO_CHIPS;
    }
    return LAB_CHIPS_BY_SUBJECT[subject] ?? LAB_CHIPS_BY_SUBJECT.gd;
  }, [contextPacket.exercise, contextPacket.video, subject]);

  const setDraftForSubject = (subj: SubjectKey, value: string) => {
    setDrafts((prev) => ({ ...prev, [subj]: value }));
  };

  const sendQuestion = useCallback(
    async (rawText: string, retryMessageId?: string) => {
      const q = rawText.trim();
      if (!q || isGenerating) return;

      // Unlock Safari/iOS audio synchronously inside user interaction!
      professorSpeechQueue.primeAudioElement();
      abortRef.current?.abort();

      const reqSubject = subject;
      const responseId = `prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();

      const validTurns = (histories[reqSubject] ?? []).filter(
        (m) => !m.id.startsWith("intro-") && !m.failedQuestion
      );
      const historyPayload = validTurns
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));
      const earlierTurns = validTurns.slice(0, -6);
      const earlierSummary = earlierTurns.length
        ? earlierTurns
            .filter((m) => m.role === "user")
            .slice(-3)
            .map((m) => m.text.slice(0, 80))
            .join(" | ")
            .slice(0, 280)
        : undefined;

      isNearBottomRef.current = true;
      setHasNewBelow(false);

      if (retryMessageId) {
        setHistories((prev) => ({
          ...prev,
          [reqSubject]: prev[reqSubject].filter((m) => m.id !== retryMessageId),
        }));
      } else {
        const userEntry: TutorChatMessage = {
          id: `u-${Date.now()}`,
          role: "user",
          professor: "monge",
          text: q,
          createdAt: now,
        };
        setHistories((prev) => ({
          ...prev,
          [reqSubject]: [...prev[reqSubject], userEntry],
        }));
        setDraftForSubject(reqSubject, "");
      }
      setIsGenerating(true);
      setAwaitingFirstDelta(true);

      if (autoVoice) {
        professorSpeechQueue.beginResponse(responseId, {
          rate: voiceRate,
          modelTier: ttsModelTier,
          subject: reqSubject,
          customApiKey,
          autoPlay: true,
        });
      }

      const controller = new AbortController();
      abortRef.current = controller;
      const sentenceExtractor = new IncrementalSentenceExtractor();
      let accumulated = "";
      let messageCreated = false;
      const ctxBadge = contextPacket.video
        ? `Contexto da aula · ${formatVideoTime(contextPacket.video.currentTimeSec)}`
        : "Contexto da aula";

      const upsertTutorMessage = (patch: Partial<TutorChatMessage>) => {
        if (controller.signal.aborted) return;
        setHistories((prev) => {
          const list = prev[reqSubject] ?? [];
          const idx = list.findIndex((m) => m.id === responseId);
          if (idx === -1) {
            return {
              ...prev,
              [reqSubject]: [
                ...list,
                {
                  id: responseId,
                  role: "tutor",
                  professor: "monge",
                  text: "",
                  createdAt: new Date().toISOString(),
                  contextBadge: ctxBadge,
                  streaming: true,
                  ...patch,
                },
              ],
            };
          }
          const copy = [...list];
          copy[idx] = { ...copy[idx], ...patch };
          return { ...prev, [reqSubject]: copy };
        });
      };

      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          signal: controller.signal,
          body: JSON.stringify({
            question: q,
            subject: reqSubject,
            history: historyPayload,
            earlierSummary,
            context: contextPacket,
            contextPoints: contextPoints.map((p) => ({
              label: p.label,
              x: p.x,
              y: p.y,
              z: p.z,
            })),
            stream: true,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP_${res.status}`);
        }

        const contentType = res.headers.get("content-type") ?? "";
        if (contentType.includes("text/event-stream") && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let sseBuffer = "";
          let currentEvent = "message";

          while (true) {
            const { done, value } = await reader.read();
            if (controller.signal.aborted) return;
            sseBuffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
            const lines = sseBuffer.split(/\r?\n/);
            sseBuffer = lines.pop() ?? "";

            for (const line of lines) {
              if (line.startsWith("event:")) {
                currentEvent = line.slice(6).trim();
                continue;
              }
              if (!line.startsWith("data:")) continue;
              const rawJson = line.slice(5).trim();
              if (!rawJson) continue;

              try {
                const payload = JSON.parse(rawJson) as {
                  text?: string;
                  professor?: "monge" | "epura";
                  source?: string;
                  director?: TutorDirectorCommand;
                  actions?: TutorAction[];
                };

                if (currentEvent === "delta" && payload.text) {
                  if (!messageCreated) {
                    messageCreated = true;
                    setAwaitingFirstDelta(false);
                  }
                  accumulated += payload.text;
                  upsertTutorMessage({ text: accumulated, streaming: true });

                  if (autoVoice) {
                    const readySentences = sentenceExtractor.push(payload.text);
                    for (const sentence of readySentences) {
                      professorSpeechQueue.enqueueText(responseId, sentence);
                    }
                  }
                } else if (currentEvent === "meta") {
                  upsertTutorMessage({
                    text: accumulated,
                    professor: payload.professor ?? "monge",
                    source: payload.source,
                    director: payload.director,
                    actions: payload.actions,
                    streaming: false,
                  });
                }
              } catch {
                // ignore malformed SSE chunk
              }
            }
            if (done) break;
          }

          if (accumulated.trim().length > 0) {
            if (autoVoice) {
              const tail = sentenceExtractor.flush();
              for (const sentence of tail) {
                professorSpeechQueue.enqueueText(responseId, sentence);
              }
              professorSpeechQueue.finishResponse(responseId);
            }
            upsertTutorMessage({ text: accumulated, streaming: false });
          } else {
            professorSpeechQueue.stop();
            upsertTutorMessage({
              text: "Não recebi a resposta completa do servidor. Tente novamente.",
              failedQuestion: q,
              streaming: false,
            });
          }
        } else {
          // Non-streaming JSON fallback
          const data = (await res.json()) as {
            answer?: string;
            professor?: "monge" | "epura";
            source?: string;
            director?: TutorDirectorCommand;
            actions?: TutorAction[];
          };
          const answerText = data.answer?.trim() || "";
          setAwaitingFirstDelta(false);
          if (answerText) {
            upsertTutorMessage({
              text: answerText,
              professor: data.professor ?? "monge",
              source: data.source,
              director: data.director,
              actions: data.actions,
              streaming: false,
            });
            if (autoVoice) {
              professorSpeechQueue.enqueueText(responseId, answerText);
              professorSpeechQueue.finishResponse(responseId);
            }
          }
        }

        if (!controller.signal.aborted && !openRef.current) {
          setUnreadCount((c) => c + 1);
        }
      } catch (err) {
        if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
          return;
        }
        setAwaitingFirstDelta(false);
        professorSpeechQueue.stop();
        const errCode = err instanceof Error ? err.message : "";
        const friendlyError =
          errCode === "HTTP_429"
            ? "Muitas perguntas em sequência. Aguarde alguns segundos e tente novamente."
            : errCode === "HTTP_401"
              ? "Sua sessão expirou. Faça login novamente para continuar."
              : typeof navigator !== "undefined" && !navigator.onLine
                ? "Você está sem conexão com a internet no momento. Tente novamente quando reconectar."
                : "Não consegui enviar sua pergunta agora. Verifique sua conexão e tente novamente.";
        upsertTutorMessage({
          text: friendlyError,
          failedQuestion: q,
          streaming: false,
        });
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setIsGenerating(false);
          setAwaitingFirstDelta(false);
        }
      }
    },
    [
      autoVoice,
      contextPacket,
      contextPoints,
      customApiKey,
      histories,
      isGenerating,
      subject,
      ttsModelTier,
      voiceRate,
    ]
  );

  const toggleMic = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      audioCoordinator.release("mic", "copilot-mic");
      return;
    }
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;

    professorSpeechQueue.primeAudioElement();
    const rec = new SR();
    rec.lang = "pt-BR";
    rec.interimResults = false;
    audioCoordinator.claim({
      kind: "mic",
      id: "copilot-mic",
      label: "Microfone",
      stop: () => {
        rec.stop();
        setListening(false);
      },
    });
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        void sendQuestion(transcript);
      }
    };
    rec.onend = () => {
      setListening(false);
      audioCoordinator.release("mic", "copilot-mic");
    };
    rec.onerror = () => {
      setListening(false);
      audioCoordinator.release("mic", "copilot-mic");
    };
    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      audioCoordinator.release("mic", "copilot-mic");
    }
  };

  const cycleVoiceSpeed = () => {
    const idx = VOICE_SPEEDS.findIndex((s) => Math.abs(s - voiceRate) < 0.05);
    const next = VOICE_SPEEDS[(idx + 1) % VOICE_SPEEDS.length];
    onChangeVoiceRate(next);
  };

  const isProfessorSpeaking =
    speechState.status === "playing" || speechState.status === "synthesizing";

  const handleBubblePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: bubbleOffset.x,
      origY: bubbleOffset.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleBubblePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
    }
    if (d.moved) {
      const maxLeft = -(window.innerWidth - 96);
      const maxUp = -(window.innerHeight - 120);
      setBubbleOffset({
        x: Math.max(maxLeft, Math.min(0, d.origX + dx)),
        y: Math.max(maxUp, Math.min(0, d.origY + dy)),
      });
    }
  };

  const handleBubblePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d?.moved) {
      justDraggedRef.current = true;
      e.preventDefault();
    }
  };

  // MINIMIZED STATE: Circular Floating Avatar Bubble
  if (!open) {
    return (
      <div
        style={{
          transform: `translate3d(${bubbleOffset.x}px, ${bubbleOffset.y}px, 0)`,
        }}
        className={`fixed z-40 right-[max(0.75rem,env(safe-area-inset-right))] ${
          hasBottomNav
            ? "bottom-[calc(4.15rem+env(safe-area-inset-bottom))]"
            : "bottom-[max(0.75rem,env(safe-area-inset-bottom))]"
        } lg:bottom-5 lg:right-5 transition-transform duration-150`}
      >
        <button
          type="button"
          data-copilot-bubble
          onPointerDown={handleBubblePointerDown}
          onPointerMove={handleBubblePointerMove}
          onPointerUp={handleBubblePointerUp}
          onClick={() => {
            if (justDraggedRef.current) {
              justDraggedRef.current = false;
              return;
            }
            onOpenChange(true);
          }}
          aria-label="Abrir chat com o Professor IA"
          className="group relative w-11 h-11 lg:w-14 lg:h-14 rounded-full bg-paper-50 dark:bg-blueprint-900 border-2 border-ph dark:border-sky-400 shadow-[0_10px_28px_rgba(2,6,23,0.45)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
        >
          {isProfessorSpeaking && (
            <span
              data-bubble-speaking
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-2 border-sky-400 animate-ping opacity-60"
            />
          )}

          <ProfessorAvatar
            professor="monge"
            size="md"
            speaking={isProfessorSpeaking}
            className="w-9 h-9 lg:w-12 lg:h-12"
          />

          {/* Speaking mini waveform pill */}
          {isProfessorSpeaking && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 inline-flex items-end gap-0.5 px-1.5 py-0.5 rounded-full bg-sky-500 text-slate-950 shadow">
              <span className="w-0.5 rounded-full bg-slate-950 animate-eq-1" />
              <span className="w-0.5 rounded-full bg-slate-950 animate-eq-2" />
              <span className="w-0.5 rounded-full bg-slate-950 animate-eq-3" />
            </span>
          )}

          {/* Unread counter badge */}
          {unreadCount > 0 && (
            <span
              data-copilot-unread
              className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-amber-400 text-slate-950 font-mono text-[11px] font-extrabold flex items-center justify-center shadow ring-2 ring-blueprint-950"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  // EXPANDED STATE: Floating Side Panel (Desktop) / Adaptive Bottom Sheet (Mobile)
  return (
    <>
      {/* Subtle mobile backdrop */}
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className="lg:hidden fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px]"
      />

      <aside
        data-copilot-panel
        aria-label="Professor IA · Copiloto Pedagógico"
        className={`fixed z-40 flex flex-col overflow-hidden bg-paper-50/95 dark:bg-blueprint-900/95 backdrop-blur-xl border border-paper-300 dark:border-sky-400/30 shadow-[0_24px_64px_rgba(2,6,23,0.55)] transition-all duration-200
          inset-x-0 bottom-0 rounded-t-3xl ${mobileTall ? "h-[88dvh]" : "h-[min(74dvh,540px)]"}
          lg:inset-x-auto lg:bottom-5 lg:right-5 lg:w-[396px] xl:w-[416px] lg:h-[min(640px,calc(100dvh-5.5rem))] lg:rounded-3xl`}
      >
        {/* Mobile Sheet Handle */}
        <div className="lg:hidden flex items-center justify-center pt-2 pb-1">
          <button
            type="button"
            onClick={() => setMobileTall((v) => !v)}
            aria-label={mobileTall ? "Reduzir altura do chat" : "Expandir altura do chat"}
            className="w-10 h-1.5 rounded-full bg-ink-400/50 dark:bg-slate-600"
          />
        </div>

        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-paper-200 dark:border-blueprint-800 bg-gradient-to-r from-ph-light/60 via-paper-50 to-paper-50 dark:from-sky-950/60 dark:via-blueprint-900 dark:to-blueprint-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <ProfessorAvatar
              professor="monge"
              size="sm"
              speaking={isProfessorSpeaking}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-extrabold text-ink-900 dark:text-white truncate">
                  Professor IA
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 text-ph dark:text-sky-300 font-mono text-[10px] font-bold shrink-0">
                  Contexto
                </span>
              </div>
              <div
                data-copilot-context-label
                className="text-[11px] font-mono text-ink-600 dark:text-slate-300 truncate"
              >
                {contextLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-copilot-autovoice
              onClick={() => {
                if (autoVoice) professorSpeechQueue.stop();
                onToggleAutoVoice(!autoVoice);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                autoVoice
                  ? "bg-ph text-white border-ph dark:bg-sky-500 dark:text-blueprint-950 dark:border-sky-400"
                  : "bg-paper-100 dark:bg-blueprint-800 text-ink-600 dark:text-slate-300 border-paper-300 dark:border-blueprint-700"
              }`}
              title="Alternar narração automática do Professor"
            >
              {autoVoice ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" /> Voz
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" /> Mudo
                </>
              )}
            </button>

            <button
              type="button"
              onClick={cycleVoiceSpeed}
              className="px-2 py-1.5 rounded-xl bg-paper-100 dark:bg-blueprint-800 border border-paper-300 dark:border-blueprint-700 font-mono text-[11px] font-extrabold text-ink-700 dark:text-slate-200 hover:border-ph transition"
              title="Velocidade da voz do Professor"
            >
              {voiceRate}x
            </button>

            <button
              type="button"
              onClick={() => setMobileTall((v) => !v)}
              className="lg:hidden p-1.5 rounded-xl text-ink-600 dark:text-slate-300 hover:bg-paper-200 dark:hover:bg-blueprint-800"
              aria-label={mobileTall ? "Diminuir painel" : "Ampliar painel"}
            >
              {mobileTall ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              data-copilot-clear
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  return;
                }
                setConfirmClear(false);
                professorSpeechQueue.stop();
                setHistories((prev) => ({
                  ...prev,
                  [subject]: makeInitialHistories()[subject],
                }));
              }}
              onBlur={() => setConfirmClear(false)}
              className={`p-1.5 rounded-xl text-xs font-bold transition ${
                confirmClear
                  ? "bg-rose-500/20 text-rose-500 dark:text-rose-300 px-2"
                  : "text-ink-500 dark:text-slate-400 hover:bg-paper-200 dark:hover:bg-blueprint-800"
              }`}
              aria-label="Limpar conversa desta disciplina"
              title={confirmClear ? "Clique novamente para confirmar" : "Limpar conversa"}
            >
              {confirmClear ? "Limpar?" : <Trash2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              data-copilot-minimize
              onClick={() => onOpenChange(false)}
              className="p-1.5 rounded-xl text-ink-600 dark:text-slate-300 hover:bg-paper-200 dark:hover:bg-blueprint-800 transition"
              aria-label="Minimizar chat para bolha"
              title="Minimizar para bolha"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contextual Quick-Action Chips */}
        <div className="px-3 py-2 border-b border-paper-200/80 dark:border-blueprint-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-paper-100/70 dark:bg-blueprint-950/70">
          {quickChips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isGenerating}
              onClick={() => void sendQuestion(chip)}
              className="shrink-0 px-2.5 py-1.5 rounded-full text-xs font-bold bg-paper-50 dark:bg-blueprint-900 border border-paper-300 dark:border-blueprint-700 text-ink-800 dark:text-slate-200 hover:border-ph dark:hover:border-sky-400 hover:text-ph dark:hover:text-sky-300 disabled:opacity-50 transition"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Messages Stream */}
        <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={scrollRef}
          onScroll={() => {
            const el = scrollRef.current;
            if (!el) return;
            const near = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
            isNearBottomRef.current = near;
            if (near) setHasNewBelow(false);
          }}
          className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-0"
        >
          {messages.map((m) => {
            const isThisActive = speechState.activeResponseId === m.id;
            const isPlayingThis = isThisActive && speechState.status === "playing";
            const isSynthThis = isThisActive && speechState.status === "synthesizing";
            const isPausedThis = isThisActive && speechState.status === "paused";
            const isBlockedThis =
              isThisActive && speechState.status === "autoplay_blocked";

            if (m.role === "user") {
              return (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[86%] rounded-2xl rounded-br-md px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed bg-ink-900 text-paper-50 dark:bg-sky-500 dark:text-blueprint-950 font-medium shadow-sm">
                    {m.text}
                  </div>
                </div>
              );
            }

            return (
              <div key={m.id} className="flex items-start gap-2">
                <ProfessorAvatar
                  professor={m.professor}
                  size="sm"
                  speaking={isPlayingThis}
                  className="w-7 h-7 shrink-0 mt-0.5"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="rounded-2xl rounded-tl-md px-3.5 py-2.5 bg-paper-100 dark:bg-blueprint-950 border border-paper-300/90 dark:border-blueprint-700 text-ink-800 dark:text-slate-100 text-xs sm:text-sm leading-relaxed space-y-2">
                    {m.contextBadge && (
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
                        <span>Professor IA · {m.contextBadge}</span>
                        {(m.source === "local-fallback" || m.source === "local-director") && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-[9.5px]">
                            Modo local
                          </span>
                        )}
                      </div>
                    )}

                    <SafeMathText text={m.text} />

                    {/* Inline Audio Waveform Bar (matching reference mockup!) */}
                    {!m.failedQuestion && !m.streaming && (
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        {isPlayingThis || isSynthThis || isPausedThis ? (
                          <div
                            data-audio-waveform
                            className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-sky-500/10 border border-sky-400/30"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <div
                              aria-hidden="true"
                              className="flex items-center gap-[2px] h-4"
                            >
                              {WAVEFORM_BARS.map((h, idx) => (
                                <span
                                  key={idx}
                                  style={{
                                    height: isPlayingThis ? `${h}%` : "28%",
                                    animationDelay: `${idx * 65}ms`,
                                  }}
                                  className={`w-[2.5px] rounded-full bg-sky-400 transition-all ${
                                    isPlayingThis ? "animate-pulse" : "opacity-50"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-bold text-ph dark:text-sky-300">
                              {isSynthThis
                                ? "Preparando voz"
                                : isPausedThis
                                  ? "Pausado"
                                  : "Reproduzindo"}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                isPausedThis
                                  ? professorSpeechQueue.resume()
                                  : professorSpeechQueue.pause()
                              }
                              className="p-1 rounded-lg hover:bg-sky-500/20 text-ph dark:text-sky-300"
                              aria-label={isPausedThis ? "Retomar áudio" : "Pausar áudio"}
                            >
                              {isPausedThis ? (
                                <Play className="w-3 h-3 fill-current" />
                              ) : (
                                <Pause className="w-3 h-3 fill-current" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => professorSpeechQueue.stop()}
                              className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-500 dark:text-rose-300"
                              aria-label="Parar áudio"
                            >
                              <Square className="w-3 h-3 fill-current" />
                            </button>
                          </div>
                        ) : isBlockedThis ? (
                          <button
                            type="button"
                            data-unlock-audio-btn
                            onClick={() => professorSpeechQueue.unlockAndPlayPending()}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold shadow-sm"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Tocar áudio do Professor
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-replay-audio-btn
                            onClick={() =>
                              professorSpeechQueue.replayResponse(m.id, m.text, {
                                rate: voiceRate,
                                modelTier: ttsModelTier,
                                subject,
                                customApiKey,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-ph-light/80 dark:bg-sky-950 text-ph dark:text-sky-300 hover:bg-ph-light dark:hover:bg-sky-900 text-[11px] font-bold transition"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Ouvir resposta
                          </button>
                        )}
                      </div>
                    )}

                    {/* Retry button on error (reuses failed slot without duplicating user message) */}
                    {m.failedQuestion && (
                      <button
                        type="button"
                        data-copilot-retry
                        onClick={() => void sendQuestion(m.failedQuestion!, m.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ph hover:bg-ph-dark text-white text-xs font-bold transition"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Tentar novamente
                      </button>
                    )}
                  </div>

                  {/* Verified Action Buttons (Timestamp Jump & Simulators) */}
                  {(m.director || (m.actions && m.actions.length > 0)) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {m.director && (
                        <button
                          type="button"
                          onClick={() => onExecuteDirector(m.director!)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300/60 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold hover:opacity-90 transition"
                        >
                          <Compass className="w-3.5 h-3.5" /> Destacar no Lab 3D
                        </button>
                      )}
                      {m.actions?.map((act, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onExecuteAction(act)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-400/35 text-ph dark:text-sky-200 text-[11px] font-bold hover:bg-sky-500/25 transition"
                        >
                          {act.type === "jump_video_time" ? (
                            <Play className="w-3 h-3 fill-current" />
                          ) : act.type === "open_calc_lab" ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : act.type === "open_physics_lab" ? (
                            <FlaskConical className="w-3.5 h-3.5" />
                          ) : (
                            <Compass className="w-3.5 h-3.5" />
                          )}
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {awaitingFirstDelta && <TypingIndicatorBubble professor="monge" />}
        </div>

        {hasNewBelow && (
          <button
            type="button"
            data-copilot-scroll-bottom
            onClick={() => {
              if (!scrollRef.current) return;
              scrollRef.current.scrollTo({
                top: scrollRef.current.scrollHeight,
                behavior: "smooth",
              });
              isNearBottomRef.current = true;
              setHasNewBelow(false);
            }}
            className="absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-ph text-white dark:bg-sky-500 dark:text-blueprint-950 text-[11px] font-extrabold shadow-lg z-10"
          >
            <ArrowDown className="w-3 h-3" /> Nova mensagem
          </button>
        )}
        </div>

        {/* "(>) Continuar aula" Bar — appears when Professor paused a playing video */}
        {audioSnap.pausedLesson && (
          <div className="px-3.5 py-2 border-t border-paper-200 dark:border-blueprint-800 bg-sky-500/10 dark:bg-sky-950/50 flex items-center justify-between gap-2">
            <button
              type="button"
              data-continue-lesson-btn
              onClick={() => {
                audioCoordinator.resumePausedLesson();
              }}
              className="inline-flex items-center gap-2 text-xs font-extrabold text-ph dark:text-sky-300 hover:underline"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                Continuar aula ({formatVideoTime(audioSnap.pausedLesson.timestampSec)})
              </span>
            </button>
            <span className="text-[11px] font-mono text-ink-500 dark:text-slate-400 truncate max-w-[160px]">
              {audioSnap.pausedLesson.episodeTitle}
            </span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(draft);
          }}
          className="p-3 border-t border-paper-200 dark:border-blueprint-800 bg-paper-50 dark:bg-blueprint-900 flex items-center gap-2 safe-pb"
        >
          <button
            type="button"
            onClick={toggleMic}
            className={`p-2.5 rounded-xl border transition shrink-0 ${
              listening
                ? "bg-pv text-white border-pv animate-pulse"
                : "bg-paper-100 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-200 hover:border-ph"
            }`}
            title="Falar dúvida pelo microfone (pt-BR)"
            aria-label="Falar pelo microfone"
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            data-copilot-input
            value={draft}
            onChange={(e) => setDraftForSubject(subject, e.target.value)}
            placeholder={
              listening
                ? "Ouvindo sua dúvida..."
                : "Pergunte sobre esta aula ou exercício..."
            }
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-700 text-xs sm:text-sm text-ink-900 dark:text-white placeholder:text-ink-500 dark:placeholder:text-slate-400 outline-none focus:border-ph dark:focus:border-sky-400"
          />

          <button
            type="submit"
            data-copilot-send
            disabled={isGenerating || !draft.trim()}
            className="p-2.5 rounded-xl bg-ph hover:bg-ph-dark dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-blueprint-950 disabled:opacity-40 transition shrink-0"
            aria-label="Enviar pergunta"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </>
  );
}
