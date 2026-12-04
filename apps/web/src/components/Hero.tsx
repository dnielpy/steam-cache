"use client";

import { Banner } from "@/components/GameArt";
import type { Game } from "@/lib/api";
import { formatBytes, formatWhen } from "@/lib/format";

/** The featured game on top of the library, over its wide art (Orus's hero, with the slow push-in). */
export function Hero({
  game,
  percent,
  label,
  onOpen,
}: {
  game: Game;
  percent: number | null;
  label: string;
  onOpen: () => void;
}) {
  const facts = [
    game.bytes !== null ? formatBytes(game.bytes) : null,
    game.last_downloaded_at ? `Descargado ${formatWhen(game.last_downloaded_at)}` : null,
  ].filter(Boolean);
  return (
    <section className="view-enter relative h-[300px] overflow-hidden rounded-xl md:h-[400px]">
      <div className="ken-burns absolute inset-0">
        <Banner art={game.art} name={game.name} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <div className="absolute bottom-6 left-6 flex max-w-xl flex-col gap-4 md:bottom-10 md:left-10">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-bright">{label}</span>
        <h1 className="font-display text-3xl font-semibold leading-[1.05] md:text-5xl">{game.name}</h1>
        {facts.length > 0 && (
          <p className="flex gap-5 text-sm text-white/75">
            {facts.map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </p>
        )}
        {percent !== null && (
          <div className="h-1.5 w-72 max-w-full overflow-hidden rounded-full bg-white/20">
            <div className="bar-active h-full rounded-full bg-accent-bright" style={{ width: `${percent}%` }} />
          </div>
        )}
        <div>
          <button
            type="button"
            onClick={onOpen}
            className="rounded-md bg-accent px-8 py-3 font-semibold text-white transition hover:bg-accent-bright hover:text-black"
          >
            Ver ficha
          </button>
        </div>
      </div>
    </section>
  );
}
