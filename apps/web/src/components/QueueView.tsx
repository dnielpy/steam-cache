"use client";

import { useEffect, useState } from "react";

import { Cover } from "@/components/GameArt";
import { Icon } from "@/components/Icon";
import type { Current, HistoryItem, QueueItem, QueueKind, Status } from "@/lib/api";
import { formatBytes, formatDuration, formatSpeed, formatWhen } from "@/lib/format";
import { useCancel, useCheck, useRemove, useReorder, useSettings, useStatus, useToFront } from "@/lib/hooks";

const STOPPING: Record<string, string> = {
  cancel: "Cancelando…",
  preempt: "Pausando para una actualización…",
  offline: "Se cortó internet: parando para reanudar después…",
  stalled: "Atascada: parando para reintentar…",
};

const PHASES: Record<string, string> = {
  starting: "Arrancando…",
  preparing: "Conectando con Steam y comprobando el juego…",
  downloading: "Descargando",
  scanning: "Leyendo la biblioteca de Steam (no descarga nada)…",
};

/** Seconds until a moment, counting down every second. */
function useCountdown(at: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [at]);
  return at ? Math.max(0, Math.round((new Date(at).getTime() - now) / 1000)) : null;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-raised px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 whitespace-nowrap text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function CurrentTask({ status }: { status: Status }) {
  const cancel = useCancel();
  const current = status.current;
  if (!current) {
    let text = "No se está descargando nada.";
    if (status.worker === "waiting_for_internet") text = "Esperando internet: la cola seguirá sola cuando vuelva.";
    if (status.worker === "blocked") text = "El inicio de sesión de Steam guardado en el servidor ya no funciona.";
    return (
      <section className="rounded-xl border border-line bg-surface p-6">
        <p className="flex items-center gap-3 text-muted">
          <span className={`h-2.5 w-2.5 rounded-full ${status.worker === "idle" ? "bg-muted" : "animate-pulse bg-warn"}`} />
          {text}
        </p>
      </section>
    );
  }
  return <Running current={current} onCancel={() => cancel.mutate()} cancelling={cancel.isPending} />;
}

