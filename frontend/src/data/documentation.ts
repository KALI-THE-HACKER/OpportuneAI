import type { DiagramSlug } from "@/components/docs/ArchitectureDiagram";

export interface DocSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  codeBlock?: {
    language: string;
    filename?: string;
    code: string;
  };
  callout?: {
    title: string;
    body: string;
  };
}

export interface TechnicalDoc {
  slug: DiagramSlug;
  number: string;
  title: string;
  shortTitle: string;
  category: string;
  readTime: string;
  heroImage: string;
  summary: string;
  problemStatement: string;
  keyMetrics: { label: string; value: string }[];
  sourceFiles: string[];
  sections: DocSection[];
}

export const TECHNICAL_DOCS: TechnicalDoc[] = [
  {
    slug: "hybrid-ai-job-matching",
    number: "01",
    title: "How Does OpportuneAI Generate Your Feed?",
    shortTitle: "How Your Feed Is Generated",
    category: "Search & Ranking",
    readTime: "8 min read",
    heroImage: "https://cdn.luckylinux.dev/opportuneai-assets/hybrid-matching.jpg",
    summary:
      "How OpportuneAI builds your personalized job feed using 768-dimensional pgvector semantic matching, a 5-axis ScoringEngine, and real-time updates driven by your job and platform interactions.",
    problemStatement:
      "Pure keyword search misses semantic equivalence (e.g., 'FastAPI + PostgreSQL' vs. 'Python Backend Engineer'), while pure vector similarity ignores hard candidate constraints like location, seniority, or employment type. Running an LLM scorer over thousands of jobs per request is also far too slow and expensive—and a static feed quickly goes stale as you apply to roles, save listings, or update your resume.",
    keyMetrics: [
      { label: "Vector Dimensions", value: "768 (Gemini)" },
      { label: "Stage 1 Candidate Pool", value: "Top 200" },
      { label: "Hybrid Blend", value: "40% / 60%" },
      { label: "Feed Cache TTL", value: "1 Hour" },
    ],
    sourceFiles: [
      "backend/services/feed_service.py",
      "backend/services/scoring.py",
      "backend/ai/embeddings/canonical.py",
      "backend/services/user_embedding_service.py",
      "backend/routes/events.py",
      "backend/routes/applications.py",
    ],
    sections: [
      {
        id: "vectorization-and-math",
        heading: "How a Job & User Profile Become Vectors (And the Math Behind It)",
        paragraphs: [
          "Before any matching happens, both jobs and user profiles must be translated into the same mathematical language: a 768-dimensional list of numbers (a dense vector) where similar meanings sit close together.",
          "First, canonical.py converts each record into a clean, deterministic text block. For a job (build_job_embedding_text), it formats Title, Company, Skills, Location, Work Mode, Employment Type, Experience, and the first 1,000 characters of the cleaned description. For a user (build_user_preference_embedding_text), it merges and deduplicates manual skills with resume-extracted skills, preferred roles, locations, relocation willingness, work modes, and experience level.",
          "Next, EmbeddingService sends that canonical text to Google Gemini (models/gemini-embedding-001) with output_dimensionality=768. The model maps the text into a point in 768-dimensional space: u ∈ ℝ⁷⁶⁸ for the user, and j ∈ ℝ⁷⁶⁸ for each job.",
        ],
        bullets: [
          "Dot Product (u · j): Multiplies matching coordinates (u₁j₁ + u₂j₂ + ... + u₇₆₈j₇₆₈). When both vectors point strongly in the same direction (e.g., Python + FastAPI + Backend), this sum is large.",
          "Magnitude / Length (‖u‖ and ‖j‖): Divides by each vector's Euclidean length √(∑vᵢ²) so long descriptions don't artificially beat concise ones—only the angle between meanings matters.",
          "Cosine Similarity = (u · j) / (‖u‖ · ‖j‖): Produces a clean score clamped to [0, 1], where 1.0 means identical semantic direction and 0.0 means completely unrelated.",
          "pgvector Cosine Distance (<=>): PostgreSQL stores each vector and sorts by Cosine Distance = 1 - Cosine Similarity, so smaller distance = better match.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/services/feed_service.py & canonical.py",
          code: `# 1. Canonical Text -> 768-dim Vector (models/gemini-embedding-001)
#    u = embed(build_user_preference_embedding_text(user))  # ℝ^768
#    j = embed(build_job_embedding_text(job))               # ℝ^768

# 2. Cosine Similarity (angle between u and j, clamped to [0.0, 1.0]):
dot   = sum(a * b for a, b in zip(u, j))
norm1 = sum(a * a for a in u) ** 0.5
norm2 = sum(b * b for b in j) ** 0.5
cosine_similarity = max(0.0, min(1.0, dot / (norm1 * norm2)))

# 3. Hybrid Score (40% Semantic + 60% Deterministic Rules):
final_score = 0.40 * (cosine_similarity * 100.0) + 0.60 * structured_score`,
        },
        callout: {
          title: "Intuition in One Sentence",
          body: "Think of each vector as an arrow in 768-dimensional topic space: Cosine Similarity measures how closely the user's career arrow and the job's requirement arrow point in the exact same direction, regardless of word count.",
        },
      },
      {
        id: "stage-1-semantic-retrieval",
        heading: "Stage 1: Database-Side Semantic Retrieval with pgvector",
        paragraphs: [
          "During job ingestion, each ProcessedJob is converted into a canonical text representation (title, company, skills, location, work mode, employment type, experience, and description) and embedded once using Google Gemini's models/gemini-embedding-001 (768 dimensions).",
          "On the candidate side, UserEmbeddingService builds a dynamic preference vector from profile skills, resume-extracted skills, preferred roles, target locations, and seniority. When generating a feed, PostgreSQL computes cosine distance directly in-database using the pgvector <=> operator over unexpired listings:",
        ],
        codeBlock: {
          language: "sql",
          filename: "Stage 1 Candidate Query",
          code: `SELECT *
FROM processed_jobs
WHERE embedding IS NOT NULL
  AND (last_date_to_apply IS NULL OR last_date_to_apply >= NOW())
ORDER BY embedding <=> :user_embedding
LIMIT 200;`,
        },
        callout: {
          title: "Why cap Stage 1 at 200?",
          body: "Limiting pgvector retrieval to the top 200 semantically relevant, unexpired jobs keeps Stage 2 reranking sub-millisecond in Python while ensuring high recall.",
        },
      },
      {
        id: "stage-2-deterministic-reranking",
        heading: "Stage 2: Deterministic 5-Axis ScoringEngine",
        paragraphs: [
          "Semantic similarity alone can rank a Senior Rust role high for a Junior Python developer if the domain text overlaps. Stage 2 runs ScoringEngine over the 200 candidates to enforce explicit candidate constraints across five weighted dimensions summing to 100 points:",
        ],
        bullets: [
          "Technical Skills (35%): Normalized token intersection between candidate proficiencies (manual + resume-extracted) and required job skills.",
          "Target Roles (30%): Substring and token fuzzy matching between preferred_roles and the normalized job title.",
          "Location & Work Mode (15% + 10%): Instant remote match shortcut, physical city matching, or full location score when 'Willing to relocate' is enabled.",
          "Experience & Seniority (10%): Maps numeric years into Entry, Mid, Senior, Lead, and Principal tiers with tolerance windows.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/services/scoring.py",
          code: `ROLE_WEIGHT = 30.0
SKILL_WEIGHT = 35.0
LOCATION_WEIGHT = 15.0
WORK_MODE_WEIGHT = 10.0
EXPERIENCE_WEIGHT = 10.0

# Final Hybrid Score:
# 0.40 * (cosine_similarity * 100) + 0.60 * structured_score`,
        },
      },
      {
        id: "redis-cache-and-invalidation",
        heading: "Zero-N+1 Feed Caching & Cold-Start Fallback",
        paragraphs: [
          "Once ranked, FeedService caches the ordered array of job IDs in Redis under feed:user:{user_id} with a 1-hour TTL. Paginated requests slice the cached ID list and execute a single PostgreSQL batch query (WHERE id IN (...)), then re-sort in memory to preserve exact rank order.",
          "For cold-start users without profile or resume vectors, the engine bypasses Stage 1 and falls back to deterministic quality scoring based on recency, salary transparency, and metadata completeness.",
        ],
      },
      {
        id: "feed-updates-from-interactions",
        heading: "How Your Feed Updates From Job & Platform Interactions",
        paragraphs: [
          "Your feed is not a static list—it continuously adapts as you interact with job postings and update your profile across the platform. OpportuneAI splits these updates into two fast paths: job-level interaction events and profile/resume preference re-vectorization.",
          "Whenever you interact with a job—such as applying, saving, unsaving, dismissing, or marking a role as not interested—the event router (POST /api/v1/events/jobs) and application tracker (/api/v1/applications) update your feed state immediately:",
        ],
        bullets: [
          "Applying to a Job (apply): Immediately adds the job ID to the Redis set user:{user_id}:applied_jobs and records the application in PostgreSQL. On your next feed load (or recomputation), applied jobs are automatically filtered out so you never see roles you have already applied to. Removing an application reverses this.",
          "Saving, Dismissing, or Marking Not Interested (save, unsave, dismiss, not_interested): Immediately deletes your cached feed key (feed:user:{user_id}) in Redis so the next feed fetch rebuilds your ranked list cleanly, while save and apply actions also log entries in your activity timeline.",
          "Platform & Profile Updates (skills, target roles, locations, relocation, work mode, experience): Editing your profile immediately triggers UserEmbeddingService.sync_user_preference_embedding(), which rebuilds your canonical preference text, generates a new 768-dimensional Gemini vector, saves it to PostgreSQL, and invalidates your Redis feed cache.",
          "Resume Uploads, Parsing & Deletions: Uploading or parsing a resume merges extracted skills into your preference text and re-embeds your profile asynchronously via the background worker—causing your very next feed request to run fresh pgvector semantic retrieval and 5-axis ScoringEngine reranking.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/routes/events.py & user_embedding_service.py",
          code: `# 1. Job Interaction Path (POST /api/v1/events/jobs):
if body.event_type in {"save", "unsave", "apply", "dismiss", "not_interested"}:
    if body.event_type == "apply":
        redis_client.sadd(f"user:{_user.id}:applied_jobs", str(body.job_id))
    else:
        redis_client.delete(f"feed:user:{_user.id}")

# 2. Platform / Profile / Resume Path (UserEmbeddingService):
embedding = await self.embedding_service.aembed_text(canonical_text)
user.preference_embedding = embedding
await self.db.commit()
FeedService(self.db).invalidate_feed(user.id)  # Next fetch recomputes Stage 1 + 2`,
        },
        callout: {
          title: "Immediate Feedback Without Stale Feeds",
          body: "By combining instant Redis cache invalidation and applied-job set filtering with asynchronous 768-dimensional preference re-embedding, any change to your resume, preferences, or application status takes effect on your very next feed load.",
        },
      },
    ],
  },
  {
    slug: "custom-resume-generator",
    number: "02",
    title: "Per-Job Custom Resume Generator (PDF, DOCX & TXT)",
    shortTitle: "Per-Job Custom Resume Generator",
    category: "Document AI",
    readTime: "6 min read",
    heroImage: "https://cdn.luckylinux.dev/opportuneai-assets/custom-resume.jpg",
    summary:
      "Synthesizing an ATS-friendly, strictly truthful resume tailored to any job posting—rendered deterministically into PDF, DOCX, and plain text from one JSON schema.",
    problemStatement:
      "Generic resumes get filtered out by Applicant Tracking Systems (ATS), yet naive LLM resume writers frequently hallucinate employers, dates, or fake metrics. Meanwhile, generating clean PDF, DOCX, and TXT outputs without layout drift or temp-file leaks is notoriously fragile.",
    keyMetrics: [
      { label: "Input Formats", value: "PDF, DOCX, TXT" },
      { label: "Output Formats", value: "PDF, DOCX, TXT" },
      { label: "Hallucination Policy", value: "Zero-Fabrication" },
      { label: "File I/O", value: "100% In-Memory" },
    ],
    sourceFiles: [
      "backend/ai/agents/resume_tailor.py",
      "backend/resume/extractors/text_extractor.py",
      "backend/resume/generators/renderer.py",
      "backend/routes/resume.py",
    ],
    sections: [
      {
        id: "unified-extraction",
        heading: "1. Unified Multi-Format Text Extraction",
        paragraphs: [
          "Candidates can upload their baseline resume as PDF, DOCX, TXT, or Markdown. text_extractor.py routes each upload by extension and MIME type: pypdf extracts text from PDFs, python-docx walks both paragraphs and tables in DOCX files, and plain-text uploads decode UTF-8 with Latin-1 fallback.",
        ],
      },
      {
        id: "truthfulness-and-sandbox",
        heading: "2. Prompt-Injection Isolation & Zero-Fabrication Rules",
        paragraphs: [
          "generate_tailored_resume() fuses four contexts: the parsed baseline resume, OpportuneAI profile attributes, the target ProcessedJob description/skills, and optional user instructions. Because resumes and scraped job descriptions are untrusted external inputs, every variable block is wrapped in explicit XML boundaries (<untrusted_previous_resume>, <untrusted_job_description>, <untrusted_custom_instructions>).",
          "The system prompt enforces strict truthfulness—never inventing employers, titles, dates, degrees, or metrics—while reordering skills and reframing real bullet points to align with the target role. The LLM returns structured JSON conforming to the TailoredResume Pydantic schema, including tailoring_notes explaining every optimization.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/ai/agents/resume_tailor.py",
          code: `class TailoredResume(BaseModel):
    full_name: str
    headline: str
    contact_line: str
    summary: str
    skills: list[str]
    experience: list[ResumeExperienceItem]
    projects: list[ResumeProjectItem]
    education: list[ResumeEducationItem]
    certifications: list[str]
    tailoring_notes: list[str]`,
        },
      },
      {
        id: "deterministic-tri-format-rendering",
        heading: "3. Deterministic Tri-Format Rendering in Memory",
        paragraphs: [
          "Rather than asking the LLM to output Markdown or HTML directly, renderer.py consumes the single validated TailoredResume object and produces all three downloadable formats in memory via BytesIO:",
        ],
        bullets: [
          "PDF: Rendered via pymupdf with clean typography, section dividers, and predictable page breaks.",
          "DOCX: Built programmatically with python-docx, custom XML bottom borders (OxmlElement), and ATS-safe single-column margins.",
          "Plain Text (.txt): Powers both the instant UI preview and a zero-formatting ATS copy.",
        ],
      },
    ],
  },
  {
    slug: "founder-hr-contact-finder",
    number: "03",
    title: "Autonomous Founder, HR & Recruiter Contact Finder",
    shortTitle: "Founder & Recruiter Finder",
    category: "Autonomous Agents",
    readTime: "6 min read",
    heroImage: "https://cdn.luckylinux.dev/opportuneai-assets/contact-finder.jpg",
    summary:
      "How an autonomous multi-step agent resolves company domains, scrapes leadership and team pages, synthesizes up to 5 contacts with Gemini, and verifies deliverability via DNS MX.",
    problemStatement:
      "Applying into an ATS black hole yields low response rates, but finding the actual founder, engineering manager, or recruiter behind a job post is tedious—and naive scrapers get trapped on job-board domains (linkedin.com, lever.co) or return undeliverable emails.",
    keyMetrics: [
      { label: "Contacts / Company", value: "Up to 5" },
      { label: "Categories", value: "Founder, HR, Recruiter" },
      { label: "Verification", value: "DNS MX Lookup" },
      { label: "Persistence", value: "company_contacts" },
    ],
    sourceFiles: [
      "backend/ai/agents/contact_finder.py",
      "backend/ai/schemas.py",
      "backend/database/models/company_contact.py",
    ],
    sections: [
      {
        id: "domain-resolution",
        heading: "1. Domain Resolution & Job-Board Filtering",
        paragraphs: [
          "The agent first resolves the employer's canonical domain. If the job's apply URL points to an external ATS or job board—such as linkedin.com, wellfound.com, greenhouse.io, lever.co, ashbyhq.com, or workday.com—it is discarded via _NON_COMPANY_DOMAINS, and the agent falls back to DuckDuckGo (ddgs) to locate the company's primary website.",
        ],
      },
      {
        id: "search-and-scrape",
        heading: "2. Targeted Search + /team & /about Scraping",
        paragraphs: [
          "Once the domain is known, ContactFinder executes two parallel discovery paths: (1) targeted DuckDuckGo queries for Founders, CEOs, HR, and Talent Acquisition leads, and (2) direct scraping of /about, /team, and /contact endpoints using httpx + BeautifulSoup, with automatic Firecrawl fallback for JavaScript-rendered pages.",
        ],
      },
      {
        id: "synthesis-and-dns-mx",
        heading: "3. Gemini Synthesis & DNS MX Validation",
        paragraphs: [
          "Collected snippets and raw email matches are passed to Gemini using the ContactDiscoveryResult schema to extract up to 5 high-signal contacts categorized as founder, hr, recruiter, or general.",
          "Before any contact is trusted or displayed, dnspython performs an asynchronous DNS MX record lookup on the email's domain to confirm the domain can actually receive mail. Verified contacts are cached in PostgreSQL (company_contacts) so subsequent jobs at the same company resolve instantaneously, with an on-demand UI refresh trigger when needed.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/ai/agents/contact_finder.py",
          code: `# 1. Resolve company domain (filter _JOB_BOARDS & _NON_COMPANY_DOMAINS)
# 2. Search DDGS for Founders / CEO / HR / Talent Acquisition
# 3. Scrape /about, /team, /contact (httpx + Firecrawl fallback)
# 4. Gemini structured extraction -> up to 5 categorized contacts
# 5. dns.resolver MX validation -> cache in company_contacts`,
        },
      },
    ],
  },
  {
    slug: "ai-cold-outreach-generator",
    number: "04",
    title: "AI Cold Outreach & Pitch Generator",
    shortTitle: "AI Cold Outreach Generator",
    category: "Generative AI",
    readTime: "5 min read",
    heroImage: "https://cdn.luckylinux.dev/opportuneai-assets/cold-outreach.jpg",
    summary:
      "Turning candidate skills, resume highlights, and job requirements into concise 100–160 word cold emails with prompt-injection isolation and one-click Gmail/mailto delivery.",
    problemStatement:
      "Most AI-generated outreach emails read like bloated 400-word cover letters filled with generic flattery that busy founders and recruiters immediately archive. Requiring users to grant full Gmail OAuth write permissions also creates unnecessary friction and security risk.",
    keyMetrics: [
      { label: "Target Length", value: "100–160 words" },
      { label: "Output Schema", value: "OutreachEmail" },
      { label: "Custom Notes Cap", value: "2,000 chars" },
      { label: "Send Friction", value: "1-Click Gmail / mailto" },
    ],
    sourceFiles: [
      "backend/ai/agents/outreach_generator.py",
      "backend/routes/outreach.py",
    ],
    sections: [
      {
        id: "context-fusion",
        heading: "1. Skill Deduplication & Context Fusion",
        paragraphs: [
          "When a user clicks 'Generate Cold Email' on a job detail page, POST /api/outreach/generate loads the target ProcessedJob and current User. generate_outreach_email() merges manual profile skills with resume_extracted_skills using order-preserving deduplication (dict.fromkeys), pairs them with the user's experience tier and bio, and targets the selected contact_name and contact_role.",
          "Users can also supply custom_info (up to 2,000 characters)—for example, a relevant side project or referral note—which is woven naturally into the pitch.",
        ],
      },
      {
        id: "brevity-and-security",
        heading: "2. Enforced Brevity & Untrusted-Data Sandboxing",
        paragraphs: [
          "The system prompt enforces a strict 100–160 word budget structured into three parts: (1) who the candidate is and the exact role, (2) 2–3 specific technical skills or experiences solving problems in the job description, and (3) a low-friction 10–15 minute sync CTA—explicitly banning cheesy flattery.",
          "All external/user-supplied text (<untrusted_job_description>, <untrusted_candidate_bio>, <untrusted_custom_info>) is isolated in XML tags so scraped job descriptions cannot hijack prompt behavior.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/ai/agents/outreach_generator.py",
          code: `class OutreachEmail(BaseModel):
    subject: str = Field(
        description="Concise subject referencing role and applicant strength."
    )
    body: str = Field(
        description="Personalized cold outreach body (100-160 words max)."
    )`,
        },
      },
      {
        id: "zero-friction-delivery",
        heading: "3. Zero-Permission Gmail & mailto: Delivery",
        paragraphs: [
          "Instead of demanding invasive OAuth mail-send scopes, the frontend renders the generated subject and body in an editable panel with one-click copy, a pre-filled Gmail compose URL, and a native mailto: link—putting the user in full control before hitting send.",
        ],
      },
    ],
  },
  {
    slug: "multi-platform-job-aggregation",
    number: "05",
    title: "Multi-Platform Job Ingestion & AI Enrichment",
    shortTitle: "Job Ingestion & Enrichment",
    category: "Ingestion & Pipeline",
    readTime: "9 min read",
    heroImage: "https://cdn.luckylinux.dev/opportuneai-assets/jobs-data-ingestion.jpg",
    summary:
      "How OpportuneAI ingests live jobs from LinkedIn, Naukri, Wellfound, and RemoteOK using Obscura CDP stealth browsers, SHA-256 deduplication, distributed Redis locks, and a pooled Gemini 2.5 Flash enrichment pipeline.",
    problemStatement:
      "External job boards expose wildly inconsistent HTML, markdown, and JSON schemas behind aggressive anti-bot walls. Re-crawling them daily creates massive duplicate churn, concurrent triggers can collide, and enriching thousands of raw postings through a single LLM API key quickly hits rate limits.",
    keyMetrics: [
      { label: "Providers", value: "4 Adapters" },
      { label: "Stealth Engine", value: "Obscura CDP" },
      { label: "Dedup Hash", value: "SHA-256 (16c)" },
      { label: "LLM Scaling", value: "Multi-Key Pool" },
    ],
    sourceFiles: [
      "backend/providers/base.py",
      "backend/providers/models/raw_jobs_data.py",
      "backend/scrapers/obscura_browser.py",
      "backend/ingestion/pipeline.py",
      "backend/services/pipeline_orchestrator.py",
      "backend/ai/pools/gemini_pool.py",
      "backend/workers/ai_worker.py",
    ],
    sections: [
      {
        id: "base-provider-contract",
        heading: "1. The BaseProvider & RawJobData Adapter Contract",
        paragraphs: [
          "Every external source implements BaseProvider.fetch_jobs() -> list[RawJobData], isolating platform-specific scraping quirks from the rest of the system. Whether the upstream source is a REST API or a headless browser DOM, it normalizes into RawJobData (source, external_id, title, company, date_posted, location, link, content_hash, and raw_payload).",
        ],
        bullets: [
          "LinkedInProvider: Uses linkedin-jobs-scraper with Selenium and stealth browser orchestration.",
          "NaukriProvider: Drives Patchright over an Obscura CDP session (obscura_browser.py) to evade headless browser fingerprinting.",
          "WellfoundProvider: Combines Playwright navigation with Firecrawl markdown extraction, isolating job-card fields and separating salary from equity strings.",
          "RemoteOKProvider: Consumes the RemoteOK REST JSON feed directly via async HTTP.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/providers/models/raw_jobs_data.py",
          code: `class RawJobData(BaseModel):
    source: str
    external_id: str | None = None
    title: str
    company: str
    date_posted: str | None = None
    location: str | None = None
    link: str
    content_hash: str
    raw_payload: Any`,
        },
      },
      {
        id: "obscura-cdp-stealth",
        heading: "2. Ephemeral Stealth Sessions via Obscura CDP",
        paragraphs: [
          "For anti-bot-sensitive targets, obscura_session() in obscura_browser.py either connects to an existing OBSCURA_CDP_URL or spawns an ephemeral `obscura serve --port <ephemeral>` process, polls /json/version until ready, and attaches Patchright's sync_playwright() over Chrome DevTools Protocol—cleanly terminating the child process on exit.",
        ],
      },
      {
        id: "orchestration-locks-and-recovery",
        heading: "3. Distributed Redis Locks, Error Classification & Startup Recovery",
        paragraphs: [
          "PipelineOrchestrator wraps every provider run with distributed Redis locks (lock:scraper:{provider}) so two workers or manual admin triggers never crawl the same platform simultaneously. Live terminal logs stream to the admin console via Server-Sent Events (LogStreamService), and admins can cancel a running crawl mid-flight via cancel:scraper:{id}.",
          "If a provider fails, classify_scraper_error() categorizes the exception into RATE_LIMIT_429, ANTI_BOT_BLOCKED (Cloudflare, CAPTCHA, login wall, 403), AUTH_OR_CONFIG, or transient network errors—setting an is_blocked flag and triggering automated retries or admin email alerts. On FastAPI startup, orphaned ScraperRun rows from abrupt restarts are automatically reconciled so locks never stay stuck.",
        ],
      },
      {
        id: "sha256-deduplication",
        heading: "4. SHA-256 Content Fingerprinting & Redis RQ",
        paragraphs: [
          "Before persisting any scraped listing, IngestionPipeline computes a deterministic 16-character SHA-256 hash over title|company|date_posted|location. Existing hashes are loaded once at crawl start; duplicates are discarded before touching PostgreSQL or wasting LLM tokens, and only net-new raw_jobs are enqueued onto the Redis ai-processing queue.",
        ],
      },
      {
        id: "gemini-client-pool",
        heading: "5. Thread-Safe GeminiClientPool & Structured Enrichment",
        paragraphs: [
          "Background RQ workers (ai_worker.py) acquire LLM clients from GeminiClientPool, which wraps multiple Google AI Studio keys in an itertools.cycle iterator guarded by a threading.Lock, tracking per-client request counts, failures, and rate-limit cooldowns.",
          "Using Gemini 2.5 Flash with temperature 0.0 and structured output (JobExtraction), the worker extracts normalized skills, clean salary figures (stripping equity noise), experience years, employment type, application deadlines, and direct ATS apply URLs (Greenhouse, Lever, Ashby, Workday)—then generates the 768-dim embedding and triggers ContactFinder.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/ai/pools/gemini_pool.py",
          code: `class GeminiClientPool:
    def __init__(self):
        self._clients = [
            ChatGoogleGenerativeAI(
                model=settings.gemini_model,
                google_api_key=key,
                temperature=settings.llm_temperature,
            )
            for key in settings.gemini_api_keys
        ]
        self._cycle = cycle(self._clients)
        self._lock = Lock()

    def acquire(self):
        with self._lock:
            client = next(self._cycle)
            self._states[id(client)].requests += 1
            return client`,
        },
      },
    ],
  },
  {
    slug: "opportuneai-system-design",
    number: "06",
    title: "End-to-End System Design of OpportuneAI",
    shortTitle: "OpportuneAI System Design",
    category: "Architecture",
    readTime: "10 min read",
    heroImage: "https://cdn.luckylinux.dev/opportuneai-assets/system-design.jpg",
    summary:
      "A deep dive into OpportuneAI's distributed architecture—highlighting our Redis caching layer, event-driven feed invalidation, distributed locks, and multi-queue RQ worker topology.",
    problemStatement:
      "Building an AI job copilot requires balancing three conflicting workloads: sub-100ms personalized feeds, heavy browser scraping & LLM enrichment (seconds to minutes), and strict isolation for private resumes, API keys, and admin controls.",
    keyMetrics: [
      { label: "Frontend", value: "React 19 + Start" },
      { label: "API Plane", value: "FastAPI Async" },
      { label: "Redis Queues", value: "3 RQ Queues" },
      { label: "Feed Cache", value: "1h TTL + Set" },
    ],
    sourceFiles: [
      "README.md",
      "docs/architecture.md",
      "backend/workers/queue.py",
      "backend/services/queue_service.py",
      "backend/services/feed_service.py",
      "backend/workers/ai_worker.py",
      "backend/workers/resume_worker.py",
      "backend/storage/r2.py",
    ],
    sections: [
      {
        id: "layered-topology",
        heading: "1. Decoupled Control Plane vs. Async Worker Plane",
        paragraphs: [
          "OpportuneAI separates user-facing HTTP traffic from long-running AI and scraping workloads. In production, Nginx acts as the single exposed ingress (port 80) on an isolated internal Docker network, routing UI traffic to TanStack Start (Nitro) and API traffic to FastAPI.",
          "FastAPI never blocks request threads on LLM extraction, embedding generation, or web scraping. Instead, ingestion writes deduplicated raw_jobs to PostgreSQL and pushes job IDs onto Redis Queue (RQ) workers, keeping API response times predictable.",
        ],
      },
      {
        id: "redis-caching-layer",
        heading: "2. Redis Caching Layer: Ranked Feeds & Applied-Job Sets",
        paragraphs: [
          "Computing a 768-dimensional pgvector search plus 5-axis ScoringEngine reranking on every page scroll would waste database and CPU cycles. Instead, Redis acts as a high-speed serving cache in front of PostgreSQL:",
        ],
        bullets: [
          "Ranked Feed Cache (feed:user:{user_id}, 1-hour TTL): Stores the full ordered array of ranked job IDs. Paginated requests slice the cached ID array and run a single PostgreSQL batch query (WHERE id IN (...)), then re-sort in memory—eliminating N+1 queries.",
          "Applied-Job Exclusion Set (user:{user_id}:applied_jobs): A Redis Set providing O(1) membership checks so jobs a user already applied to are immediately filtered out of discovery feeds.",
          "Event-Driven Cache Invalidation: Profile edits (PUT /api/users/me), resume AI parse completion, resume deletion, and job events (save, unsave, apply, dismiss) immediately clear feed:user:{user_id} and refresh the user's preference vector.",
        ],
        callout: {
          title: "Why Cache IDs Instead of Full Job JSON?",
          body: "Caching only ordered integer IDs keeps Redis memory tiny while ensuring fresh job metadata (like updated contact counts or deadlines) is always read from PostgreSQL in one batch query.",
        },
      },
      {
        id: "rq-worker-topology",
        heading: "3. Redis Queue (RQ) Workers, Fork Safety & Telemetry",
        paragraphs: [
          "All heavy background processing runs on Python RQ backed by Redis (backend/workers/queue.py), segmented into three isolated queues so slow crawls never starve interactive user tasks like resume parsing:",
        ],
        bullets: [
          "ai-processing (ai_processing_queue): Consumed by ai_worker.py to run Gemini 2.5 Flash extraction, generate 768-dim job embeddings, and trigger ContactFinderAgent.",
          "resume-processing (resume_processing_queue): Consumed by resume_worker.py to extract text from uploaded PDFs/DOCX/TXT, parse technical skills via LLM, and sync UserEmbeddingService.",
          "scraper-queue (scraper_queue): Coordinates asynchronous provider crawl jobs alongside distributed Redis locks (lock:scraper:{provider}) and cancellation flags (cancel:scraper:{id}).",
          "Fork Safety & Live Telemetry: queue.py imports workers.fork_safety first to prevent macOS/ObjC fork crashes in RQ child processes, while QueueService.get_queue_telemetry() exposes queue depths, FailedJobRegistry counts, and live Worker.all() states to the Admin Control Plane.",
        ],
        codeBlock: {
          language: "python",
          filename: "backend/workers/queue.py",
          code: `import workers.fork_safety  # noqa: F401 — must be first

redis_connection = Redis(
    host=REDIS_HOST,
    port=REDIS_PORT,
    db=REDIS_DB,
    decode_responses=False,
)

ai_processing_queue = Queue("ai-processing", connection=redis_connection)
resume_processing_queue = Queue("resume-processing", connection=redis_connection)`,
        },
      },
      {
        id: "data-and-storage-tier",
        heading: "4. Persistence & Private Object Storage",
        paragraphs: [
          "Alongside Redis, PostgreSQL + pgvector (Async SQLAlchemy + Alembic) stores relational entities (User, RawJob, ProcessedJob with 1:1 CASCADE, CompanyContact, JobApplication, UserActivity) and 768-dim vectors. Uploaded resumes are archived privately in Cloudflare R2 (boto3 S3 API) and served only via short-lived pre-signed download URLs.",
        ],
      },
      {
        id: "security-and-auth",
        heading: "5. Security Boundaries: Auth0 JWKS, RBAC & Prompt Sandboxing",
        paragraphs: [
          "Every /api/* endpoint (except auth/health) enforces stateless JWT verification via Auth0 JWKS caching and syncs user identities to PostgreSQL. Admin routes (/api/admin/*) are gated by require_admin using JWT claims and YAML-configured email allowlists.",
          "For AI agents (Resume Tailor, Cold Outreach, Contact Finder), untrusted scraped job descriptions, resumes, and user notes are wrapped in explicit <untrusted_*> XML boundaries so external text cannot override system instructions. Combined with automated Ansible deployment and Docker health checks, the entire stack runs reproducibly from local dev to production.",
        ],
      },
    ],
  },
];

export function getDocBySlug(slug: string): TechnicalDoc | undefined {
  return TECHNICAL_DOCS.find((doc) => doc.slug === slug);
}
