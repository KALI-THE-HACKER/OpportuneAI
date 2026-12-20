import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Clock, Layers } from "lucide-react";
import { TECHNICAL_DOCS } from "@/data/documentation";

export const Route = createFileRoute("/documentation/")({
  head: () => ({
    meta: [
      { title: "Documentation & Engineering Blog — OpportuneAI" },
      {
        name: "description",
        content:
          "Technical deep dives into OpportuneAI's hybrid pgvector job matching, custom resume generation, autonomous contact discovery, cold outreach, and ingestion pipeline.",
      },
    ],
  }),
  component: DocumentationIndexPage,
});

function DocumentationIndexPage() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-12 sm:py-16">
      {/* Header */}
      <div className="max-w-3xl mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">
          <BookOpen className="size-3.5 text-brand" />
          <span>Engineering Documentation</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground">
          How OpportuneAI Solves Job Discovery Technically
        </h1>
        <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
          Architecture deep dives, system diagrams, and implementation notes for our five core
          intelligence engines—from 768-dimensional <code className="text-xs font-mono px-1.5 py-0.5 rounded bg-surface border border-border">pgvector</code> ranking to DNS MX-verified contact discovery.
        </p>
      </div>

      {/* Tile Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TECHNICAL_DOCS.map((doc) => (
          <Link
            key={doc.slug}
            to="/documentation/$slug"
            params={{ slug: doc.slug }}
            className="group rounded-2xl border border-border bg-card overflow-hidden flex flex-col justify-between transition-all duration-200 hover:border-brand/50 hover:shadow-lg hover:-translate-y-0.5"
          >
            <div>
              {/* Tile Illustration */}
              <div className="aspect-video w-full overflow-hidden bg-[#111113] border-b border-border relative">
                <img
                  src={doc.heroImage}
                  alt={doc.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  loading="lazy"
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/75 backdrop-blur-sm border border-white/10 text-[11px] font-mono text-[#E1E0CC]">
                  {doc.number} · {doc.category}
                </div>
              </div>

              {/* Tile Content */}
              <div className="p-6">
                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2.5">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {doc.readTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="size-3.5" />
                    Architecture + Diagram
                  </span>
                </div>

                <h2 className="text-lg font-semibold text-foreground group-hover:text-brand transition-colors leading-snug">
                  {doc.title}
                </h2>

                <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed line-clamp-3">
                  {doc.summary}
                </p>

                {/* Key Metrics Pills */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {doc.keyMetrics.slice(0, 3).map((metric) => (
                    <span
                      key={metric.label}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border text-[11px] font-mono text-foreground/80"
                    >
                      <span className="text-muted-foreground">{metric.label}:</span>
                      <span className="font-semibold">{metric.value}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Tile Footer */}
            <div className="px-6 py-4 border-t border-border bg-surface/40 flex items-center justify-between text-xs font-medium text-foreground">
              <span>Read technical deep dive</span>
              <ArrowRight className="size-4 text-muted-foreground group-hover:text-brand group-hover:translate-x-1 transition-all" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
