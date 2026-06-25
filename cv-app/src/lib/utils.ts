import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPeriod(
  yearFrom?: number | null,
  yearTo?: number | null,
  monthFrom?: number | null,
  monthTo?: number | null
): string {
  if (!yearFrom) return ""
  const from = monthFrom ? `${monthFrom}/${yearFrom}` : `${yearFrom}`
  const to = yearTo
    ? monthTo
      ? `${monthTo}/${yearTo}`
      : `${yearTo}`
    : "nå"
  return `${from} – ${to}`
}
