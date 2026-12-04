"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { useStatus } from "@/lib/hooks";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Biblioteca", icon: "library" },
  { href: "/cola", label: "Cola de descargas", icon: "queue" },
];

function Mark() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-[0_4px_14px_rgb(16_124_16/0.45)]">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
        <path d="M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6l-.7 6.3A3 3 0 0 0 5 18.2c1 0 1.9-.5 2.5-1.3L9 15h6l1.5 1.9c.6.8 1.5 1.3 2.5 1.3a3 3 0 0 0 3-3.3l-.7-6.3A4 4 0 0 0 17.3 5z" />
      </svg>
    </span>
  );
}

function Sidebar() {
  const pathname = usePathname();
  const { data } = useStatus();
  const queued = (data?.updates.length ?? 0) + (data?.games.length ?? 0) + (data?.current && data.current.kind !== "scan" ? 1 : 0);
  return (
    <nav className="flex shrink-0 flex-col gap-1 border-line bg-surface px-3 py-5 max-md:flex-row max-md:items-center max-md:border-b max-md:py-3 md:w-60 md:border-r">
      <div className="mb-7 flex items-center gap-2.5 px-2 max-md:mb-0 max-md:mr-3">
        <Mark />
        <span className="font-display text-xl font-semibold tracking-tight max-md:hidden">Game Center</span>
      </div>
      {ITEMS.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors ${
              active ? "bg-raised text-ink" : "text-muted hover:bg-raised/60 hover:text-ink"
            }`}
          >
            {active && <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-accent-bright" />}
            <Icon name={item.icon} />
            <span className="flex-1 max-md:hidden">{item.label}</span>
            {item.href === "/cola" && queued > 0 && (
              <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-semibold text-white">{queued}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** What the engine does, in the header: downloading a game, waiting for internet, or nothing. */
function StatusChip() {
  const { data, isError } = useStatus();
  if (isError) return <span className="text-sm text-danger">Sin conexión con el servidor</span>;
  if (!data) return null;
  const current = data.current;
  const percent = current?.progress?.current?.percent;
  let text = "En reposo";
  let tone = "bg-muted";
  if (data.worker === "waiting_for_internet") {
    text = "Esperando internet";
    tone = "bg-warn";
  } else if (data.worker === "blocked") {
    text = "Inicio de sesión de Steam caducado";
    tone = "bg-danger";
  } else if (current?.kind === "scan") {
    text = "Comprobando la biblioteca";
    tone = "bg-info";
  } else if (current) {
    text = `${current.kind === "update" ? "Actualizando" : "Descargando"} ${current.name}${percent != null ? ` · ${percent.toFixed(1)}%` : ""}`;
    tone = "bg-accent-bright";
  }
  return (
    <Link href="/cola" className="flex min-w-0 items-center gap-2 text-sm text-muted hover:text-ink">
      <span className={`h-2 w-2 shrink-0 rounded-full ${tone} ${current ? "animate-pulse" : ""}`} />
      <span className="truncate">{text}</span>
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh max-md:flex-col">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-end gap-5 border-b border-line px-4 md:px-8">
          <StatusChip />
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-10 pt-6 md:px-8 md:pt-8">{children}</main>
      </div>
    </div>
  );
}
