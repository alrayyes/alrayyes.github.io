// The Tailwind classes the repo report pages share between its cards. Whole
// class names, so Tailwind finds them when it scans the source.

export const cellColour = {
  green: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  amber: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  red: "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
} as const;
export const scoreBadge =
  "inline-block min-w-12 rounded px-2 py-0.5 text-center font-mono tabular-nums";
export const pageLink =
  "inline-flex min-h-9 items-center font-mono break-all text-accent underline underline-offset-2 hover:text-accent-hover dark:text-accent-dark";
