import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  /** Turns the number red, for things that need attention (e.g. overdue tasks) */
  alert?: boolean;
}

export function StatCard({ label, value, icon: Icon, alert = false }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className={cn("text-3xl font-bold", alert && value > 0 && "text-red-600")}>{value}</p>
        </div>
        <div className="rounded-full bg-muted p-3">
          <Icon className={cn("h-5 w-5", alert && value > 0 ? "text-red-600" : "text-muted-foreground")} />
        </div>
      </CardContent>
    </Card>
  );
}