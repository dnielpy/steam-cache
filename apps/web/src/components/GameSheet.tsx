"use client";

import { useEffect } from "react";

import { Banner, Cover } from "@/components/GameArt";
import { Icon } from "@/components/Icon";
import { stateBadge } from "@/components/GameTile";
import type { Game } from "@/lib/api";
import { formatBytes, formatWhen } from "@/lib/format";
import { useEnqueue, useRemove, useToFront } from "@/lib/hooks";

const STATES: Record<string, string> = {
  up_to_date: "En la caché, al día",
  downloaded: "En la caché",
  needs_download: "",
  unavailable: "Steam no tiene nada que descargar de este juego para Windows",
  unknown: "Todavía no se ha comprobado",
};

/** A game's sheet: its art, what the cache has, and the queue's actions. */
export function GameSheet({ game, percent, onClose }: { game: Game; percent: number | null; onClose: () => void }) {
  const enqueue = useEnqueue();
  const remove = useRemove();
  const toFront = useToFront();
  const busy = enqueue.isPending || remove.isPending || toFront.isPending;
  const error = enqueue.error ?? remove.error ?? toFront.error;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const state =
    game.state === "needs_download"
      ? game.last_downloaded_at
        ? "Hay una actualización: la caché tiene una versión anterior"
        : "No está en la caché"
      : STATES[game.state];
  const badge = stateBadge(game, percent);
  const queued = game.queue && game.queue.where !== "current";
  const canDownload = game.app_id !== null && game.state !== "unavailable" && !game.queue;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 md:items-center md:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={game.name}
        onClick={(event) => event.stopPropagation()}
        className="pop-in w-full max-w-3xl overflow-hidden rounded-t-xl bg-surface shadow-2xl md:rounded-xl"
      >
        <div className="relative h-40 md:h-52">
          <Banner art={game.art} name={game.name} />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-5 px-5 pb-6 md:px-7">
          <div className="-mt-20 hidden w-36 shrink-0 overflow-hidden rounded-md shadow-xl ring-1 ring-black/40 sm:block">
            <div className="aspect-[2/3]">
              <Cover art={game.art} name={game.name} />
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1">
            <h2 className="font-display text-2xl font-semibold leading-tight">{game.name}</h2>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
              {badge && <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-semibold ${badge.className}`}>{badge.text}</span>}
              <span>{state}</span>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-md bg-raised px-3 py-2">
                <dt className="text-xs text-muted">Tamaño de descarga</dt>
                <dd className="mt-0.5 font-medium">{formatBytes(game.bytes)}</dd>
              </div>
              <div className="rounded-md bg-raised px-3 py-2">
                <dt className="text-xs text-muted">Última descarga</dt>
                <dd className="mt-0.5 font-medium">{formatWhen(game.last_downloaded_at)}</dd>
              </div>
            </dl>
            {error && <p className="text-sm text-danger">{error.message}</p>}
            <div className="mt-1 flex flex-wrap gap-3">
              {canDownload && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => enqueue.mutate({ kind: "games", appId: game.app_id! })}
                    className="inline-flex items-center gap-2 rounded-md bg-accent px-6 py-2.5 font-semibold text-white transition hover:bg-accent-bright hover:text-black disabled:opacity-50"
                  >
                    <Icon name="download" className="h-4 w-4" />
                    {game.last_downloaded_at ? "Actualizar" : "Descargar"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => enqueue.mutate({ kind: "games", appId: game.app_id!, front: true })}
                    className="inline-flex items-center gap-2 rounded-md bg-raised px-5 py-2.5 text-sm font-medium hover:bg-line disabled:opacity-50"
                  >
                    <Icon name="up" className="h-4 w-4" />
                    Descargar primero
                  </button>
                </>
              )}
              {queued && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toFront.mutate(game.queue!.id)}
                    className="inline-flex items-center gap-2 rounded-md bg-raised px-5 py-2.5 text-sm font-medium hover:bg-line disabled:opacity-50"
                  >
                    <Icon name="up" className="h-4 w-4" />
                    Poner primero
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove.mutate(game.queue!.id)}
                    className="inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium text-danger ring-1 ring-danger/40 hover:bg-danger/10 disabled:opacity-50"
                  >
                    <Icon name="close" className="h-4 w-4" />
                    Quitar de la cola
                  </button>
                </>
              )}
              {game.queue?.where === "current" && (
                <p className="text-sm text-muted">Se está descargando ahora: puedes pararlo desde la cola.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
