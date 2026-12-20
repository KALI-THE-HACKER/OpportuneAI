import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Clock, Code2, FileCode2, Lightbulb, AlertTriangle } from "lucide-react";
import { getDocBySlug, TECHNICAL_DOCS } from "@/data/documentation";
import { ArchitectureDiagram } from "@/components/docs/ArchitectureDiagram";

export const Route = createFileRoute("/documentation/$slug")({
  loader: ({ params }) => {
    const doc = getDocBySlug(params.slug);
    if (!doc) {
      throw notFound();
    }
    return { doc };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.doc.title} — OpportuneAI Docs`
          : "Documentation — OpportuneAI",
      },
      {
        name: "description",
        content: loaderData?.doc.summary ?? "OpportuneAI technical documentation.",
      },
    ],
  }),
  component: DocumentationDetailPage,
});

function DocumentationDetailPage() {
  const { doc } = Route.useLoaderData();
  const currentIndex = TECHNICAL_DOCS.findIndex((d) => d.slug === doc.slug);
  const prevDoc = currentIndex > 0 ? TECHNICAL_DOCS[currentIndex - 1] : null;
  const nextDoc =
    currentIndex >= 0 && currentIndex < TECHNICAL_DOCS.length - 1
      ? TECHNICAL_DOCS[currentIndex + 1]
      : null;

  return (
    <article className="max-w-4xl mx-auto px-6 py-10 sm:py-14">
      {/* Back Link */}
      <Link
        to="/documentation"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-8"
      >
        <ArrowLeft className="size-4" />
        <span>All Technical Documentation</span>
      </Link>

      {/* Header */}
      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">
          <span className="px-2.5 py-1 rounded-md bg-surface border border-border text-foreground">
            {doc.number} · {doc.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            {doc.readTime}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
          {doc.title}
        </h1>

        <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
          {doc.summary}
        </p>
      </header>

      {/* Hero Illustration */}
      <div className="rounded-2xl overflow-hidden border border-border bg-[#111113] mb-8 shadow-md">
        <img
          src={doc.heroImage}
          alt={doc.title}
          className="w-full aspect-video object-cover"
        />
      </div>

      {/* Key Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {doc.keyMetrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-border bg-card p-3.5"
          >
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              {metric.label}
            </div>
            <div className="mt-1 text-sm sm:text-base font-semibold text-foreground">
              {metric.value}
            </div>
          </div>
        ))}
      </div>

      {/* Problem Statement */}
      <section className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 sm:p-6 mb-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-2">
          <AlertTriangle className="size-4 text-amber-500 shrink-0" />
          <span>The Engineering Problem</span>
        </div>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          {doc.problemStatement}
        </p>
      </section>

      {/* Interactive Architecture Diagram */}
      <ArchitectureDiagram slug={doc.slug} />

      {/* Technical Deep-Dive Sections */}
      <div className="space-y-10 mt-10">
        {doc.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-20">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground mb-4">
              {section.heading}
            </h2>

            <div className="space-y-4">
              {section.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-base text-muted-foreground leading-relaxed"
                >
                  {p}
                </p>
              ))}
            </div>

            {section.bullets && (
              <ul className="mt-4 space-y-2.5 pl-1">
                {section.bullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm sm:text-base text-muted-foreground leading-relaxed"
                  >
                    <span className="mt-2 size-1.5 rounded-full bg-brand shrink-0" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}

            {section.codeBlock && (
              <div className="mt-5 rounded-xl border border-border bg-[#0c0c0e] text-[#E1E0CC] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between text-xs font-mono text-white/60">
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="size-3.5 text-emerald-400" />
                    {section.codeBlock.filename ?? section.codeBlock.language}
                  </span>
                  <span className="uppercase">{section.codeBlock.language}</span>
                </div>
                <pre className="p-4 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed">
                  <code>{section.codeBlock.code}</code>
                </pre>
              </div>
            )}

            {section.callout && (
              <div className="mt-5 rounded-xl border border-brand/25 bg-brand/5 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-1.5">
                  <Lightbulb className="size-4 text-brand shrink-0" />
                  <span>{section.callout.title}</span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {section.callout.body}
                </p>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Referenced Implementation Files */}
      <section className="mt-12 rounded-2xl border border-border bg-surface/50 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
          <FileCode2 className="size-4 text-brand" />
          <span>Implementation Files in Repository</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {doc.sourceFiles.map((file) => (
            <code
              key={file}
              className="px-2.5 py-1 rounded-md bg-background border border-border text-xs font-mono text-foreground"
            >
              {file}
            </code>
          ))}
        </div>
      </section>

      {/* Prev / Next Navigation */}
      <nav className="mt-12 pt-8 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4">
        {prevDoc ? (
          <Link
            to="/documentation/$slug"
            params={{ slug: prevDoc.slug }}
            className="group rounded-xl border border-border bg-card p-4 hover:border-brand/50 transition-colors"
          >
            <div className="text-xs font-mono text-muted-foreground flex items-center gap-1">
              <ArrowLeft className="size-3.5" />
              Previous
            </div>
            <div className="mt-1 text-sm font-semibold text-foreground group-hover:text-brand transition-colors">
              {prevDoc.number} · {prevDoc.shortTitle}
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextDoc && (
          <Link
            to="/documentation/$slug"
            params={{ slug: nextDoc.slug }}
            className="group rounded-xl border border-border bg-card p-4 hover:border-brand/50 transition-colors sm:text-right"
          >
            <div className="text-xs font-mono text-muted-foreground inline-flex items-center gap-1 sm:justify-end w-full">
              Next
              <ArrowRight className="size-3.5" />
            </div>
            <div className="mt-1 text-sm font-semibold text-foreground group-hover:text-brand transition-colors">
              {nextDoc.number} · {nextDoc.shortTitle}
            </div>
          </Link>
        )}
      </nav>
    </article>
  );
}
