/** The engine's API (apps/engine/engine.py), under /api: Caddy sends it to the engine on the host. */

export type Art = { cover: string; cover_2x: string; header: string; hero: string; logo: string };

export type QueueKind = "updates" | "games";

export type QueueItem = {
  id: string;
  app_id: number;
  name: string;
  kind: "update" | "game";
  /** queued, paused_for_update (interrupted by an update), retrying (after a failure) */
  status: "queued" | "paused_for_update" | "retrying";
  added_at: string;
  attempt: number;
  retry_at: string | null;
  reason: string | null;
  /** Bytes it had downloaded before it was interrupted. */
  reached: number;
  art?: Art | null;
};

export type Progress = {
  mode: "download" | "scan";
  phase: "starting" | "preparing" | "downloading" | "scanning";
  current: {
    name: string;
    app_id: number | null;
    started_at: string | null;
    total_bytes: number | null;
    downloaded_bytes: number;
    percent: number | null;
    chunks: number | null;
  } | null;
  speed: { now_bytes_per_second: number; average_bytes_per_second: number; eta_seconds: number | null } | null;
};

export type Current = {
  id: string;
  app_id: number | null;
  name: string;
  kind: "update" | "game" | "scan";
  status?: string;
  started_at: string;
  /** Why it is being stopped: cancel, preempt (an update), offline, stalled. */
  stopping: string | null;
  reached?: number;
  progress: Progress | null;
  art?: Art | null;
};

export type HistoryItem = {
  id: string;
  app_id: number | null;
  name: string;
  kind: "update" | "game";
  /** done, up_to_date, unavailable, cancelled, failed */
  result: string;
  bytes: number | null;
  started_at: string | null;
  finished_at: string;
  duration_seconds: number | null;
  reason: string | null;
  art?: Art | null;
};

export type Status = {
  active: boolean;
  worker: "idle" | "downloading" | "scanning" | "waiting_for_internet" | "blocked";
  current: Current | null;
  updates: QueueItem[];
  games: QueueItem[];
  history: HistoryItem[];
  settings: { auto_update: boolean; interval_minutes: number };
  last_check: { at: string; result: string; updates: string[]; error: string | null } | null;
  next_check_at: string | null;
  blocked: string | null;
  internet: { online: boolean | null; checked_at: string | null; break_at: string | null };
  cache: {
    bytes: number | null;
    measuring: boolean;
    limit_bytes: number | null;
    disk: { total: number; used: number; free: number } | null;
  };
  logged_in: boolean;
  service: { up: boolean; detail: string | null };
};

export type GameState = "up_to_date" | "needs_download" | "unavailable" | "downloaded" | "unknown";

export type Game = {
  app_id: number | null;
  name: string;
  bytes: number | null;
  state: GameState;
  last_downloaded_at: string | null;
  art: Art | null;
  queue: { where: "current" | QueueKind; id: string; kind: string; status?: string } | null;
};

export type Library = {
  scanned_at: string | null;
  scanning: boolean;
  apps: Game[];
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor");
  }
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = (json as { detail?: unknown } | null)?.detail;
    throw new ApiError(response.status, typeof detail === "string" ? detail : `El servidor respondió ${response.status}`);
  }
  return json as T;
}

export const keys = {
  status: ["status"] as const,
  library: ["library"] as const,
};
