import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { PublicLayout } from "@/components/layouts/public-layout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — OpportuneAI" },
      {
        name: "description",
        content:
          "Terms of Service governing the use of OpportuneAI's job discovery, resume tailoring, and outreach features.",
      },
    ],
  }),
  component: () => (
    <PublicLayout>
      <TermsPage />
    </PublicLayout>
  ),
});

function TermsPage() {
  return (
    <article className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">
        <FileText className="size-3.5 text-brand" />
        <span>Terms of Service</span>
      </div>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
        Terms of Service
      </h1>
      <p className="mt-3 text-sm font-mono text-muted-foreground">Last updated: December 2026</p>

      <div className="mt-10 space-y-8 text-sm sm:text-base text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using OpportuneAI, you agree to be bound by these Terms of Service and
            our{" "}
            <Link to="/privacy" className="text-brand hover:underline font-medium">
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            2. User Responsibility for AI Outputs
          </h2>
          <p>
            OpportuneAI provides AI-assisted job matching, tailored resume drafts, discovered
            company contacts, and cold outreach templates. You are solely responsible for reviewing,
            verifying, and approving any generated resume or email before submitting an application
            or contacting a recipient.
          </p>
        </section>

        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            3. Acceptable Use
          </h2>
          <p>
            You agree to use OpportuneAI strictly for lawful personal job discovery and career
            outreach. You must not use the platform to send unsolicited bulk spam, attempt
            unauthorized access to admin endpoints, or interfere with service availability.
          </p>
        </section>

        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            4. Third-Party Listings &amp; Open Source
          </h2>
          <p>
            Job listings aggregated from external platforms remain the property of their respective
            publishers, and OpportuneAI does not guarantee listing availability or hiring outcomes.
            OpportuneAI is provided &ldquo;as is&rdquo; without warranties of any kind.
          </p>
        </section>
      </div>
    </article>
  );
}
