"use client";

import { useState } from "react";

import type { Art } from "@/lib/api";
import { nameHue } from "@/lib/format";

/** While no art loads: a color field from the name, with the name set in type (as Orus does). */
function Placeholder({ name, large }: { name: string; large: boolean }) {
  const hue = nameHue(name);
  return (
    <div
      className="absolute inset-0 flex items-end p-3"
      style={{ background: `linear-gradient(160deg, hsl(${hue} 38% 30%) 0%, hsl(${(hue + 50) % 360} 45% 12%) 100%)` }}
    >
      <span className={`font-display font-semibold leading-tight text-white/90 ${large ? "text-4xl" : "line-clamp-4 text-lg"}`}>
        {name}
      </span>
    </div>
  );
}

/** Tries each image in order and moves on when one is missing (Steam has no tall cover for some games). */
function Layered({ sources, name, large, fit }: { sources: string[]; name: string; large: boolean; fit: string }) {
  const [failed, setFailed] = useState(0);
  const source = sources[failed];
  return (
    <div className="relative h-full w-full overflow-hidden bg-surface">
      {source ? (
        <img
          key={source}
          src={source}
          alt=""
          draggable={false}
          loading="lazy"
          onError={() => setFailed((value) => value + 1)}
          className={`absolute inset-0 h-full w-full ${fit}`}
        />
      ) : (
        <Placeholder name={name} large={large} />
      )}
    </div>
  );
}

/** The tall box art (2:3): Steam's library cover, else its wide header centred, else the placeholder. */
export function Cover({ art, name, large = false }: { art: Art | null | undefined; name: string; large?: boolean }) {
  return <Layered sources={art ? [art.cover, art.header] : []} name={name} large={large} fit="object-cover" />;
}

/** The wide art: Steam's library hero, else its header. */
export function Banner({ art, name }: { art: Art | null | undefined; name: string }) {
  return <Layered sources={art ? [art.hero, art.header] : []} name={name} large fit="object-cover" />;
}
