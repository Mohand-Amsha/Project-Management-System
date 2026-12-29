"use client";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { MobileNav } from "@/components/layout/MobileNav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { LogOut, User as UserIcon } from "lucide-react";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { CommandTrigger } from "@/components/command/CommandTrigger";

export function Topbar() {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 border-b bg-card flex items-center justify-between gap-2 px-4 md:px-6">
      <div className="flex flex-1 items-center">
        <MobileNav />
      </div>
      <div className="flex items-center gap-2 md:gap-4">
        <div className="flex items-center gap-2 md:gap-4">
          <CommandTrigger />
          <div className="flex items-center gap-2 text-sm">
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <UserIcon className="h-4 w-4 text-primary" />
          </div>
          <span className="font-medium hidden md:inline-block">
            {user?.name}
          </span>
        </div>
        <NotificationBell />
        <ThemeToggle />
        <Button variant="ghost" size="icon" onClick={logout} title="Logout">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}