"use client";

import React, { useEffect, useRef, useState } from "react";
import type { AuthUser } from "@/lib/auth";
import { Award, ChevronDown, LogOut, Shield, SlidersHorizontal, Users } from "lucide-react";

export type SyncStatus = "synced" | "syncing" | "offline" | "error";

interface UserAccountMenuProps {
  user: AuthUser;
  compact?: boolean;
  xp?: number;
  syncStatus?: SyncStatus;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onOpenWhitelistModal: () => void;
  onLogout: () => Promise<void>;
}

const SYNC_LABELS: Record<SyncStatus, { label: string; dotClass: string }> = {
  synced: { label: "Sincronizado", dotClass: "bg-emerald-400" },
  syncing: { label: "Sincronizando…", dotClass: "bg-sky-400 animate-pulse" },
  offline: { label: "Offline · salvo local", dotClass: "bg-amber-400" },
  error: { label: "Pendente · salvo local", dotClass: "bg-amber-400" },
};

export function UserAccountMenu({
  user,
  compact = false,
  xp,
  syncStatus,
  onOpenProfile,
  onOpenSettings,
  onOpenWhitelistModal,
  onLogout,
}: UserAccountMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const initial = (user.username || user.email || "U").slice(0, 1).toUpperCase();
  const isAdmin = user.role === "admin";

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        data-user-account-menu-btn
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 p-1 ${
          compact ? "sm:pr-2" : "sm:pr-2.5"
        } rounded-full border border-paper-300 dark:border-sky-400/25 bg-paper-50 dark:bg-[#141B2D] hover:bg-paper-200/70 dark:hover:bg-[#1C2742] transition whitespace-nowrap shrink-0`}
        title={`${user.username} (${user.email})`}
      >
        <span
          className={`w-7 h-7 rounded-full font-mono text-xs font-extrabold flex items-center justify-center shrink-0 ${
            isAdmin
              ? "bg-gradient-to-br from-sky-500 to-amber-400 text-slate-950"
              : "bg-ph text-white"
          }`}
        >
          {initial}
        </span>
        <span
          className={`${
            compact ? "hidden 2xl:inline" : "hidden sm:inline"
          } text-xs font-bold text-ink-900 dark:text-white max-w-[92px] truncate`}
        >
          {user.username}
        </span>
        {isAdmin && (
          <span
            className={`${
              compact ? "hidden 2xl:inline-flex" : "hidden md:inline-flex"
            } px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300 font-mono text-[9.5px] font-extrabold`}
          >
            ADMIN
          </span>
        )}
        <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-ink-500 dark:text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          data-user-account-dropdown
          className="absolute right-0 mt-2 w-64 rounded-2xl border border-paper-300 dark:border-sky-400/25 bg-paper-50 dark:bg-[#0D172B] p-3.5 shadow-2xl z-50 space-y-3"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-ink-900 dark:text-white truncate">
                {user.username}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-extrabold bg-sky-500/15 text-ph dark:text-sky-300">
                <Shield className="w-2.5 h-2.5" />
                {isAdmin ? "Admin" : "Aluno"}
              </span>
            </div>
            <div className="text-[11px] font-mono text-ink-500 dark:text-slate-400 truncate">
              {user.email}
            </div>
            {syncStatus && (
              <div
                data-sync-status={syncStatus}
                className="inline-flex items-center gap-1.5 pt-1 text-[10.5px] font-mono text-ink-500 dark:text-slate-400"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${SYNC_LABELS[syncStatus].dotClass}`} />
                <span>{SYNC_LABELS[syncStatus].label}</span>
              </div>
            )}
          </div>

          {onOpenProfile && (
            <button
              type="button"
              data-open-profile-menu-btn
              onClick={() => {
                setOpen(false);
                onOpenProfile();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400/35 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-bisector dark:text-amber-300 transition"
            >
              <Award className="w-3.5 h-3.5" />
              Meu progresso{typeof xp === "number" ? ` (${xp} XP)` : ""}
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              data-open-settings-menu-btn
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-paper-300 dark:border-slate-700 hover:bg-paper-200/70 dark:hover:bg-blueprint-800 text-xs font-bold text-ink-800 dark:text-slate-200 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Ajustes &amp; Voz
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              data-open-whitelist-btn
              onClick={() => {
                setOpen(false);
                onOpenWhitelistModal();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-sky-400/35 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-bold text-ph dark:text-sky-300 transition"
            >
              <Users className="w-3.5 h-3.5" />
              Gerenciar acessos
            </button>
          )}

          <button
            type="button"
            data-logout-btn
            onClick={async () => {
              setOpen(false);
              await onLogout();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-paper-300 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold text-pv dark:text-rose-300 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair da conta
          </button>
        </div>
      )}
    </div>
  );
}
