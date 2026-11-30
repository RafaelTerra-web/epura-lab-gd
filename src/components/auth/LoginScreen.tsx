"use client";

import React, { useState } from "react";
import type { AuthUser } from "@/lib/auth";
import { sfx } from "@/lib/sfx";
import {
  AlertTriangle,
  ArrowRight,
  Atom,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Lock,
  LogIn,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  User,
} from "lucide-react";

interface LoginScreenProps {
  dark: boolean;
  onToggleTheme: () => void;
  dbConfigured: boolean;
  dbProvider: string;
  onAuthenticated: (user: AuthUser) => void;
}

interface FirstAccessVerified {
  email: string;
  username: string;
  role: "admin" | "student";
  isPrimaryOwner: boolean;
}

export function LoginScreen({
  dark,
  onToggleTheme,
  dbConfigured,
  dbProvider,
  onAuthenticated,
}: LoginScreenProps) {
  const [mode, setMode] = useState<"login" | "first_access">("login");

  // Login form state
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [pendingFirstAccessEmail, setPendingFirstAccessEmail] = useState<string | null>(null);

  // First-access flow state
  const [faEmail, setFaEmail] = useState("");
  const [faBusy, setFaBusy] = useState(false);
  const [faError, setFaError] = useState<string | null>(null);
  const [faVerified, setFaVerified] = useState<FirstAccessVerified | null>(null);
  const [faPassword, setFaPassword] = useState("");
  const [faConfirm, setFaConfirm] = useState("");
  const [showFaPassword, setShowFaPassword] = useState(false);

  const checkFirstAccessEmail = async (emailToVerify: string) => {
    setFaError(null);
    const cleaned = emailToVerify.trim();
    if (!cleaned || !cleaned.includes("@")) {
      setFaError("Digite seu e-mail vinculado à whitelist (ex.: seuemail@gmail.com).");
      return;
    }

    setFaBusy(true);
    try {
      const res = await fetch("/api/auth/first-access/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleaned }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        eligible?: boolean;
        email?: string;
        username?: string;
        role?: "admin" | "student";
        isPrimaryOwner?: boolean;
        error?: string;
        code?: string;
      };

      if (!res.ok || !json.eligible) {
        setFaVerified(null);
        setFaError(
          json.error || "Não foi possível validar seu e-mail na whitelist fechada."
        );
        return;
      }

      sfx.success();
      setFaVerified({
        email: json.email || cleaned,
        username: json.username || cleaned.split("@")[0],
        role: json.role === "admin" ? "admin" : "student",
        isPrimaryOwner: Boolean(json.isPrimaryOwner),
      });
    } catch {
      setFaError("Falha de conexão ao verificar seu e-mail. Tente novamente.");
    } finally {
      setFaBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setPendingFirstAccessEmail(null);

    if (!identifier.trim() || !password) {
      setLoginError("Preencha seu usuário (ou e-mail vinculado) e a senha.");
      return;
    }

    setLoginBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        user?: AuthUser;
        error?: string;
        code?: string;
        email?: string;
      };

      if (!res.ok || !json.user) {
        if (json.code === "FIRST_ACCESS_REQUIRED" && json.email) {
          setPendingFirstAccessEmail(json.email);
        }
        setLoginError(json.error || "Falha ao autenticar.");
        sfx.tick();
        return;
      }

      sfx.success();
      onAuthenticated(json.user);
    } catch {
      setLoginError("Erro de conexão ao tentar entrar.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleCompleteFirstAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faVerified) return;
    setFaError(null);

    if (faPassword.length < 6) {
      setFaError("Escolha uma senha com pelo menos 6 caracteres.");
      return;
    }
    if (faPassword !== faConfirm) {
      setFaError("As senhas digitadas não coincidem.");
      return;
    }

    setFaBusy(true);
    try {
      const res = await fetch("/api/auth/first-access/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: faVerified.email,
          password: faPassword,
          confirmPassword: faConfirm,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        user?: AuthUser;
        error?: string;
      };

      if (!res.ok || !json.user) {
        setFaError(json.error || "Não foi possível salvar sua nova senha.");
        sfx.tick();
        return;
      }

      sfx.success();
      onAuthenticated(json.user);
    } catch {
      setFaError("Falha de conexão ao finalizar seu primeiro acesso.");
    } finally {
      setFaBusy(false);
    }
  };

  const switchToFirstAccess = (prefillEmail?: string) => {
    sfx.click();
    setMode("first_access");
    setLoginError(null);
    setFaError(null);
    if (prefillEmail) {
      setFaEmail(prefillEmail);
      void checkFirstAccessEmail(prefillEmail);
    }
  };

  return (
    <div className="min-h-screen drafting-bg relative flex flex-col overflow-hidden bg-paper-50 dark:bg-[#0B1324] text-ink-900 dark:text-slate-100">
      {/* Ambient Stitch blueprint radial glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 -left-32 w-[28rem] h-[28rem] rounded-full bg-sky-400/15 dark:bg-sky-500/12 blur-3xl" />
        <div className="absolute -bottom-36 -right-32 w-[28rem] h-[28rem] rounded-full bg-orange-400/12 dark:bg-teal-400/10 blur-3xl" />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 border-b border-paper-300/80 dark:border-sky-400/15 bg-paper-50/85 dark:bg-[#0B1324]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-ink-900 dark:bg-sky-500 text-paper-50 dark:text-slate-950 flex items-center justify-center shadow-sm">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg font-bold leading-none text-ink-900 dark:text-white">
                  ExatasLab
                </span>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-extrabold bg-ph-light text-ph dark:bg-sky-950 dark:text-sky-300 border border-ph/20 dark:border-sky-400/25">
                  UERJ · ENGENHARIA
                </span>
              </div>
              <div className="text-[11px] font-mono text-ink-500 dark:text-slate-400">
                SISTEMA DE ESTUDOS · ACESSO RESTRITO (WHITELIST)
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.click();
              onToggleTheme();
            }}
            className="p-2 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100 dark:bg-[#141B2D] text-ink-700 dark:text-slate-200 hover:bg-paper-200 dark:hover:bg-blueprint-800 transition"
            aria-label="Alternar tema"
            title={dark ? "Mudar para Atelier Claro" : "Mudar para Blueprint Noturno"}
          >
            {dark ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Main 2-column Studio Auth Container */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center">
        {!dbConfigured && (
          <div className="mb-6 rounded-2xl border border-amber-400/50 bg-amber-50/95 dark:bg-amber-950/60 px-4 py-3 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2.5 shadow-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-extrabold">
                Banco de dados de produção ainda não vinculado na Vercel
              </div>
              <p className="opacity-90 leading-relaxed">
                Conecte o <strong>Neon Postgres</strong> na aba <em>Storage</em> do projeto Vercel e faça redeploy para ativar a autenticação e a whitelist em produção.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          {/* LEFT: Architectural Context & Discipline Overview (Stitch Screen 1) */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-paper-200/80 dark:bg-[#141B2D]/90 border border-paper-300 dark:border-sky-400/20 text-[11px] font-mono font-bold text-ph dark:text-sky-300 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              UERJ MARACANÃ · AMBIENTE DE ESTUDO DIRIGIDO
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.08] text-ink-900 dark:text-white">
                Estudo Interativo de{" "}
                <span className="bg-gradient-to-r from-sky-500 via-teal-500 to-orange-500 dark:from-sky-300 dark:via-teal-300 dark:to-amber-300 bg-clip-text text-transparent">
                  Engenharia na UERJ
                </span>
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Videoaulas narradas com pausas inteligentes de 6 segundos, simuladores 3D/2D e resolução passo a passo de listas e provas para quem estuda focado.
              </p>
            </div>

            {/* 3 Active Disciplines Mini Grid */}
            <div className="space-y-2">
              <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-ink-500 dark:text-slate-400">
                3 Disciplinas Integradas
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-paper-300/90 dark:border-sky-400/20 bg-paper-100/90 dark:bg-[#141B2D]/80 p-3 backdrop-blur-md">
                  <div className="flex items-center justify-between text-ph dark:text-sky-400 mb-1.5">
                    <Compass className="w-4 h-4" />
                    <span className="font-mono text-[10px] opacity-75">GD · 12 Q</span>
                  </div>
                  <div className="font-display text-sm font-bold text-ink-900 dark:text-white truncate">
                    Geom. Descritiva
                  </div>
                  <div className="text-[11px] text-ink-500 dark:text-slate-400 truncate">
                    Épuras 3D ⇄ 2D
                  </div>
                </div>

                <div className="rounded-xl border border-paper-300/90 dark:border-teal-400/20 bg-paper-100/90 dark:bg-[#141B2D]/80 p-3 backdrop-blur-md">
                  <div className="flex items-center justify-between text-lt dark:text-teal-400 mb-1.5">
                    <TrendingUp className="w-4 h-4" />
                    <span className="font-mono text-[10px] opacity-75">CALC 1</span>
                  </div>
                  <div className="font-display text-sm font-bold text-ink-900 dark:text-white truncate">
                    Cálculo 1
                  </div>
                  <div className="text-[11px] text-ink-500 dark:text-slate-400 truncate">
                    Lista 1 · 18 Questões
                  </div>
                </div>

                <div className="rounded-xl border border-paper-300/90 dark:border-orange-400/20 bg-paper-100/90 dark:bg-[#141B2D]/80 p-3 backdrop-blur-md">
                  <div className="flex items-center justify-between text-orange-600 dark:text-orange-400 mb-1.5">
                    <Atom className="w-4 h-4" />
                    <span className="font-mono text-[10px] opacity-75">FÍS 1</span>
                  </div>
                  <div className="font-display text-sm font-bold text-ink-900 dark:text-white truncate">
                    Física Teórica 1
                  </div>
                  <div className="text-[11px] text-ink-500 dark:text-slate-400 truncate">
                    Bolt · P1 &amp; P2 (33 Q)
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Access Status Card */}
            <div className="studio-glass-panel rounded-2xl border border-paper-300/90 dark:border-sky-400/20 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-ph dark:text-sky-300">
                  <ShieldCheck className="w-4 h-4" />
                  STATUS DE ACESSO
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-mono font-bold">
                  Whitelist Fechada Ativa
                </span>
              </div>
              <p className="text-xs text-ink-600 dark:text-slate-300 leading-relaxed">
                Cada estudante autorizado define sua própria senha no <strong>Primeiro Acesso</strong> usando o e-mail vinculado e passa a entrar com usuário ou e-mail. Seu progresso e XP ficam salvos no banco próprio ({dbProvider === "postgres" ? "Neon Postgres" : dbProvider === "sqlite" ? "Banco Local SQL" : "Configuração pendente"}).
              </p>
            </div>
          </div>

          {/* RIGHT: Elevated Auth Console Card (Stitch Screen 1) */}
          <div className="lg:col-span-6">
            <div className="studio-glass-panel relative rounded-[22px] border border-paper-300 dark:border-sky-400/25 p-5 sm:p-7 space-y-5">
              {/* Blueprint drafting vertex marks (+) */}
              <span className="pointer-events-none absolute top-2.5 left-3 font-mono text-[11px] text-sky-500/45 select-none">
                +
              </span>
              <span className="pointer-events-none absolute top-2.5 right-3 font-mono text-[11px] text-sky-500/45 select-none">
                +
              </span>
              <span className="pointer-events-none absolute bottom-2.5 left-3 font-mono text-[11px] text-sky-500/45 select-none">
                +
              </span>
              <span className="pointer-events-none absolute bottom-2.5 right-3 font-mono text-[11px] text-sky-500/45 select-none">
                +
              </span>

              {/* Mode Switcher: Entrar vs Primeiro Acesso */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-paper-200/80 dark:bg-[#070E1C] border border-paper-300/70 dark:border-slate-800">
                <button
                  type="button"
                  data-auth-tab="login"
                  onClick={() => {
                    sfx.click();
                    setMode("login");
                    setLoginError(null);
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                    mode === "login"
                      ? "bg-paper-50 dark:bg-[#1E2942] text-ink-900 dark:text-sky-300 shadow-sm border border-paper-300/70 dark:border-sky-400/25"
                      : "text-ink-600 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Entrar
                </button>
                <button
                  type="button"
                  data-auth-tab="first_access"
                  onClick={() => switchToFirstAccess()}
                  className={`py-2.5 px-3 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                    mode === "first_access"
                      ? "bg-sky-500 text-slate-950 shadow-sm"
                      : "text-ink-600 dark:text-slate-300 hover:text-ink-900 dark:hover:text-white"
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Primeiro Acesso
                </button>
              </div>

              {mode === "login" ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-bold text-ink-900 dark:text-white">
                      Acessar Plataforma
                    </h2>
                    <p className="text-xs text-ink-500 dark:text-slate-400">
                      Entre com seu nome de usuário ou e-mail vinculado na parte superior e sua senha logo abaixo.
                    </p>
                  </div>

                  {/* Top Input: Usuário ou e-mail vinculado */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-identifier"
                        className="text-xs font-bold text-ink-800 dark:text-slate-200"
                      >
                        Usuário ou e-mail vinculado
                      </label>
                      <span className="font-mono text-[10px] text-ink-400 dark:text-slate-500">
                        USER / GMAIL
                      </span>
                    </div>
                    <div className="relative flex items-center">
                      <User className="w-4 h-4 text-ink-400 dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        id="login-identifier"
                        data-login-identifier
                        type="text"
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Ex.: Rafael ou Rafaelmodiecai@gmail.com"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#070E1C] text-sm text-ink-900 dark:text-white placeholder:text-ink-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 transition"
                      />
                    </div>
                  </div>

                  {/* Bottom Input: Senha */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-bold text-ink-800 dark:text-slate-200"
                    >
                      Senha
                    </label>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-ink-400 dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        id="login-password"
                        data-login-password
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Digite sua senha"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#070E1C] text-sm text-ink-900 dark:text-white placeholder:text-ink-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 text-ink-400 hover:text-ink-800 dark:hover:text-white transition"
                        aria-label="Mostrar ou ocultar senha"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <div
                      data-login-error
                      className="rounded-xl border border-rose-400/50 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200 space-y-2"
                    >
                      <div>{loginError}</div>
                      {pendingFirstAccessEmail && (
                        <button
                          type="button"
                          onClick={() => switchToFirstAccess(pendingFirstAccessEmail)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-[11px] transition"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Ir para Primeiro Acesso com {pendingFirstAccessEmail}
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    data-login-submit
                    disabled={loginBusy || !dbConfigured}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 disabled:opacity-50 text-slate-950 font-display text-sm font-extrabold shadow-[0_10px_28px_-6px_rgba(56,189,248,0.55)] inline-flex items-center justify-center gap-2 transition active:scale-[0.99]"
                  >
                    <span>{loginBusy ? "Validando acesso..." : "Entrar no ExatasLab"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {/* Friendly First-Access Shortcut */}
                  <button
                    type="button"
                    data-shortcut-first-access
                    onClick={() => switchToFirstAccess()}
                    className="w-full rounded-xl border border-paper-300/80 dark:border-slate-700/80 bg-paper-100/80 dark:bg-[#070E1C]/80 hover:border-sky-400/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition group"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ink-800 dark:text-slate-100">
                        Primeiro acesso na plataforma?
                      </div>
                      <div className="text-[11px] text-ink-500 dark:text-slate-400">
                        Digite apenas seu e-mail autorizado para cadastrar sua senha agora.
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-extrabold text-ph dark:text-sky-300 group-hover:translate-x-0.5 transition">
                      Ativar →
                    </span>
                  </button>
                </form>
              ) : !faVerified ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void checkFirstAccessEmail(faEmail);
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300 text-[10.5px] font-mono font-bold">
                      <Sparkles className="w-3 h-3" />
                      LIBERAÇÃO EXCLUSIVA · WHITELIST
                    </div>
                    <h2 className="font-display text-xl font-bold text-ink-900 dark:text-white pt-1">
                      Primeiro Acesso
                    </h2>
                    <p className="text-xs text-ink-500 dark:text-slate-400 leading-relaxed">
                      Informe apenas o seu e-mail vinculado. Se você estiver na lista autorizada (ou for o acesso prioritário principal), o sistema pedirá sua nova senha na hora.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="fa-email"
                      className="block text-xs font-bold text-ink-800 dark:text-slate-200"
                    >
                      E-mail vinculado
                    </label>
                    <div className="relative flex items-center">
                      <Mail className="w-4 h-4 text-ink-400 dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        id="fa-email"
                        data-first-access-email
                        type="email"
                        autoComplete="email"
                        value={faEmail}
                        onChange={(e) => setFaEmail(e.target.value)}
                        placeholder="Rafaelmodiecai@gmail.com"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#070E1C] text-sm text-ink-900 dark:text-white placeholder:text-ink-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 transition"
                      />
                    </div>
                  </div>

                  {faError && (
                    <div
                      data-first-access-error
                      className="rounded-xl border border-rose-400/50 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200"
                    >
                      {faError}
                    </div>
                  )}

                  <button
                    type="submit"
                    data-first-access-check
                    disabled={faBusy || !dbConfigured}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 disabled:opacity-50 text-slate-950 font-display text-sm font-extrabold shadow-[0_10px_28px_-6px_rgba(56,189,248,0.55)] inline-flex items-center justify-center gap-2 transition"
                  >
                    <span>{faBusy ? "Verificando whitelist..." : "Verificar e-mail autorizado"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCompleteFirstAccess} className="space-y-4">
                  {/* Verified Identity Priority Banner */}
                  <div
                    data-priority-owner-banner={faVerified.isPrimaryOwner ? "true" : "false"}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                      faVerified.isPrimaryOwner
                        ? "border-amber-400/50 bg-gradient-to-r from-amber-500/15 to-sky-500/15 text-ink-900 dark:text-white"
                        : "border-emerald-400/40 bg-emerald-500/10 text-ink-900 dark:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          faVerified.isPrimaryOwner
                            ? "bg-amber-400 text-slate-950"
                            : "bg-emerald-500 text-slate-950"
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          {faVerified.isPrimaryOwner
                            ? `Acesso Prioritário · Bem-vindo, ${faVerified.username}!`
                            : `Whitelist confirmada · ${faVerified.username}`}
                        </div>
                        <div className="font-mono text-[11px] text-ink-600 dark:text-slate-300 truncate">
                          @{faVerified.username} · {faVerified.email}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-md bg-sky-500/20 text-ph dark:text-sky-300 font-mono text-[10px] font-extrabold uppercase">
                      {faVerified.role === "admin" ? "ADMIN" : "ALUNO"}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-bold text-ink-900 dark:text-white">
                      Defina sua senha de acesso
                    </h2>
                    <p className="text-xs text-ink-500 dark:text-slate-400">
                      Após definir a senha, você entra direto — e nos próximos logins poderá usar{" "}
                      <strong className="text-ink-800 dark:text-slate-200">{faVerified.username}</strong> ou{" "}
                      <strong className="text-ink-800 dark:text-slate-200">{faVerified.email}</strong>.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="fa-new-password"
                      className="block text-xs font-bold text-ink-800 dark:text-slate-200"
                    >
                      Nova senha (mín. 6 caracteres)
                    </label>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-ink-400 dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        id="fa-new-password"
                        data-first-access-password
                        type={showFaPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={faPassword}
                        onChange={(e) => setFaPassword(e.target.value)}
                        placeholder="Crie sua senha pessoal"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#070E1C] text-sm text-ink-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/60 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFaPassword((v) => !v)}
                        className="absolute right-3 text-ink-400 hover:text-ink-800 dark:hover:text-white transition"
                        aria-label="Mostrar ou ocultar senha"
                      >
                        {showFaPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="fa-confirm-password"
                      className="block text-xs font-bold text-ink-800 dark:text-slate-200"
                    >
                      Confirmar nova senha
                    </label>
                    <div className="relative flex items-center">
                      <Lock className="w-4 h-4 text-ink-400 dark:text-slate-400 absolute left-3.5 pointer-events-none" />
                      <input
                        id="fa-confirm-password"
                        data-first-access-confirm
                        type={showFaPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={faConfirm}
                        onChange={(e) => setFaConfirm(e.target.value)}
                        placeholder="Repita sua senha"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#070E1C] text-sm text-ink-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/60 transition"
                      />
                    </div>
                  </div>

                  {faError && (
                    <div
                      data-first-access-error
                      className="rounded-xl border border-rose-400/50 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200"
                    >
                      {faError}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFaVerified(null);
                        setFaPassword("");
                        setFaConfirm("");
                        setFaError(null);
                      }}
                      className="sm:w-auto px-3.5 py-2.5 rounded-xl border border-paper-300 dark:border-slate-700 text-xs font-bold text-ink-600 dark:text-slate-300 hover:bg-paper-100 dark:hover:bg-slate-800 transition"
                    >
                      Trocar e-mail
                    </button>
                    <button
                      type="submit"
                      data-first-access-submit
                      disabled={faBusy}
                      className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-teal-400 hover:from-sky-400 hover:to-teal-300 disabled:opacity-50 text-slate-950 font-display text-sm font-extrabold shadow-[0_10px_28px_-6px_rgba(56,189,248,0.55)] inline-flex items-center justify-center gap-2 transition"
                    >
                      <span>{faBusy ? "Ativando conta..." : "Definir senha e entrar"}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}

              <div className="pt-2 border-t border-paper-200/80 dark:border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-ink-400 dark:text-slate-500">
                <span>HASH SCRYPT · SESSÃO HTTPONLY</span>
                <span>EXATASLAB · UERJ</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
