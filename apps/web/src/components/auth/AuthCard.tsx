import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
  /** Secondary links under the form. */
  footer?: ReactNode;
}

/** Heading + body + footer layout inside the shell's glass card. */
export function AuthCard({ title, description, icon: Icon, children, footer }: AuthCardProps) {
  return (
    <section className="px-6 pb-6 pt-6 sm:px-8 sm:pb-8">
      <header className="mb-6">
        {Icon && (
          <span className="auth-icon-tile mb-4 grid size-11 place-items-center rounded-xl">
            <Icon className="size-5" aria-hidden />
          </span>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
      </header>
      {children}
      {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
    </section>
  );
}