function Running({ current, onCancel, cancelling }: { current: Current; onCancel: () => void; cancelling: boolean }) {
  const progress = current.progress;
  const game = progress?.current;
  const speed = progress?.speed;
  const percent = game?.percent ?? null;
  const scan = current.kind === "scan";
  return (
    <section className="view-enter flex flex-col gap-5 overflow-hidden rounded-xl border border-line bg-surface p-5 md:flex-row md:p-6">
      {!scan && (
        <div className="w-28 shrink-0 self-start overflow-hidden rounded-md shadow-lg max-md:hidden md:w-36">
          <div className="aspect-[2/3]">
            <Cover art={current.art} name={current.name} />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span
              className={`rounded-sm px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                current.kind === "update" ? "bg-warn text-black" : scan ? "bg-info text-black" : "bg-accent text-white"
              }`}
            >
              {current.kind === "update" ? "Actualización" : scan ? "Comprobación" : "Descarga"}
            </span>
            <h2 className="mt-2 truncate font-display text-2xl font-semibold">{current.name}</h2>
            <p className="mt-1 text-sm text-muted">
              {current.stopping ? STOPPING[current.stopping] : PHASES[progress?.phase ?? "starting"]}
            </p>
          </div>
          {!scan && (
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelling || current.stopping !== null}
              className="rounded-md px-4 py-2 text-sm font-medium text-danger ring-1 ring-danger/40 hover:bg-danger/10 disabled:opacity-50"
            >
              Cancelar
            </button>
          )}
        </div>
        {!scan && (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-muted tabular-nums">
                {game ? `${formatBytes(game.downloaded_bytes)} de ${formatBytes(game.total_bytes)}` : "Calculando el tamaño…"}
              </span>
              <span className="font-display text-3xl font-semibold tabular-nums">
                {percent !== null ? `${percent.toFixed(1)}%` : "…"}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-raised">
              <div
                className="bar-active h-full rounded-full bg-accent-bright transition-[width] duration-700"
                style={{ width: `${percent ?? 0}%` }}
              />
            </div>
          </div>
        )}
        {speed && (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="Velocidad" value={formatSpeed(speed.now_bytes_per_second)} />
            <Stat label="Media" value={formatSpeed(speed.average_bytes_per_second)} />
            <Stat label="Tiempo restante" value={formatDuration(speed.eta_seconds)} />
          </dl>
        )}
      </div>
    </section>
  );
}

const ITEM_STATUS: Record<string, string> = {
  queued: "En cola",
  paused_for_update: "En pausa por una actualización",
  retrying: "Reintentando",
};

function Row({
  item,
  index,
  onDragStart,
  onDrop,
  dragging,
}: {
  item: QueueItem;
  index: number;
  onDragStart: (index: number) => void;
  onDrop: (index: number) => void;
  dragging: boolean;
}) {
  const remove = useRemove();
  const toFront = useToFront();
  const retryIn = useCountdown(item.status === "retrying" ? item.retry_at : null);
  return (
    <li
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={() => onDrop(index)}
      className={`group flex items-center gap-3 rounded-md bg-surface px-2 py-2 ring-1 ring-line transition ${
        dragging ? "opacity-40" : "hover:ring-accent-bright/60"
      }`}
    >
      <span className="cursor-grab text-muted active:cursor-grabbing" title="Arrastra para reordenar">
        <Icon name="grip" className="h-5 w-5" />
      </span>
      <span className="w-7 text-center text-sm text-muted tabular-nums">{index + 1}</span>
      <div className="h-[52px] w-[35px] shrink-0 overflow-hidden rounded-sm">
        <Cover art={item.art} name={item.name} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.name}</p>
        <p className="truncate text-xs text-muted">
          {item.status === "retrying" && retryIn !== null
            ? `Reintento ${item.attempt} en ${formatDuration(retryIn)}`
            : ITEM_STATUS[item.status]}
          {item.reached > 0 ? ` · ${formatBytes(item.reached)} ya en caché` : ""}
          {item.reason ? ` · ${item.reason}` : ""}
        </p>
      </div>
      {index > 0 && (
        <button
          type="button"
          onClick={() => toFront.mutate(item.id)}
          title="Poner primero"
          aria-label={`Poner ${item.name} primero`}
          className="rounded-md p-2 text-muted hover:bg-raised hover:text-ink"
        >
          <Icon name="up" className="h-4 w-4" />
        </button>
      )}
      <button
        type="button"
        onClick={() => remove.mutate(item.id)}
        title="Quitar de la cola"
        aria-label={`Quitar ${item.name} de la cola`}
        className="rounded-md p-2 text-muted hover:bg-danger/10 hover:text-danger"
      >
        <Icon name="close" className="h-4 w-4" />
      </button>
    </li>
  );
}

