import { createFileRoute, Link } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import { PublicLayout } from "@/components/layouts/public-layout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — OpportuneAI" },
      {
        name: "description",
        content:
          "How OpportuneAI handles your profile data, uploaded resumes, AI processing, and private Cloudflare R2 storage.",
      },
    ],
  }),
  component: () => (
    <PublicLayout>
      <PrivacyPage />
    </PublicLayout>
  ),
});

function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">
        <Shield className="size-3.5 text-brand" />
        <span>Privacy Policy</span>
      </div>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm font-mono text-muted-foreground">Last updated: December 2026</p>

      <div className="mt-10 space-y-8 text-sm sm:text-base text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            1. Information We Collect
          </h2>
          <p>
            When you sign up for OpportuneAI via Auth0 (email/password or Google, GitHub, or
            LinkedIn OAuth), we sync your basic identity details (name, email, and Auth0 subject ID)
            along with the career preferences you provide—such as skills, preferred roles, target
            locations, work modes, and experience level.
          </p>
        </section>

        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            2. Resume Storage &amp; Deletion
          </h2>
          <p>
            Resumes you upload (PDF, DOCX, or TXT) are stored privately in Cloudflare R2 and
            accessed only via short-lived, pre-signed download URLs generated for your authenticated
            session. You can delete your resume at any time from the Resume page, which removes the
            stored object and clears your parsed resume skills and preference vector.
          </p>
        </section>

        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            3. AI Processing &amp; Matching
          </h2>
          <p>
            OpportuneAI processes your profile and resume text using configured LLM and embedding
            models (such as Google Gemini) solely to extract skills, compute job match scores,
            tailor resumes, and draft cold outreach emails on your behalf. We do not sell your
            personal information or resume data to third parties.
          </p>
        </section>

        <section>
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
            4. Activity &amp; Cache Data
          </h2>
          <p>
            Saved jobs, application status updates, and notification history are stored in
            PostgreSQL. Ranked feed IDs and applied-job exclusion sets are cached temporarily in
            Redis to keep your feed fast and up to date.
          </p>
        </section>

        <section className="pt-4 border-t border-border">
          <p className="text-sm">
            For architecture details on how data is isolated, visit our{" "}
            <Link to="/security" className="text-brand hover:underline font-medium">
              Security page
            </Link>{" "}
            or{" "}
            <Link to="/documentation" className="text-brand hover:underline font-medium">
              Technical Documentation
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
