export type LinkKind = "design" | "repo" | "staging" | "docs" | "generic";

/**
 * Turns what a person pasted into a web address, or null if it is not one.
 * "figma.com/file/x" becomes "https://figma.com/file/x". Anything with another
 * scheme (javascript:, mailto:, ftp:) is refused.
 */
export function normalizeUrl(raw: string): string | null {
  const text = raw.trim();
  if (!text || /\s/.test(text)) return null;

  let candidate = text;
  if (!/^https?:\/\//i.test(text)) {
    // "localhost:3000" is a host and port, "javascript:x" is a scheme
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text)) return null;
    candidate = `https://${text}`;
  }

  try {
    const url = new URL(candidate);
    const host = url.hostname;
    if (!host.includes(".") && host !== "localhost") return null;
    return candidate;
  } catch {
    return null;
  }
}

/** Website name to show when no label was typed: "https://www.figma.com/x" -> "figma.com" */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const DESIGN = /figma|sketch|zeplin|framer|canva|invision|miro/;
const REPO = /github|gitlab|bitbucket|codeberg/;
const STAGING = /stag|preview|vercel\.app|netlify\.app|pages\.dev|herokuapp|\bqa\b|\bdev\b|localhost/;
const DOCS = /notion|confluence|gitbook|docs\.google|drive\.google|dropbox|coda\.io|readme\.io|\bdocs?\b|wiki/;

/** Picks an icon family from the address and label. */
export function linkKind(url: string, label = ""): LinkKind {
  const text = `${hostOf(url)} ${label}`.toLowerCase();
  if (DESIGN.test(text)) return "design";
  if (REPO.test(text)) return "repo";
  if (STAGING.test(text)) return "staging";
  if (DOCS.test(text)) return "docs";
  return "generic";
}