function QueueList({ kind, title, hint, items }: { kind: QueueKind; title: string; hint: string; items: QueueItem[] }) {
  const reorder = useReorder();
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  function drop(to: number) {
    if (dragFrom === null || dragFrom === to) return setDragFrom(null);
    const ids = items.map((item) => item.id);
    const [moved] = ids.splice(dragFrom, 1);
    ids.splice(to, 0, moved);
    setDragFrom(null);
    reorder.mutate({ kind, ids });
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">
          {title} <span className="text-base font-normal text-muted">{items.length}</span>
        </h2>
        <span className="text-xs text-muted">{hint}</span>
      </div>
      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-line py-6 text-center text-sm text-muted">Vacía</p>
      ) : (
        <ol className="flex flex-col gap-2" onDragEnd={() => setDragFrom(null)}>
          {items.map((item, index) => (
            <Row
              key={item.id}
              item={item}
              index={index}
              dragging={dragFrom === index}
              onDragStart={setDragFrom}
              onDrop={drop}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

const RESULTS: Record<string, { text: string; className: string }> = {
  done: { text: "Descargado", className: "text-accent-bright" },
  up_to_date: { text: "Ya estaba al día", className: "text-accent-bright" },
  unavailable: { text: "Nada para Windows", className: "text-muted" },
  cancelled: { text: "Cancelado", className: "text-warn" },
  failed: { text: "Falló", className: "text-danger" },
};

function History({ items }: { items: HistoryItem[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-semibold">Historial reciente</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted">Todavía no ha terminado ninguna descarga.</p>
      ) : (
        <ul className="divide-y divide-line rounded-md bg-surface ring-1 ring-line">
          {items.map((item) => {
            const result = RESULTS[item.result] ?? { text: item.result, className: "text-muted" };
            return (
              <li key={`${item.id}-${item.finished_at}`} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <div className="h-9 w-6 shrink-0 overflow-hidden rounded-sm">
                  <Cover art={item.art} name={item.name} />
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{item.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {item.kind === "update" ? "Actualización" : "Descarga"} · {formatWhen(item.finished_at)}
                    {item.duration_seconds !== null ? ` · ${formatDuration(item.duration_seconds)}` : ""}
                    {item.bytes ? ` · ${formatBytes(item.bytes)}` : ""}
                    {item.reason ? ` · ${item.reason}` : ""}
                  </span>
                </span>
                <span className={`shrink-0 text-xs font-medium ${result.className}`}>{result.text}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const INTERVALS = [15, 30, 60, 120, 240, 360, 720, 1440];

function AutoUpdate({ status }: { status: Status }) {
  const settings = useSettings();
  const check = useCheck();
  const last = status.last_check;
  const label = (m: number) => (m < 60 ? `${m} min` : m === 60 ? "1 hora" : `${m / 60} horas`);
  const result: Record<string, string> = {
    up_to_date: "todo al día",
    updates_found: `${last?.updates.length ?? 0} actualizaciones encontradas`,
    failed: "falló",
    login_failed: "el inicio de sesión de Steam caducó",
  };
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl bg-surface px-5 py-4 ring-1 ring-line">
      <label className="inline-flex cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          role="switch"
          checked={status.settings.auto_update}
          onChange={() => settings.mutate({ auto_update: !status.settings.auto_update })}
          className="h-4 w-4 accent-[#3fbf3f]"
        />
        Actualizar solos los juegos en caché
      </label>
      <label className="inline-flex items-center gap-2 text-sm text-muted">
        cada
        <select
          value={status.settings.interval_minutes}
          onChange={(event) => settings.mutate({ interval_minutes: Number(event.target.value) })}
          className="rounded-md border border-line bg-raised px-2 py-1 text-ink"
        >
          {(INTERVALS.includes(status.settings.interval_minutes)
            ? INTERVALS
            : [...INTERVALS, status.settings.interval_minutes]
          ).map((m) => (
            <option key={m} value={m}>
              {label(m)}
            </option>
          ))}
        </select>
      </label>
      <span className="text-sm text-muted">
        Última: {last ? `${formatWhen(last.at)}, ${result[last.result] ?? last.result}` : "nunca"} · Próxima:{" "}
        {status.next_check_at ? formatWhen(status.next_check_at) : "—"}
      </span>
      <button
        type="button"
        onClick={() => check.mutate()}
        disabled={check.isPending || status.current?.kind === "scan"}
        className="ml-auto inline-flex items-center gap-2 rounded-md bg-raised px-4 py-2 text-sm font-medium hover:bg-line disabled:opacity-50"
      >
        <Icon name="refresh" className="h-4 w-4" />
        Comprobar ahora
      </button>
    </section>
  );
}

export function QueueView() {
  const { data: status, error } = useStatus();
  if (!status) {
    return error ? (
      <p className="text-danger">{error.message}</p>
    ) : (
      <div className="h-48 animate-pulse rounded-xl bg-surface" />
    );
  }
  const offline = status.internet.online === false;
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Cola de descargas</h1>
        <p className="mt-1 text-sm text-muted">
          Las actualizaciones van primero: si llega una, la descarga en curso se pausa (salvo que le queden menos de 15
          min) y sigue después desde donde iba.
        </p>
      </div>
      {!status.active && (
        <p className="rounded-md bg-warn/10 px-4 py-3 text-sm text-warn ring-1 ring-warn/30">
          Las colas están desactivadas en el servidor (ENGINE_ACTIVE=false).
        </p>
      )}
      {offline && (
        <p className="flex items-center gap-2 rounded-md bg-warn/10 px-4 py-3 text-sm text-warn ring-1 ring-warn/30">
          <Icon name="wifiOff" className="h-4 w-4" />
          Sin internet
          {status.internet.break_at ? ` (se corta en ${status.internet.break_at})` : ""}: las descargas siguen solas cuando vuelva.
        </p>
      )}
      {!status.service.up && (
        <p className="rounded-md bg-danger/10 px-4 py-3 text-sm text-danger ring-1 ring-danger/30">
          La caché no está funcionando{status.service.detail ? `: ${status.service.detail}` : ""}.
        </p>
      )}
      <CurrentTask status={status} />
      <AutoUpdate status={status} />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <QueueList kind="updates" title="Actualizaciones" hint="Van antes que los juegos" items={status.updates} />
        <QueueList kind="games" title="Juegos" hint="Arrastra para cambiar el orden" items={status.games} />
      </div>
      <History items={status.history} />
    </div>
  );
}
