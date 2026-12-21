import { Link } from "@tanstack/react-router";

export const OPPORTUNE_LOGO_URL =
  "https://cdn.luckylinux.dev/opportuneai-assets/OpportuneAI-logo.png";

export function Logo({ to = "/", className = "" }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center group ${className}`}>
      <img
        src={OPPORTUNE_LOGO_URL}
        alt="OpportuneAI"
        className="h-7 w-auto dark:hidden"
      />
      <img
        src={OPPORTUNE_LOGO_URL}
        alt="OpportuneAI"
        className="h-7 w-auto hidden dark:block"
      />
      <span className="font-semibold tracking-tight text-foreground text-sm">
        Opportune<span className="text-blue-500">AI</span>
      </span>
    </Link>
  );
}
