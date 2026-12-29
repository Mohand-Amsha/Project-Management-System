"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { MagneticButton } from "./MagneticButton";
import { cn } from "@/lib/utils";

/**
 * Shows "Log in / Sign up" to visitors and "Open dashboard" to people who are already signed in.
 * `large` is used for the big buttons in the hero and the closing banner.
 */
export function AuthButtons({ large = false }: { large?: boolean }) {
  const { isAuthenticated, isLoading } = useAuth();
  const size = large ? "lg" : "default";

  // While we check the saved login, keep the space so the page doesn't jump
  if (isLoading) return <div className={large ? "h-9" : "h-8"} aria-hidden="true" />;
  if (isAuthenticated) {
    const open = (
      <Link href="/dashboard" className={cn(buttonVariants({ size }))}>
        Open dashboard <ArrowRight className="h-4 w-4" />
      </Link>
    );
    return large ? <MagneticButton>{open}</MagneticButton> : open;
  }

  return (
    <div className="flex items-center gap-2">
      <Link href="/login" className={cn(buttonVariants({ variant: "outline", size }))}>
        Log in
      </Link>
      {large ? (
        <MagneticButton>
          <Link href="/register" className={cn(buttonVariants({ size }))}>
            Sign up free
          </Link>
        </MagneticButton>
      ) : (
        <Link href="/register" className={cn(buttonVariants({ size }))}>
          Sign up free
        </Link>
      )}
    </div>
  );
}