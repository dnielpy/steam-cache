"use client";

import { Cover } from "@/components/GameArt";
import type { Game } from "@/lib/api";
import { formatBytes } from "@/lib/format";

/** The label on a cover's corner: what the cache has of the game, or what the queue does with it. */
export function stateBadge(game: Game, percent?: number | null): { text: string; className: string } | null {
  if (game.queue?.where === "current") {
    return {
      text: percent != null ? `${game.queue.kind === "update" ? "Actualizando" : "Descargando"} ${percent.toFixed(0)}%` : "Descargando",
      className: "bg-accent-bright text-black",
    };
  }
  if (game.queue) {
    return game.queue.status === "paused_for_update"
      ? { text: "En pausa", className: "bg-warn text-black" }
      : { text: game.queue.where === "updates" ? "Actualización en cola" : "En cola", className: "bg-info text-black" };
  }
  switch (game.state) {
    case "up_to_date":
    case "downloaded":
      return { text: "En caché", className: "bg-accent text-white" };
    case "needs_download":
      return game.last_downloaded_at
        ? { text: "Actualización", className: "bg-warn text-black" }
        : null;
    case "unavailable":
      return { text: "Sin Windows", className: "bg-raised text-muted" };
    default:
      return null;
  }
}

export function GameTile({ game, percent, onOpen }: { game: Game; percent?: number | null; onOpen: () => void }) {
  const badge = stateBadge(game, percent);
  const cached = game.state === "up_to_date" || game.state === "downloaded";
  return (
    <button type="button" onClick={onOpen} className="game-tile group flex w-full flex-col text-left" title={game.name}>
      <div className="game-tile-cover relative aspect-[2/3] w-full overflow-hidden rounded-md ring-accent-bright transition-[box-shadow,transform] duration-150 group-hover:scale-[1.03] group-hover:ring-2 group-focus-visible:ring-2">
        <div className={cached || game.queue ? "h-full w-full" : "h-full w-full opacity-60 saturate-50 transition group-hover:opacity-100 group-hover:saturate-100"}>
          <Cover art={game.art} name={game.name} />
        </div>
        {badge && (
          <span className={`absolute left-2 top-2 rounded-sm px-1.5 py-0.5 text-[11px] font-semibold shadow ${badge.className}`}>
            {badge.text}
          </span>
        )}
        {game.queue?.where === "current" && percent != null && (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
            <span className="block h-full bg-accent-bright" style={{ width: `${percent}%` }} />
          </span>
        )}
      </div>
      <span className="mt-2 line-clamp-2 text-sm leading-snug text-ink">{game.name}</span>
      <span className="text-xs text-muted">
        {game.state === "unavailable" ? "Nada que descargar para Windows" : formatBytes(game.bytes)}
      </span>
    </button>
  );
}
