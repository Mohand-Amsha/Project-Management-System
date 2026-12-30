const RULES = [
  (v: string) => v.length >= 8,
  (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v),
  (v: string) => /\d/.test(v),
  (v: string) => /[^A-Za-z0-9]/.test(v),
];

/** 0–4: how many of the four rules the password meets (length, mixed case, a number, a symbol). */
export function passwordScore(value: string): number {
  return RULES.filter((rule) => rule(value)).length;
}

export const STRENGTH_LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"] as const;