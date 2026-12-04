"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, keys, type Library, type QueueItem, type QueueKind, type Status } from "@/lib/api";

/** The engine's state: every 2.5 s while something runs or waits, every 10 s otherwise. */
export function useStatus() {
  return useQuery({
    queryKey: keys.status,
    queryFn: () => api<Status>("/status"),
    refetchInterval: (query) => {
      const data = query.state.data;
      return data && (data.current || data.updates.length || data.games.length) ? 2_500 : 10_000;
    },
  });
}

export function useLibrary() {
  return useQuery({
    queryKey: keys.library,
    queryFn: () => api<Library>("/library"),
    refetchInterval: (query) => (query.state.data?.scanning ? 5_000 : 20_000),
  });
}

/** A change to the queues: everything is read again after it. */
function useAction<T>(run: (input: T) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () => {
      client.invalidateQueries({ queryKey: keys.status });
      client.invalidateQueries({ queryKey: keys.library });
    },
  });
}

export function useEnqueue() {
  return useAction(({ kind, appId, front }: { kind: QueueKind; appId: number; front?: boolean }) =>
    api<QueueItem>(`/queue/${kind}`, "POST", { app_id: appId, front: Boolean(front) }),
  );
}

export function useRemove() {
  return useAction((id: string) => api(`/queue/items/${id}`, "DELETE"));
}

export function useToFront() {
  return useAction((id: string) => api(`/queue/items/${id}/front`, "POST"));
}

export function useReorder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, ids }: { kind: QueueKind; ids: string[] }) => api(`/queue/${kind}`, "PUT", { ids }),
    // The new order shows at once, before the engine answers
    onMutate: ({ kind, ids }) => {
      const status = client.getQueryData<Status>(keys.status);
      if (!status) return;
      const byId = new Map(status[kind].map((item) => [item.id, item]));
      const ordered = ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
      client.setQueryData<Status>(keys.status, { ...status, [kind]: ordered });
    },
    onSettled: () => client.invalidateQueries({ queryKey: keys.status }),
  });
}

export function useCancel() {
  return useAction(() => api("/current/cancel", "POST"));
}

export function useCheck() {
  return useAction(() => api("/library/check", "POST"));
}

export function useSettings() {
  return useAction((settings: { auto_update?: boolean; interval_minutes?: number }) => api("/settings", "PUT", settings));
}
