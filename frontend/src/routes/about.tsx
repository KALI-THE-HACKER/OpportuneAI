import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Cpu, Github, ShieldCheck, Sparkles, Target } from "lucide-react";
import { PublicLayout } from "@/components/layouts/public-layout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — OpportuneAI" },
      {
        name: "description",
        content:
          "Learn why we built OpportuneAI, our open-source engineering principles, and how our AI career copilot helps candidates go from discovery to direct outreach.",
      },
    ],
  }),
  component: () => (
    <PublicLayout>
      <AboutPage />
    </PublicLayout>
  ),
});

function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-12 sm:py-16">
      {/* Hero */}
      <section className="max-w-3xl mb-14">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">
          <Sparkles className="size-3.5 text-brand" />
          <span>About OpportuneAI</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground leading-tight">
          Built to Turn Job Searching from Guesswork into Precision
        </h1>
        <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed">
          Modern job hunting is broken: candidates spend hours hopping between LinkedIn, Naukri,
          Wellfound, and RemoteOK, tweaking resumes by hand, and sending applications into ATS
          black holes without ever reaching the people actually hiring.
        </p>
        <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
          <strong>OpportuneAI</strong> (by{" "}
          <span className="font-medium text-foreground">LUCKYLINUX</span>) brings the entire
          workflow into one open-source AI career copilot—combining semantic job matching,
          truthful per-job resume tailoring, DNS MX-verified founder and recruiter discovery, and
          ready-to-send outreach.
        </p>
      </section>

      {/* Core Principles */}
      <section className="mb-16">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground mb-6">
          What We Stand For
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-border bg-card p-6">
            <Target className="size-5 text-brand mb-3" />
            <h3 className="text-base font-semibold text-foreground">Signal Over Noise</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Our two-stage hybrid engine pairs 768-dimensional semantic vectors with deterministic
              5-axis scoring so you see roles that genuinely fit your skills, seniority, and
              location preferences.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <ShieldCheck className="size-5 text-brand mb-3" />
            <h3 className="text-base font-semibold text-foreground">Strict Truthfulness &amp; Privacy</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Tailored resumes never fabricate employers, dates, or metrics. Uploaded resumes are
              stored privately in Cloudflare R2, and untrusted inputs are isolated with explicit
              prompt-injection boundaries.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <Cpu className="size-5 text-brand mb-3" />
            <h3 className="text-base font-semibold text-foreground">Open-Source Engineering</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              From FastAPI + Redis RQ workers to TanStack Start + React 19, our architecture is
              open, inspectable, and documented in depth so anyone can learn from or self-host it.
            </p>
          </div>
        </div>
      </section>

      {/* Stack Snapshot */}
      <section className="rounded-2xl border border-border bg-surface/50 p-6 sm:p-8 mb-14">
        <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-3">
          How OpportuneAI Works Under the Hood
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
          OpportuneAI is powered by Python 3.11+ (FastAPI, Async SQLAlchemy, PostgreSQL +{" "}
          <code className="text-xs font-mono px-1.5 py-0.5 rounded bg-background border border-border">
            pgvector
          </code>
          , Redis RQ workers, and Google Gemini 2.5 Flash) paired with a React 19 / TanStack Start
          frontend and Auth0 RBAC.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/documentation"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand text-brand-foreground text-sm font-medium hover:bg-brand/90 transition-colors"
          >
            <BookOpen className="size-4" />
            <span>Read Technical Documentation</span>
          </Link>
          <a
            href="https://github.com/KALI-THE-HACKER/OpportuneAI"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-background text-sm font-medium text-foreground hover:bg-surface transition-colors"
          >
            <Github className="size-4" />
            <span>View on GitHub</span>
          </a>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Ready to accelerate your job search?
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload your resume, get ranked matches, and start reaching out directly.
          </p>
        </div>
        <Link
          to="/auth/sign-up"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand text-brand-foreground text-sm font-medium hover:bg-brand/90 transition-colors shrink-0 w-fit"
        >
          <span>Get Started</span>
          <ArrowRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
