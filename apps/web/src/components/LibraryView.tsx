"use client";

import { useMemo, useState } from "react";

import { GameSheet } from "@/components/GameSheet";
import { GameTile } from "@/components/GameTile";
import { Hero } from "@/components/Hero";
import { Icon } from "@/components/Icon";
import type { Game } from "@/lib/api";
import { formatWhen } from "@/lib/format";
import { useCheck, useLibrary, useStatus } from "@/lib/hooks";

type Filter = "all" | "cached" | "updates" | "missing" | "queued";

const FILTERS: { id: Filter; label: string; test: (game: Game) => boolean }[] = [
  { id: "all", label: "Todos", test: () => true },
  { id: "cached", label: "En caché", test: (g) => g.state === "up_to_date" || g.state === "downloaded" },
  { id: "updates", label: "Con actualización", test: (g) => g.state === "needs_download" && g.last_downloaded_at !== null },
  { id: "missing", label: "Sin descargar", test: (g) => g.state === "needs_download" && g.last_downloaded_at === null },
  { id: "queued", label: "En la cola", test: (g) => g.queue !== null },
];

type Sort = "name" | "size" | "recent";

const SORTS: { id: Sort; label: string }[] = [
  { id: "name", label: "Nombre" },
  { id: "size", label: "Tamaño" },
  { id: "recent", label: "Última descarga" },
];

export function LibraryView() {
  const library = useLibrary();
  const { data: status } = useStatus();
  const check = useCheck();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("name");
  const [openId, setOpenId] = useState<string | null>(null);

  const games = useMemo(() => library.data?.apps ?? [], [library.data]);
  const current = status?.current;
  const percent = current?.progress?.current?.percent ?? null;
  const percentOf = (game: Game) => (game.queue?.where === "current" ? percent : null);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const test = FILTERS.find((f) => f.id === filter)!.test;
    return games
      .filter((game) => test(game) && (!needle || game.name.toLowerCase().includes(needle)))
      .sort((a, b) => {
        if (sort === "size") return (b.bytes ?? 0) - (a.bytes ?? 0);
        if (sort === "recent") return (b.last_downloaded_at ?? "").localeCompare(a.last_downloaded_at ?? "");
        return a.name.localeCompare(b.name, "es");
      });
  }, [games, query, filter, sort]);

  // The hero: the game downloading now, else the last one downloaded, else any with a download
  const featured =
    games.find((game) => game.queue?.where === "current") ??
    [...games].filter((g) => g.last_downloaded_at).sort((a, b) => b.last_downloaded_at!.localeCompare(a.last_downloaded_at!))[0] ??
    games.find((game) => game.state !== "unavailable");
  const heroLabel =
    featured?.queue?.where === "current"
      ? featured.queue.kind === "update"
        ? "Actualizando ahora"
        : "Descargando ahora"
      : "Última descarga";
  const open = games.find((game) => `${game.app_id ?? game.name}` === openId) ?? null;
  const scanning = library.data?.scanning || current?.kind === "scan";

  return (
    <div className="flex flex-col gap-8">
      {featured && (
        <Hero
          game={featured}
          percent={featured.queue?.where === "current" ? percent : null}
          label={heroLabel}
          onOpen={() => setOpenId(`${featured.app_id ?? featured.name}`)}
        />
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold">Mi biblioteca</h2>
            <p className="text-sm text-muted">
              {games.length} juegos
              {library.data?.scanned_at ? ` · leída de Steam ${formatWhen(library.data.scanned_at)}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => check.mutate()}
            disabled={scanning || check.isPending}
            className="inline-flex items-center gap-2 rounded-md bg-raised px-4 py-2 text-sm font-medium hover:bg-line disabled:opacity-50"
          >
            <Icon name="refresh" className={`h-4 w-4 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Leyendo Steam…" : "Buscar actualizaciones"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-56 flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar en la biblioteca"
              className="w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-sm placeholder:text-muted focus:border-accent-bright focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  filter === f.id ? "bg-ink text-canvas" : "bg-raised text-muted hover:text-ink"
                }`}
              >
                {f.label} <span className="opacity-60">{games.filter(f.test).length}</span>
              </button>
            ))}
          </div>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as Sort)}
            aria-label="Ordenar"
            className="rounded-md border border-line bg-surface px-2 py-2 text-sm"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {library.isError && <p className="text-danger">{library.error.message}</p>}
        {library.isPending && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-5">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="aspect-[2/3] animate-pulse rounded-md bg-surface" />
            ))}
          </div>
        )}
        {library.data && visible.length === 0 && (
          <p className="rounded-md border border-dashed border-line py-12 text-center text-sm text-muted">
            {games.length === 0
              ? "Aún no se ha leído la biblioteca. Pulsa «Buscar actualizaciones»."
              : "Ningún juego coincide."}
          </p>
        )}
        <div key={`${filter}-${sort}`} className="stagger grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-6">
          {visible.map((game) => (
            <GameTile
              key={game.app_id ?? game.name}
              game={game}
              percent={percentOf(game)}
              onOpen={() => setOpenId(`${game.app_id ?? game.name}`)}
            />
          ))}
        </div>
        <p className="text-xs text-muted">
          Los juegos que añadas a tu cuenta en el PC aparecen aquí en la siguiente comprobación (cada{" "}
          {status?.settings.interval_minutes ?? 60} min) o al pulsar «Buscar actualizaciones».
        </p>
      </section>

      {open && <GameSheet game={open} percent={percentOf(open)} onClose={() => setOpenId(null)} />}
    </div>
  );
}
