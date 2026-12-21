import { createFileRoute, Link } from "@tanstack/react-router";
import { KeyRound, Lock, ShieldCheck, Server } from "lucide-react";
import { PublicLayout } from "@/components/layouts/public-layout";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security — OpportuneAI" },
      {
        name: "description",
        content:
          "How OpportuneAI protects user data with Auth0 JWKS verification, Cloudflare R2 private storage, prompt-injection sandboxing, and isolated container networking.",
      },
    ],
  }),
  component: () => (
    <PublicLayout>
      <SecurityPage />
    </PublicLayout>
  ),
});

function SecurityPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-12 sm:py-16">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">
        <ShieldCheck className="size-3.5 text-brand" />
        <span>Security Architecture</span>
      </div>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
        Security at OpportuneAI
      </h1>
      <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
        Security is built into every layer of OpportuneAI—from stateless JWT verification and
        private object storage to LLM prompt-injection isolation.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border bg-card p-6">
          <KeyRound className="size-5 text-brand mb-3" />
          <h2 className="text-base font-semibold text-foreground">
            Stateless Auth0 JWKS &amp; RBAC
          </h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Every protected <code className="text-xs font-mono">/api/*</code> route validates Bearer
            JWTs against cached Auth0 JWKS keys, enforces email verification on login, and gates
            administrative controls behind strict role and email-allowlist guards.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <Lock className="size-5 text-brand mb-3" />
          <h2 className="text-base font-semibold text-foreground">
            Private Resume Storage (Cloudflare R2)
          </h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Uploaded resumes are never placed in public buckets. Files are archived privately in
            Cloudflare R2 and served exclusively through time-limited pre-signed URLs scoped to the
            authenticated owner.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <ShieldCheck className="size-5 text-brand mb-3" />
          <h2 className="text-base font-semibold text-foreground">
            LLM Prompt-Injection Sandboxing
          </h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            External job descriptions, resumes, and custom notes passed to our Resume Tailor and
            Cold Outreach agents are wrapped in explicit{" "}
            <code className="text-xs font-mono">&lt;untrusted_*&gt;</code> XML boundaries so
            untrusted content cannot override system instructions.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <Server className="size-5 text-brand mb-3" />
          <h2 className="text-base font-semibold text-foreground">
            Isolated Network &amp; Unprivileged Containers
          </h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Production services run as non-root users inside an isolated internal Docker bridge
            network behind Nginx ingress, keeping Redis, FastAPI, and RQ workers unreachable from
            the public internet.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-2xl border border-border bg-surface/50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Want to inspect our architecture or report a security issue? Check our open-source
          repository or system design docs.
        </p>
        <Link
          to="/documentation/$slug"
          params={{ slug: "opportuneai-system-design" }}
          className="text-sm font-medium text-brand hover:underline shrink-0"
        >
          Read System Design →
        </Link>
      </div>
    </div>
  );
}
