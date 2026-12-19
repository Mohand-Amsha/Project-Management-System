"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActiveRoute, navItems } from "@/components/layout/nav";
import { cn } from "@/lib/utils";

/** Fixed sidebar for tablets and desktops. On phones the MobileNav drawer is used instead. */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-card md:flex">
      <div className="h-16 flex items-center px-6 border-b">
        <Link href="/dashboard" className="font-bold text-xl tracking-tight">
          ProjectFlow
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
              isActiveRoute(pathname, item.href)
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.name}
          </Link>
        ))}
      </nav>
    </aside>
  );
}