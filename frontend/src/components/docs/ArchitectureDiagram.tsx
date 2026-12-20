import React from "react";

export type DiagramSlug =
  | "hybrid-ai-job-matching"
  | "custom-resume-generator"
  | "founder-hr-contact-finder"
  | "ai-cold-outreach-generator"
  | "multi-platform-job-aggregation"
  | "opportuneai-system-design";

interface ArchitectureDiagramProps {
  slug: DiagramSlug;
}

function DiagramFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="my-8 rounded-2xl border border-border bg-[#0c0c0e] text-[#E1E0CC] overflow-hidden shadow-lg">
      <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/[0.02]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-400">
            System Architecture Diagram
          </span>
          <h4 className="text-sm font-semibold text-[#E1E0CC] mt-0.5">{title}</h4>
        </div>
        <span className="text-xs font-mono text-white/50">{subtitle}</span>
      </div>
      <div className="p-4 sm:p-6 overflow-x-auto">{children}</div>
    </div>
  );
}

export function ArchitectureDiagram({ slug }: ArchitectureDiagramProps) {
  switch (slug) {
    case "hybrid-ai-job-matching":
      return (
        <DiagramFrame
          title="Two-Stage Hybrid Retrieval & Reranking Pipeline"
          subtitle="pgvector (768-dim) + ScoringEngine + Redis Cache"
        >
          <svg
            viewBox="0 0 880 340"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="Two-Stage Hybrid AI Job Matching Architecture"
          >
            <defs>
              <marker
                id="arrow-emerald"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#34D399" />
              </marker>
            </defs>

            {/* Stage 0: User Profile */}
            <rect x="20" y="40" width="165" height="90" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="102" y="68" textAnchor="middle" fill="#34D399" fontSize="11" fontFamily="monospace">INPUT</text>
            <text x="102" y="90" textAnchor="middle" fill="#E1E0CC" fontSize="13" fontWeight="600">User Profile &amp; Resume</text>
            <text x="102" y="110" textAnchor="middle" fill="#A1A1AA" fontSize="10">768-dim Preference Vector</text>

            {/* Stage 1: pgvector */}
            <rect x="240" y="40" width="185" height="90" rx="12" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="332" y="68" textAnchor="middle" fill="#38BDF8" fontSize="11" fontFamily="monospace">STAGE 1 · VECTOR</text>
            <text x="332" y="90" textAnchor="middle" fill="#E1E0CC" fontSize="13" fontWeight="600">pgvector Cosine Search</text>
            <text x="332" y="110" textAnchor="middle" fill="#A1A1AA" fontSize="10">Top 200 Unexpired Jobs</text>

            {/* Stage 2: ScoringEngine */}
            <rect x="480" y="25" width="195" height="120" rx="12" fill="#18181B" stroke="#A78BFA" strokeWidth="1.5" />
            <text x="577" y="50" textAnchor="middle" fill="#A78BFA" fontSize="11" fontFamily="monospace">STAGE 2 · DETERMINISTIC</text>
            <text x="577" y="70" textAnchor="middle" fill="#E1E0CC" fontSize="13" fontWeight="600">ScoringEngine</text>
            <text x="577" y="90" textAnchor="middle" fill="#A1A1AA" fontSize="10">Skills 35% · Roles 30%</text>
            <text x="577" y="106" textAnchor="middle" fill="#A1A1AA" fontSize="10">Loc 15% · Exp 10% · Type 10%</text>
            <text x="577" y="126" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">0.40 Semantic + 0.60 Struct</text>

            {/* Redis Cache */}
            <rect x="725" y="40" width="135" height="90" rx="12" fill="#18181B" stroke="#F59E0B" strokeWidth="1.5" />
            <text x="792" y="68" textAnchor="middle" fill="#F59E0B" fontSize="11" fontFamily="monospace">CACHE (1H TTL)</text>
            <text x="792" y="90" textAnchor="middle" fill="#E1E0CC" fontSize="13" fontWeight="600">Redis Feed</text>
            <text x="792" y="110" textAnchor="middle" fill="#A1A1AA" fontSize="10">feed:user:&#123;id&#125;</text>

            {/* Bottom Row: Batch Query & Invalidation */}
            <rect x="480" y="210" width="380" height="90" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="670" y="236" textAnchor="middle" fill="#34D399" fontSize="11" fontFamily="monospace">ZERO N+1 DELIVERY</text>
            <text x="670" y="258" textAnchor="middle" fill="#E1E0CC" fontSize="13" fontWeight="600">Single Batch Query: WHERE id IN (...)</text>
            <text x="670" y="278" textAnchor="middle" fill="#A1A1AA" fontSize="10">Preserves ranked order in-memory · Paginated API response</text>

            <rect x="20" y="210" width="390" height="90" rx="12" fill="#18181B" stroke="#71717A" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="215" y="236" textAnchor="middle" fill="#E1E0CC" fontSize="11" fontFamily="monospace">EVENT-DRIVEN INVALIDATION</text>
            <text x="215" y="258" textAnchor="middle" fill="#A1A1AA" fontSize="11">Profile Edit · Resume Parse/Delete · Save/Apply/Dismiss</text>
            <text x="215" y="278" textAnchor="middle" fill="#F59E0B" fontSize="10">Clears Redis key &amp; refreshes User Preference Vector</text>

            {/* Connectors */}
            <line x1="185" y1="85" x2="232" y2="85" stroke="#34D399" strokeWidth="2" markerEnd="url(#arrow-emerald)" />
            <line x1="425" y1="85" x2="472" y2="85" stroke="#34D399" strokeWidth="2" markerEnd="url(#arrow-emerald)" />
            <line x1="675" y1="85" x2="717" y2="85" stroke="#34D399" strokeWidth="2" markerEnd="url(#arrow-emerald)" />
            <line x1="792" y1="130" x2="792" y2="202" stroke="#34D399" strokeWidth="2" markerEnd="url(#arrow-emerald)" />
            <line x1="410" y1="255" x2="472" y2="255" stroke="#34D399" strokeWidth="1.5" strokeDasharray="4 4" markerEnd="url(#arrow-emerald)" />
          </svg>
        </DiagramFrame>
      );

    case "custom-resume-generator":
      return (
        <DiagramFrame
          title="Strict-Truthfulness Tailored Resume Pipeline"
          subtitle="text_extractor.py → resume_tailor.py → renderer.py"
        >
          <svg
            viewBox="0 0 880 310"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="Per-Job Custom Resume Generator Architecture"
          >
            <defs>
              <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#FBBF24" />
              </marker>
            </defs>

            {/* Inputs */}
            <rect x="20" y="25" width="185" height="72" rx="10" fill="#18181B" stroke="#FBBF24" strokeWidth="1.5" />
            <text x="112" y="50" textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="monospace">SOURCE RESUME</text>
            <text x="112" y="68" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">PDF / DOCX / TXT</text>
            <text x="112" y="84" textAnchor="middle" fill="#A1A1AA" fontSize="10">pypdf + python-docx</text>

            <rect x="20" y="118" width="185" height="72" rx="10" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="112" y="143" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="monospace">PROFILE + TARGET JOB</text>
            <text x="112" y="161" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">ProcessedJob &amp; User</text>
            <text x="112" y="177" textAnchor="middle" fill="#A1A1AA" fontSize="10">Skills, Bio &amp; Custom Notes</text>

            {/* Prompt Sandbox */}
            <rect x="255" y="45" width="210" height="125" rx="12" fill="#18181B" stroke="#A78BFA" strokeWidth="1.5" />
            <text x="360" y="70" textAnchor="middle" fill="#A78BFA" fontSize="10" fontFamily="monospace">SECURITY SANDBOX</text>
            <text x="360" y="92" textAnchor="middle" fill="#E1E0CC" fontSize="13" fontWeight="600">Gemini Tailor Agent</text>
            <text x="360" y="112" textAnchor="middle" fill="#A1A1AA" fontSize="10">&lt;untrusted_*&gt; XML Isolation</text>
            <text x="360" y="130" textAnchor="middle" fill="#A1A1AA" fontSize="10">Zero-Fabrication Guardrails</text>
            <text x="360" y="150" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">TailoredResume Schema</text>

            {/* Structured JSON */}
            <rect x="515" y="65" width="150" height="85" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="590" y="92" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">SINGLE SOURCE</text>
            <text x="590" y="112" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Structured JSON</text>
            <text x="590" y="130" textAnchor="middle" fill="#A1A1AA" fontSize="10">+ Tailoring Notes</text>

            {/* 3 Renderers */}
            <rect x="715" y="20" width="145" height="54" rx="10" fill="#18181B" stroke="#FBBF24" strokeWidth="1.5" />
            <text x="787" y="44" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">PDF Export</text>
            <text x="787" y="61" textAnchor="middle" fill="#A1A1AA" fontSize="10">pymupdf Renderer</text>

            <rect x="715" y="88" width="145" height="54" rx="10" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="787" y="112" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">DOCX Export</text>
            <text x="787" y="129" textAnchor="middle" fill="#A1A1AA" fontSize="10">python-docx XML</text>

            <rect x="715" y="156" width="145" height="54" rx="10" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="787" y="180" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">ATS Plain Text</text>
            <text x="787" y="197" textAnchor="middle" fill="#A1A1AA" fontSize="10">Live UI Preview + .txt</text>

            {/* Bottom Note */}
            <rect x="20" y="225" width="840" height="60" rx="10" fill="#18181B" stroke="#71717A" strokeWidth="1" strokeDasharray="4 4" />
            <text x="440" y="251" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">
              In-Memory Byte Streaming · Zero Temp-File Persistence
            </text>
            <text x="440" y="270" textAnchor="middle" fill="#A1A1AA" fontSize="10">
              All three formats render deterministically from one validated TailoredResume Pydantic payload via BytesIO
            </text>

            {/* Arrows */}
            <line x1="205" y1="61" x2="247" y2="90" stroke="#FBBF24" strokeWidth="2" markerEnd="url(#arrow-amber)" />
            <line x1="205" y1="154" x2="247" y2="125" stroke="#FBBF24" strokeWidth="2" markerEnd="url(#arrow-amber)" />
            <line x1="465" y1="107" x2="507" y2="107" stroke="#FBBF24" strokeWidth="2" markerEnd="url(#arrow-amber)" />
            <line x1="665" y1="95" x2="707" y2="48" stroke="#FBBF24" strokeWidth="2" markerEnd="url(#arrow-amber)" />
            <line x1="665" y1="108" x2="707" y2="115" stroke="#FBBF24" strokeWidth="2" markerEnd="url(#arrow-amber)" />
            <line x1="665" y1="120" x2="707" y2="180" stroke="#FBBF24" strokeWidth="2" markerEnd="url(#arrow-amber)" />
          </svg>
        </DiagramFrame>
      );

    case "founder-hr-contact-finder":
      return (
        <DiagramFrame
          title="Autonomous Multi-Contact Discovery & DNS Verification"
          subtitle="contact_finder.py · DDGS + httpx/Firecrawl + Gemini + dnspython"
        >
          <svg
            viewBox="0 0 880 310"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="Founder, HR & Recruiter Contact Finder Architecture"
          >
            <defs>
              <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
              </marker>
            </defs>

            {/* Step 1: Domain Resolver */}
            <rect x="20" y="95" width="165" height="90" rx="12" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="102" y="122" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="monospace">STEP 1 · RESOLVE</text>
            <text x="102" y="142" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Company Domain</text>
            <text x="102" y="160" textAnchor="middle" fill="#A1A1AA" fontSize="10">Filters Job Boards &amp; ATS</text>

            {/* Step 2A: DDGS */}
            <rect x="230" y="30" width="180" height="80" rx="12" fill="#18181B" stroke="#A78BFA" strokeWidth="1.5" />
            <text x="320" y="55" textAnchor="middle" fill="#A78BFA" fontSize="10" fontFamily="monospace">STEP 2A · SEARCH</text>
            <text x="320" y="75" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">DuckDuckGo (ddgs)</text>
            <text x="320" y="93" textAnchor="middle" fill="#A1A1AA" fontSize="10">Founders, CEO, HR, TA</text>

            {/* Step 2B: Scrape */}
            <rect x="230" y="165" width="180" height="80" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="320" y="190" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">STEP 2B · SCRAPE</text>
            <text x="320" y="210" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">/team, /about, /contact</text>
            <text x="320" y="228" textAnchor="middle" fill="#A1A1AA" fontSize="10">httpx + Firecrawl Fallback</text>

            {/* Step 3: Gemini */}
            <rect x="460" y="95" width="175" height="90" rx="12" fill="#18181B" stroke="#F59E0B" strokeWidth="1.5" />
            <text x="547" y="122" textAnchor="middle" fill="#F59E0B" fontSize="10" fontFamily="monospace">STEP 3 · SYNTHESIS</text>
            <text x="547" y="142" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Gemini Extraction</text>
            <text x="547" y="160" textAnchor="middle" fill="#A1A1AA" fontSize="10">Up to 5 Categorized Contacts</text>

            {/* Step 4: DNS MX & Cache */}
            <rect x="685" y="95" width="175" height="90" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="772" y="122" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">STEP 4 · VERIFY</text>
            <text x="772" y="142" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">DNS MX + Cache</text>
            <text x="772" y="160" textAnchor="middle" fill="#A1A1AA" fontSize="10">dnspython → company_contacts</text>

            {/* Arrows */}
            <line x1="185" y1="125" x2="222" y2="78" stroke="#38BDF8" strokeWidth="2" markerEnd="url(#arrow-cyan)" />
            <line x1="185" y1="155" x2="222" y2="198" stroke="#38BDF8" strokeWidth="2" markerEnd="url(#arrow-cyan)" />
            <line x1="410" y1="70" x2="452" y2="122" stroke="#38BDF8" strokeWidth="2" markerEnd="url(#arrow-cyan)" />
            <line x1="410" y1="205" x2="452" y2="155" stroke="#38BDF8" strokeWidth="2" markerEnd="url(#arrow-cyan)" />
            <line x1="635" y1="140" x2="677" y2="140" stroke="#38BDF8" strokeWidth="2" markerEnd="url(#arrow-cyan)" />
          </svg>
        </DiagramFrame>
      );

    case "ai-cold-outreach-generator":
      return (
        <DiagramFrame
          title="Context-Fused Cold Outreach & Zero-Friction Delivery"
          subtitle="outreach.py → outreach_generator.py → Gmail / mailto:"
        >
          <svg
            viewBox="0 0 880 280"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="AI Cold Outreach Generator Architecture"
          >
            <defs>
              <marker id="arrow-violet" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#A78BFA" />
              </marker>
            </defs>

            <rect x="20" y="30" width="200" height="205" rx="12" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="120" y="56" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="monospace">FUSED CONTEXT</text>
            <text x="120" y="80" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Profile + Resume Skills</text>
            <text x="120" y="106" textAnchor="middle" fill="#A1A1AA" fontSize="11">Target Contact &amp; Role</text>
            <text x="120" y="132" textAnchor="middle" fill="#A1A1AA" fontSize="11">Job Title &amp; Description</text>
            <text x="120" y="158" textAnchor="middle" fill="#A1A1AA" fontSize="11">Custom Candidate Notes</text>
            <text x="120" y="190" textAnchor="middle" fill="#F59E0B" fontSize="10" fontFamily="monospace">dict.fromkeys() Skill Dedup</text>
            <text x="120" y="210" textAnchor="middle" fill="#A1A1AA" fontSize="10">Max 2000 chars notes</text>

            <rect x="275" y="65" width="215" height="135" rx="12" fill="#18181B" stroke="#A78BFA" strokeWidth="1.5" />
            <text x="382" y="92" textAnchor="middle" fill="#A78BFA" fontSize="10" fontFamily="monospace">OUTREACH AGENT</text>
            <text x="382" y="114" textAnchor="middle" fill="#E1E0CC" fontSize="13" fontWeight="600">Gemini Outreach LLM</text>
            <text x="382" y="136" textAnchor="middle" fill="#A1A1AA" fontSize="10">&lt;untrusted_*&gt; XML Sandbox</text>
            <text x="382" y="156" textAnchor="middle" fill="#A1A1AA" fontSize="10">100–160 Word Brevity Rule</text>
            <text x="382" y="176" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">OutreachEmail Pydantic</text>

            <rect x="545" y="65" width="150" height="135" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="620" y="95" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">JSON OUTPUT</text>
            <text x="620" y="122" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">subject</text>
            <text x="620" y="148" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">body</text>
            <text x="620" y="176" textAnchor="middle" fill="#A1A1AA" fontSize="10">Editable in UI</text>

            <rect x="740" y="65" width="120" height="135" rx="12" fill="#18181B" stroke="#F59E0B" strokeWidth="1.5" />
            <text x="800" y="95" textAnchor="middle" fill="#F59E0B" fontSize="10" fontFamily="monospace">DELIVERY</text>
            <text x="800" y="122" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Gmail Link</text>
            <text x="800" y="146" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">mailto: URI</text>
            <text x="800" y="170" textAnchor="middle" fill="#A1A1AA" fontSize="10">1-Click Copy</text>

            <line x1="220" y1="132" x2="267" y2="132" stroke="#A78BFA" strokeWidth="2" markerEnd="url(#arrow-violet)" />
            <line x1="490" y1="132" x2="537" y2="132" stroke="#A78BFA" strokeWidth="2" markerEnd="url(#arrow-violet)" />
            <line x1="695" y1="132" x2="732" y2="132" stroke="#A78BFA" strokeWidth="2" markerEnd="url(#arrow-violet)" />
          </svg>
        </DiagramFrame>
      );

    case "multi-platform-job-aggregation":
      return (
        <DiagramFrame
          title="Multi-Platform Ingestion, Obscura CDP, SHA-256 Dedup & Pooled Gemini Enrichment"
          subtitle="BaseProvider → PipelineOrchestrator → ai-processing RQ → GeminiClientPool → processed_jobs"
        >
          <svg
            viewBox="0 0 880 330"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="Multi-Platform Job Ingestion and AI Enrichment Architecture"
          >
            <defs>
              <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2DD4BF" />
              </marker>
            </defs>

            {/* 4 Scrapers */}
            <rect x="20" y="25" width="165" height="45" rx="8" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="102" y="52" textAnchor="middle" fill="#E1E0CC" fontSize="11" fontWeight="600">LinkedIn (Selenium/CDP)</text>

            <rect x="20" y="82" width="165" height="45" rx="8" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="102" y="109" textAnchor="middle" fill="#E1E0CC" fontSize="11" fontWeight="600">Naukri (Obscura CDP)</text>

            <rect x="20" y="139" width="165" height="45" rx="8" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="102" y="166" textAnchor="middle" fill="#E1E0CC" fontSize="11" fontWeight="600">Wellfound (Firecrawl)</text>

            <rect x="20" y="196" width="165" height="45" rx="8" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="102" y="223" textAnchor="middle" fill="#E1E0CC" fontSize="11" fontWeight="600">RemoteOK (REST API)</text>

            {/* Dedup & Orchestration */}
            <rect x="230" y="65" width="185" height="135" rx="12" fill="#18181B" stroke="#2DD4BF" strokeWidth="1.5" />
            <text x="322" y="90" textAnchor="middle" fill="#2DD4BF" fontSize="10" fontFamily="monospace">ORCHESTRATION &amp; DEDUP</text>
            <text x="322" y="112" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">RawJobData + SHA-256</text>
            <text x="322" y="132" textAnchor="middle" fill="#A1A1AA" fontSize="10">title|company|date|loc (16c)</text>
            <text x="322" y="152" textAnchor="middle" fill="#F59E0B" fontSize="10">raw_jobs + Redis RQ</text>
            <text x="322" y="172" textAnchor="middle" fill="#A1A1AA" fontSize="10">classify_scraper_error()</text>

            {/* Gemini Pool */}
            <rect x="460" y="65" width="185" height="135" rx="12" fill="#18181B" stroke="#A78BFA" strokeWidth="1.5" />
            <text x="552" y="90" textAnchor="middle" fill="#A78BFA" fontSize="10" fontFamily="monospace">THREAD-SAFE POOL</text>
            <text x="552" y="112" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">GeminiClientPool</text>
            <text x="552" y="132" textAnchor="middle" fill="#A1A1AA" fontSize="10">itertools.cycle + Lock</text>
            <text x="552" y="152" textAnchor="middle" fill="#A1A1AA" fontSize="10">Cooldown &amp; Failure Track</text>
            <text x="552" y="172" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">Gemini 2.5 Flash</text>

            {/* Output */}
            <rect x="695" y="65" width="165" height="135" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="777" y="90" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">ENRICHED RECORD</text>
            <text x="777" y="112" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">processed_jobs</text>
            <text x="777" y="132" textAnchor="middle" fill="#A1A1AA" fontSize="10">Clean Salary &amp; Skills</text>
            <text x="777" y="152" textAnchor="middle" fill="#A1A1AA" fontSize="10">ATS apply_url + Vector(768)</text>
            <text x="777" y="172" textAnchor="middle" fill="#A1A1AA" fontSize="10">+ Contact Discovery</text>

            {/* Bottom Locks */}
            <rect x="20" y="265" width="840" height="44" rx="8" fill="#18181B" stroke="#71717A" strokeWidth="1" strokeDasharray="4 4" />
            <text x="440" y="292" textAnchor="middle" fill="#A1A1AA" fontSize="11">
              Redis Locks (lock:scraper:&#123;provider&#125;) · Live SSE Logs · Cancel (cancel:scraper:&#123;id&#125;) · Startup Orphan Recovery
            </text>

            <line x1="185" y1="47" x2="222" y2="105" stroke="#2DD4BF" strokeWidth="1.5" markerEnd="url(#arrow-teal)" />
            <line x1="185" y1="104" x2="222" y2="122" stroke="#2DD4BF" strokeWidth="1.5" markerEnd="url(#arrow-teal)" />
            <line x1="185" y1="161" x2="222" y2="142" stroke="#2DD4BF" strokeWidth="1.5" markerEnd="url(#arrow-teal)" />
            <line x1="185" y1="218" x2="222" y2="162" stroke="#2DD4BF" strokeWidth="1.5" markerEnd="url(#arrow-teal)" />
            <line x1="415" y1="132" x2="452" y2="132" stroke="#2DD4BF" strokeWidth="2" markerEnd="url(#arrow-teal)" />
            <line x1="645" y1="132" x2="687" y2="132" stroke="#2DD4BF" strokeWidth="2" markerEnd="url(#arrow-teal)" />
          </svg>
        </DiagramFrame>
      );

    case "opportuneai-system-design":
      return (
        <DiagramFrame
          title="End-to-End System Design of OpportuneAI"
          subtitle="Nginx Ingress · TanStack Start · FastAPI · Redis RQ · PostgreSQL + pgvector · Cloudflare R2"
        >
          <svg
            viewBox="0 0 880 370"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="OpportuneAI Full System Design Architecture"
          >
            <defs>
              <marker id="arrow-sys" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#E1E0CC" />
              </marker>
            </defs>

            {/* Layer 1: Edge & Client */}
            <rect x="20" y="25" width="180" height="90" rx="12" fill="#18181B" stroke="#E1E0CC" strokeWidth="1.5" />
            <text x="110" y="50" textAnchor="middle" fill="#E1E0CC" fontSize="10" fontFamily="monospace">EDGE &amp; CLIENT</text>
            <text x="110" y="72" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Nginx + React 19</text>
            <text x="110" y="90" textAnchor="middle" fill="#A1A1AA" fontSize="10">TanStack Start · Auth0 PKCE</text>

            {/* Layer 2: API Service */}
            <rect x="250" y="25" width="195" height="90" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="347" y="50" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">API PLANE</text>
            <text x="347" y="72" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">FastAPI (Async)</text>
            <text x="347" y="90" textAnchor="middle" fill="#A1A1AA" fontSize="10">JWKS Auth · RBAC · SSE Logs</text>

            {/* Layer 3: Data & Cache */}
            <rect x="495" y="25" width="180" height="90" rx="12" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="585" y="50" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="monospace">PRIMARY DATA</text>
            <text x="585" y="72" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">PostgreSQL + pgvector</text>
            <text x="585" y="90" textAnchor="middle" fill="#A1A1AA" fontSize="10">Async SQLAlchemy + Alembic</text>

            <rect x="705" y="25" width="155" height="90" rx="12" fill="#18181B" stroke="#F59E0B" strokeWidth="1.5" />
            <text x="782" y="50" textAnchor="middle" fill="#F59E0B" fontSize="10" fontFamily="monospace">OBJECT STORAGE</text>
            <text x="782" y="72" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Cloudflare R2</text>
            <text x="782" y="90" textAnchor="middle" fill="#A1A1AA" fontSize="10">Private Resumes + Pre-signed</text>

            {/* Middle Layer: Redis */}
            <rect x="250" y="155" width="425" height="70" rx="12" fill="#18181B" stroke="#F43F5E" strokeWidth="1.5" />
            <text x="462" y="180" textAnchor="middle" fill="#F43F5E" fontSize="10" fontFamily="monospace">REDIS BACKPLANE (CACHE · LOCKS · QUEUES)</text>
            <text x="462" y="204" textAnchor="middle" fill="#A1A1AA" fontSize="11">
              feed:user:&#123;id&#125; · lock:scraper:&#123;provider&#125; · ai-processing RQ · resume RQ
            </text>

            {/* Bottom Layer: Workers & Agents */}
            <rect x="20" y="265" width="255" height="80" rx="12" fill="#18181B" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="147" y="290" textAnchor="middle" fill="#38BDF8" fontSize="10" fontFamily="monospace">INGESTION</text>
            <text x="147" y="310" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">4 Crawlers + Obscura CDP</text>
            <text x="147" y="328" textAnchor="middle" fill="#A1A1AA" fontSize="10">SHA-256 Dedup → raw_jobs</text>

            <rect x="310" y="265" width="265" height="80" rx="12" fill="#18181B" stroke="#A78BFA" strokeWidth="1.5" />
            <text x="442" y="290" textAnchor="middle" fill="#A78BFA" fontSize="10" fontFamily="monospace">BACKGROUND WORKERS</text>
            <text x="442" y="310" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">ai_worker &amp; resume_worker</text>
            <text x="442" y="328" textAnchor="middle" fill="#A1A1AA" fontSize="10">GeminiClientPool · 768-dim Embeddings</text>

            <rect x="610" y="265" width="250" height="80" rx="12" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
            <text x="735" y="290" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="monospace">AUTONOMOUS AGENTS</text>
            <text x="735" y="310" textAnchor="middle" fill="#E1E0CC" fontSize="12" fontWeight="600">Contact · Tailor · Outreach</text>
            <text x="735" y="328" textAnchor="middle" fill="#A1A1AA" fontSize="10">DDGS + MX · PDF/DOCX · Gmail/mailto</text>

            {/* Connectors */}
            <line x1="200" y1="70" x2="242" y2="70" stroke="#E1E0CC" strokeWidth="2" markerEnd="url(#arrow-sys)" />
            <line x1="445" y1="70" x2="487" y2="70" stroke="#E1E0CC" strokeWidth="2" markerEnd="url(#arrow-sys)" />
            <line x1="445" y1="95" x2="697" y2="95" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="4 4" markerEnd="url(#arrow-sys)" />
            <line x1="347" y1="115" x2="347" y2="147" stroke="#E1E0CC" strokeWidth="2" markerEnd="url(#arrow-sys)" />
            <line x1="585" y1="115" x2="585" y2="147" stroke="#E1E0CC" strokeWidth="2" markerEnd="url(#arrow-sys)" />
            <line x1="147" y1="265" x2="280" y2="230" stroke="#E1E0CC" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
            <line x1="442" y1="225" x2="442" y2="257" stroke="#E1E0CC" strokeWidth="2" markerEnd="url(#arrow-sys)" />
            <line x1="735" y1="265" x2="610" y2="230" stroke="#E1E0CC" strokeWidth="1.5" markerEnd="url(#arrow-sys)" />
          </svg>
        </DiagramFrame>
      );
  }
}
