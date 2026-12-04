const PATHS = {
  library: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.8-1 3 15.4-3.8 1z",
  queue: "M12 3v12m0 0-4-4m4 4 4-4M5 19h14",
  search: "m21 21-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z",
  refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  close: "M6 6l12 12M18 6 6 18",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  up: "m6 15 6-6 6 6",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  wifiOff: "M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M12 20h.01M5 12.6a10 10 0 0 1 5.2-2.5M19 12.6a10 10 0 0 0-2-1.5M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-11-3.8",
  download: "M12 3v12m0 0-4-4m4 4 4-4M4 19h16",
  pause: "M8 5v14M16 5v14",
  check: "m5 12 5 5L20 7",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
