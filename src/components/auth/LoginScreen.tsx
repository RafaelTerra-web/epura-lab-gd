"use client";

import React, { useState } from "react";
import type { AuthUser } from "@/lib/auth";
import { sfx } from "@/lib/sfx";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Lock,
  LogIn,
  Mail,
  Moon,
  Sun,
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
      setFaError("Digite seu e-mail.");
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
          json.error || "Não foi possível validar seu e-mail."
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

      {/* Top bar */}
      <header className="relative z-10 border-b border-paper-300/80 dark:border-sky-400/15 bg-paper-50/85 dark:bg-[#0B1324]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-ink-900 dark:bg-sky-500 text-paper-50 dark:text-slate-950 flex items-center justify-center shadow-sm">
              <Layers className="w-5 h-5" />
            </div>
            <span className="font-display text-lg font-bold leading-none text-ink-900 dark:text-white">
              ExatasLab
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.click();
              onToggleTheme();
            }}
            className="p-2 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100 dark:bg-[#141B2D] text-ink-700 dark:text-slate-200 hover:bg-paper-200 dark:hover:bg-blueprint-800 transition"
            aria-label="Alternar tema"
            title={dark ? "Tema claro" : "Tema escuro"}
          >
            {dark ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-md mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center">
        {!dbConfigured && (
          <div className="mb-4 rounded-xl border border-amber-400/50 bg-amber-50/95 dark:bg-amber-950/60 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
            <span>O login está indisponível no momento. Tente novamente em alguns minutos.</span>
          </div>
        )}

        <div className="studio-glass-panel rounded-[22px] border border-paper-300 dark:border-sky-400/25 p-5 sm:p-7 space-y-5">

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
                      Entrar
                    </h2>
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
                        placeholder="Usuário ou e-mail"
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
                    <span>{loginBusy ? "Entrando..." : "Entrar"}</span>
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
                        Primeiro acesso?
                      </div>
                      <div className="text-[11px] text-ink-500 dark:text-slate-400">
                        Use seu e-mail para criar sua senha.
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-extrabold text-ph dark:text-sky-300 group-hover:translate-x-0.5 transition">
                      Criar senha →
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
                    <h2 className="font-display text-xl font-bold text-ink-900 dark:text-white">
                      Primeiro acesso
                    </h2>
                    <p className="text-xs text-ink-500 dark:text-slate-400 leading-relaxed">
                      Informe o e-mail liberado para você e crie sua senha.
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
                        placeholder="seu@email.com"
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
                    <span>{faBusy ? "Verificando..." : "Continuar"}</span>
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
                            ? `Bem-vindo, ${faVerified.username}!`
                            : `E-mail confirmado · ${faVerified.username}`}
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
                      Crie sua senha
                    </h2>
                    <p className="text-xs text-ink-500 dark:text-slate-400">
                      Depois, você pode entrar com{" "}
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
                        placeholder="Nova senha"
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

            </div>
      </main>
    </div>
  );
}
