import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONES = [
  "bg-rose-100 text-rose-800 dark:bg-rose-400/20 dark:text-rose-200",
  "bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-400/20 dark:text-violet-200",
  "bg-teal-100 text-teal-800 dark:bg-teal-400/20 dark:text-teal-200",
];

/** Same name = same colour, every time. */
function toneFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

interface PersonBubbleProps {
  name: string;
  avatar?: string;
  className?: string;
}

/** Small round avatar: photo if there is one, otherwise soft-coloured initials. */
export function PersonBubble({ name, avatar, className }: PersonBubbleProps) {
  return (
    <span
      title={name}
      className={cn(
        "inline-grid size-7 shrink-0 select-none place-items-center overflow-hidden rounded-full text-[11px] font-semibold",
        toneFor(name),
        className
      )}
    >
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt={name} className="size-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}