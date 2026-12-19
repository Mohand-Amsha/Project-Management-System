import Link from "next/link";
import { Building2, ChevronRight, CreditCard, User } from "lucide-react";

const SECTIONS = [
  { href: "/settings/profile", title: "Profile", description: "Your name and password.", icon: User },
  {
    href: "/settings/organization",
    title: "Organization",
    description: "Your workspace name and details.",
    icon: Building2,
  },
  { href: "/settings/billing", title: "Billing", description: "Your plan and invoices.", icon: CreditCard },
];

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and workspace.</p>
      </div>

      <ul className="divide-y rounded-lg border bg-card">
        {SECTIONS.map(({ href, title, description, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-4 px-4 py-4 hover:bg-muted/40">
              <div className="rounded-full bg-muted p-2.5">
                <Icon className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}