"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { SafeUserRecord, UserRole } from "@/lib/db";
import { sfx } from "@/lib/sfx";
import {
  CheckCircle2,
  Clock,
  Crown,
  RotateCcw,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

interface WhitelistManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export function WhitelistManagerModal({ open, onClose }: WhitelistManagerModalProps) {
  const [users, setUsers] = useState<SafeUserRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/whitelist");
      const json = (await res.json()) as {
        ok?: boolean;
        users?: SafeUserRecord[];
        error?: string;
      };
      if (!res.ok || !json.users) {
        setError(json.error || "Não foi possível carregar a lista de acessos.");
        return;
      }
      setUsers(json.users);
    } catch {
      setError("Erro de rede ao carregar a lista.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setNotice(null);
      void fetchUsers();
    }
  }, [open, fetchUsers]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/whitelist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), email: email.trim(), role }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        user?: SafeUserRecord;
        error?: string;
      };
      if (!res.ok || !json.user) {
        setError(json.error || "Falha ao autorizar usuário.");
        sfx.tick();
        return;
      }
      sfx.success();
      setNotice(
        `Acesso liberado para @${json.user.username} (${json.user.email}) — aguardando Primeiro Acesso.`
      );
      setUsername("");
      setEmail("");
      setRole("student");
      await fetchUsers();
    } catch {
      setError("Erro ao comunicar com o servidor.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (
    id: string,
    action: "revoke" | "activate" | "reset_first_access" | "set_role",
    nextRole?: UserRole
  ) => {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/whitelist", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, role: nextRole }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Erro ao atualizar usuário.");
        return;
      }
      sfx.click();
      await fetchUsers();
    } catch {
      setError("Falha de conexão ao atualizar usuário.");
    }
  };

  const handleDelete = async (id: string, userLabel: string) => {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/whitelist?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Erro ao remover usuário.");
        return;
      }
      sfx.click();
      setNotice(`Usuário ${userLabel} removido.`);
      await fetchUsers();
    } catch {
      setError("Erro de rede ao remover usuário.");
    }
  };

  return (
    <div
      data-whitelist-modal
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Gerenciar acessos"
        className="studio-glass-panel w-full max-w-3xl max-h-[88vh] rounded-3xl border border-paper-300 dark:border-sky-400/25 bg-paper-50 dark:bg-[#0D172B] text-ink-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-paper-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/30 text-ph dark:text-sky-300 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white leading-tight">
                Acessos liberados
              </h3>
              <p className="text-[11px] text-ink-500 dark:text-slate-400">
                Só os e-mails desta lista conseguem criar senha no primeiro acesso.
              </p>
            </div>
          </div>
          <button
            type="button"
            data-whitelist-close
            onClick={onClose}
            className="p-2 rounded-xl border border-paper-300 dark:border-slate-700 hover:bg-paper-200 dark:hover:bg-slate-800 transition"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Add User Form */}
          <form
            onSubmit={handleInvite}
            className="rounded-2xl border border-paper-300/90 dark:border-sky-400/20 bg-paper-100/80 dark:bg-[#070E1C]/80 p-4 space-y-3"
          >
            <div className="text-xs font-extrabold text-ink-800 dark:text-sky-300 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4" />
              Liberar novo usuário
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                data-whitelist-new-username
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nome de usuário (ex.: Marina)"
                className="sm:col-span-4 px-3 py-2 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#0B1324] text-xs font-medium text-ink-900 dark:text-white"
              />
              <input
                type="email"
                data-whitelist-new-email
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-mail vinculado (ex.: marina@gmail.com)"
                className="sm:col-span-5 px-3 py-2 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#0B1324] text-xs font-medium text-ink-900 dark:text-white"
              />
              <select
                data-whitelist-new-role
                value={role}
                onChange={(e) => setRole(e.target.value === "admin" ? "admin" : "student")}
                className="sm:col-span-3 px-3 py-2 rounded-xl border border-paper-300 dark:border-slate-700 bg-white dark:bg-[#0B1324] text-xs font-bold text-ink-900 dark:text-white"
              >
                <option value="student">Aluno</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-ink-500 dark:text-slate-400">
                O usuário entra em <strong>Primeiro Acesso</strong> com este e-mail para definir sua senha.
              </span>
              <button
                type="submit"
                data-whitelist-submit
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {submitting ? "Liberando..." : "Liberar acesso"}
              </button>
            </div>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-400/50 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-xl border border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
              {notice}
            </div>
          )}

          {/* Users List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-ink-500 dark:text-slate-400 uppercase">
              <span>Usuários Autorizados ({users.length})</span>
              {loading && <span>Atualizando...</span>}
            </div>

            <div className="space-y-2">
              {users.map((u) => {
                const statusBadge =
                  u.status === "active"
                    ? {
                        label: "Ativo",
                        cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30",
                        icon: <CheckCircle2 className="w-3 h-3" />,
                      }
                    : u.status === "revoked"
                      ? {
                          label: "Revogado",
                          cls: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/30",
                          icon: <ShieldAlert className="w-3 h-3" />,
                        }
                      : {
                          label: "Aguardando 1º Acesso",
                          cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/30",
                          icon: <Clock className="w-3 h-3" />,
                        };

                return (
                  <div
                    key={u.id}
                    data-whitelist-row={u.email.toLowerCase()}
                    className="rounded-2xl border border-paper-300/80 dark:border-slate-800 bg-white/80 dark:bg-[#081020]/90 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-ink-900 dark:text-white">
                          {u.username}
                        </span>
                        {u.isPrimaryOwner && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-700 dark:text-amber-300 text-[10px] font-mono font-extrabold">
                            <Crown className="w-3 h-3" /> Fundador
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold ${statusBadge.cls}`}
                        >
                          {statusBadge.icon}
                          {statusBadge.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-paper-200 dark:bg-slate-800 text-[10px] font-mono font-bold text-ink-600 dark:text-slate-300">
                          {u.role.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-ink-500 dark:text-slate-400 truncate">
                        {u.email}
                      </div>
                    </div>

                    {!u.isPrimaryOwner && (
                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAction(u.id, "reset_first_access")}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-paper-300 dark:border-slate-700 hover:bg-paper-200 dark:hover:bg-slate-800 text-[11px] font-bold transition"
                          title="Resetar senha para exigir novo Primeiro Acesso"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Resetar 1º Acesso
                        </button>
                        {u.status === "revoked" ? (
                          <button
                            type="button"
                            onClick={() => handleAction(u.id, "activate")}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold transition"
                          >
                            Reativar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAction(u.id, "revoke")}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-700 dark:text-amber-300 text-[11px] font-bold transition"
                          >
                            Revogar
                          </button>
                        )}
                        <button
                          type="button"
                          data-whitelist-delete={u.email.toLowerCase()}
                          onClick={() => void handleDelete(u.id, u.username)}
                          className="p-1.5 rounded-lg border border-rose-400/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 transition"
                          title="Remover acesso"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
