"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ComponentProps, PointerEvent } from "react";

import { cn } from "@/lib/utils";
import { announceCue, cueFor, fireRipple } from "./auth-motion";

interface AuthTransitionLinkProps extends Omit<ComponentProps<typeof Link>, "href" | "prefetch"> {
  href: "/login" | "/register" | "/forgot-password";
  /** Small arrow that nudges on hover. */
  arrow?: "forward" | "back";
}

/**
 * A link between auth screens. On press it tells the next screen which way
 * it is arriving from, and drops a soft ripple at the pointer. Navigation
 * itself is never delayed.
 */
export function AuthTransitionLink({
  href,
  arrow,
  className,
  children,
  onPointerDown,
  onClick,
  ...rest
}: AuthTransitionLinkProps) {
  const pathname = usePathname();
  const router = useRouter();

  const announce = (x: number, y: number) => {
    announceCue(href, cueFor(pathname, href));
    fireRipple(x, y);
  };

  const handlePointerDown = (e: PointerEvent<HTMLAnchorElement>) => {
    announce(e.clientX, e.clientY);
    onPointerDown?.(e);
  };

  // Keyboard activation has no pointer position: use the centre of the link.
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.detail === 0) {
      const r = e.currentTarget.getBoundingClientRect();
      announce(r.left + r.width / 2, r.top + r.height / 2);
    }
    onClick?.(e);
  };

  const warm = () => router.prefetch(href);

  return (
    <Link
      href={href}
      prefetch
      onPointerEnter={warm}
      onFocus={warm}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={cn(
        "auth-link group/link inline-flex items-center gap-1 rounded-sm font-medium",
        "transition-transform duration-150 active:scale-[.96] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--auth-accent)]",
        className
      )}
      {...rest}
    >
      {arrow === "back" && (
        <ArrowLeft
          aria-hidden
          className="size-3.5 transition-transform duration-200 group-hover/link:-translate-x-0.5"
        />
      )}
      <span className="auth-link-text">{children}</span>
      {arrow === "forward" && (
        <ArrowRight
          aria-hidden
          className="size-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5"
        />
      )}
    </Link>
  );
}