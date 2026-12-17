// The Tailwind classes the repo report page shares between its cards. Whole
// class names, so Tailwind finds them when it scans the source.

export const barColour = {
  green: "bg-emerald-600 dark:bg-emerald-400",
  amber: "bg-amber-500 dark:bg-amber-400",
  red: "bg-red-600 dark:bg-red-400",
} as const;
export const ringColour = {
  green: "text-emerald-600 dark:text-emerald-400",
  amber: "text-amber-500 dark:text-amber-400",
  red: "text-red-600 dark:text-red-400",
} as const;
export const ciClass = {
  passing:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  failing:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200",
} as const;
export const card =
  "flex flex-col rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800";
export const primary =
  "mt-auto inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 dark:bg-accent-dark dark:text-slate-900";
export const quietLink =
  "inline-flex min-h-11 items-center gap-1 text-sm text-slate-700 underline underline-offset-2 hover:text-accent dark:text-slate-300 dark:hover:text-accent-dark";
export const proseLink =
  "underline underline-offset-2 hover:text-accent dark:hover:text-accent-dark";
export const cellColour = {
  green: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  amber: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  red: "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
} as const;
export const scoreBadge =
  "inline-block min-w-12 rounded px-2 py-0.5 text-center font-mono tabular-nums";
export const pageLink =
  "inline-flex min-h-9 items-center font-mono break-all text-accent underline underline-offset-2 hover:text-accent-hover dark:text-accent-dark";
