import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Clock,
  Briefcase,
  DollarSign,
  ExternalLink,
  Loader2,
  Mail,
  Copy,
  Check,
  User,
  Users,
  RefreshCw,
  FileText,
  Upload,
  Download,
  Eye,
  X,
} from "lucide-react";

import { jobsApi, recordEvent, resumeApi } from "@/lib/api";
import type { ResumeExportFormat, TailorResumeResponse } from "@/lib/api/resume";
import type { CompanyContact, Job } from "@/lib/mock/jobs";
import { LoadingState, ErrorState, EmptyState } from "@/components/shared/state-views";
import { MatchBadge } from "@/components/shared/job-card";
import { formatSalary, timeAgo } from "@/lib/format";

export const Route = createFileRoute("/app/jobs/$jobId")({
  head: () => ({ meta: [{ title: "Job details · OpportuneAI" }] }),
  component: JobDetailPage,
});

function JobDetailPage() {
  const { jobId } = useParams({ from: "/app/jobs/$jobId" });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const viewedRef = useRef(false);
  const startTimeRef = useRef<number>(Date.now());
  const [selectedContact, setSelectedContact] = useState<CompanyContact | null>(null);

  function handleGoBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    } else {
      navigate({ to: "/app/jobs" });
    }
  }

  const q = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => jobsApi.get(jobId),
  });

  // Record 'view' event once on load with duration on unmount
  useEffect(() => {
    if (!q.data?.dbId || viewedRef.current) return;
    viewedRef.current = true;
    startTimeRef.current = Date.now();

    void recordEvent({
      jobId: q.data.dbId,
      eventType: "view",
      source: "job_detail",
    });

    return () => {
      const durationSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
      if (q.data?.dbId && durationSeconds > 0) {
        void recordEvent({
          jobId: q.data.dbId,
          eventType: "view",
          source: "job_detail",
          metadata: { duration_seconds: durationSeconds },
        });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data?.dbId]);

  const apply = useMutation({
    mutationFn: () => jobsApi.apply(jobId, "job_detail"),
    onSuccess: () => {
      // Optimistically update current job state to applied
      qc.setQueryData(["job", jobId], (old: typeof q.data) =>
        old ? { ...old, applied: true } : old,
      );

      // Optimistically filter applied job from cached feed / recommendations in memory
      qc.setQueriesData({ queryKey: ["feed"] }, (old: any) => {
        if (!old) return old;
        if (Array.isArray(old)) {
          return old.filter((j: any) => j.id !== jobId && j.id !== `job-${jobId}`);
        }
        if (old.items && Array.isArray(old.items)) {
          return {
            ...old,
            items: old.items.filter((j: any) => j.id !== jobId && j.id !== `job-${jobId}`),
            total: Math.max(0, (old.total ?? old.items.length) - 1),
          };
        }
        return old;
      });

      // Update applications & notifications lists
      qc.invalidateQueries({ queryKey: ["applications"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const save = useMutation({
    mutationFn: () => jobsApi.toggleSave(jobId, "job_detail"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["job", jobId] });
      qc.invalidateQueries({ queryKey: ["saved"] });
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  if (q.isLoading) return <LoadingState variant="job-detail" />;
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />;
  if (!q.data)
    return (
      <EmptyState
        title="Job not found"
        description="This listing may have been removed."
        action={
          <button
            type="button"
            onClick={handleGoBack}
            className="text-foreground underline text-sm cursor-pointer"
          >
            Go back
          </button>
        }
      />
    );

  const job = q.data;

  return (
    <>
      <div className="mb-5">
        <button
          type="button"
          onClick={handleGoBack}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          Go back
        </button>
      </div>

      {/* Editorial Header */}
      <header className="mb-6 pb-6 border-b border-border">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            {/* Company avatar */}
            <div className="size-14 shrink-0 rounded-xl bg-surface border border-border grid place-items-center font-mono text-sm font-bold text-muted-foreground shadow-sm">
              {job.company.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight leading-tight">
                  {job.title}
                </h1>
                <MatchBadge score={job.matchScore} />
              </div>
              <p className="text-sm text-muted-foreground mt-1.5">
                {job.company} · {job.location} · {job.workMode} · {job.type}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5">
                <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                  <DollarSign className="size-3.5" />
                  {formatSalary(job.salaryMin, job.salaryMax)}
                </span>
                <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                  <Clock className="size-3.5" />
                  Posted {timeAgo(job.postedAt)}
                </span>
                <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                  <Briefcase className="size-3.5" />
                  {job.experienceLevel}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Actions: Apply + Save (+ optional ContactOutreach alongside) */}
          <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div>
                {job.applied || apply.isSuccess ? (
                  job.applyUrl ? (
                    <a
                      id="btn-apply-direct"
                      href={job.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="
                        w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center gap-2
                        rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20 text-sm font-semibold
                        hover:bg-emerald-100/70 dark:hover:bg-emerald-500/15
                        transition-all duration-150 shadow-sm cursor-pointer
                      "
                    >
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                      Applied
                      <ExternalLink className="size-3.5 opacity-60 ml-0.5" />
                    </a>
                  ) : (
                    <button
                      id="btn-apply-tracked"
                      disabled
                      className="
                        w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center gap-2
                        rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20 text-sm font-semibold
                        transition-all duration-150 shadow-sm cursor-default
                      "
                    >
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                      Applied
                    </button>
                  )
                ) : job.applyUrl ? (
                  <a
                    id="btn-apply-direct"
                    href={job.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => apply.mutate()}
                    className="
                      w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center gap-2
                      rounded-lg bg-brand text-brand-foreground text-sm font-semibold
                      border border-brand/80 hover:opacity-90
                      transition-all duration-150 shadow-sm cursor-pointer
                    "
                  >
                    <ExternalLink className="size-4" />
                    Apply now
                  </a>
                ) : (
                  <button
                    id="btn-apply-tracked"
                    onClick={() => apply.mutate()}
                    disabled={apply.isPending}
                    className="
                      w-full sm:w-auto h-10 px-5 inline-flex items-center justify-center gap-2
                      rounded-lg bg-brand text-brand-foreground text-sm font-semibold
                      border border-brand/80 hover:opacity-90
                      disabled:opacity-60 disabled:cursor-not-allowed
                      transition-all duration-150 shadow-sm cursor-pointer
                    "
                  >
                    {apply.isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Applying…
                      </>
                    ) : (
                      <>
                        <Send className="size-4" />
                        Apply now
                      </>
                    )}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => save.mutate()}
                disabled={save.isPending}
                className="
                  h-10 px-4 inline-flex items-center justify-center gap-2
                  rounded-lg border border-border bg-surface text-sm font-medium
                  hover:bg-card hover:border-foreground/20 shadow-sm
                  disabled:opacity-60 disabled:cursor-not-allowed
                  transition-all duration-150 cursor-pointer shrink-0
                "
              >
                {save.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin text-accent" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Bookmark
                      className={`size-4 transition-all duration-200 ${job.saved ? "fill-accent text-accent" : ""}`}
                    />
                    {job.saved ? "Saved" : "Save for later"}
                  </>
                )}
              </button>
            </div>

            {job.contactEmail && <ContactOutreach job={job} />}
          </div>
        </div>
      </header>

      {/* Main 2-Column Layout — Everything visible on the page */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-8 items-start">
        {/* Left Column: AI Insight + Job Description + Custom Resume */}
        <article>
          {/* AI Insight card */}
          <div className="p-5 bg-card border border-border rounded-xl shadow-card space-y-4 mb-7">
            <div className="flex items-center gap-2">
              <div className="size-7 grid place-items-center rounded-lg bg-accent/10 border border-accent/20">
                <Sparkles className="size-3.5 text-accent" />
              </div>
              <h3 className="text-sm font-semibold">AI insight</h3>
            </div>

            {job.aiExplanation && (
              <p className="text-sm text-foreground/85 leading-relaxed">{job.aiExplanation}</p>
            )}

            {(job.matchedSkills.length > 0 || job.missingSkills.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {job.matchedSkills.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                      Matched skills
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {job.matchedSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {job.missingSkills.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="size-3 text-amber-500" />
                      Skill gaps
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {job.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <Section title="About the role">
            <p className="text-sm text-foreground/90 leading-relaxed">{job.description}</p>
          </Section>

          <Section title="Responsibilities">
            <ul className="space-y-2 text-sm text-foreground/85">
              {job.responsibilities.map((r) => (
                <li key={r} className="flex gap-2.5 leading-relaxed">
                  <span className="text-accent mt-1 shrink-0">·</span>
                  {r}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Requirements">
            <ul className="space-y-2 text-sm text-foreground/85">
              {job.requirements.map((r) => (
                <li key={r} className="flex gap-2.5 leading-relaxed">
                  <span className="text-accent mt-1 shrink-0">·</span>
                  {r}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Skills">
            <div className="flex flex-wrap gap-2">
              {job.skills.map((s) => (
                <span
                  key={s}
                  className="px-2.5 py-1 text-[11px] font-medium bg-surface text-muted-foreground rounded-full border border-border"
                >
                  {s}
                </span>
              ))}
            </div>
          </Section>

          {/* Custom Resume Generator — full reading-column width */}
          <div className="pt-2">
            <CustomResumeCard job={job} />
          </div>
        </article>

        {/* Right Sticky Column: Founders & Recruiting + Custom Email */}
        <aside className="lg:sticky lg:top-20 self-start">
          <div className="bg-card border border-border rounded-xl shadow-card divide-y divide-border">
            <CompanyContactsCard
              job={job}
              selectedContact={selectedContact}
              onSelectContact={setSelectedContact}
              onContactsUpdated={(contacts) => {
                qc.setQueryData<Job | undefined>(["job", jobId], (prev) =>
                  prev ? { ...prev, contacts } : prev,
                );
                const firstWithEmail = contacts.find((c) => c.email) ?? contacts[0] ?? null;
                if (firstWithEmail) {
                  setSelectedContact(firstWithEmail);
                }
              }}
            />

            <CustomEmailCard job={job} selectedContact={selectedContact} />
          </div>
        </aside>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Card displaying discovered Founders & HR/Recruiting contacts for outreach. */
function CompanyContactsCard({
  job,
  selectedContact,
  onSelectContact,
  onContactsUpdated,
}: {
  job: Job;
  selectedContact: CompanyContact | null;
  onSelectContact: (contact: CompanyContact) => void;
  onContactsUpdated: (contacts: CompanyContact[]) => void;
}) {
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const contacts: CompanyContact[] =
    job.contacts && job.contacts.length > 0
      ? job.contacts
      : job.contactEmail || job.contactName
        ? [
            {
              id: 0,
              name: job.contactName,
              role: job.contactRole,
              email: job.contactEmail,
              category: "general",
              source: "web_search",
              verificationStatus: "unverified",
              isPrimary: true,
              confidence: 0.7,
            },
          ]
        : [];

  const activeContact = selectedContact ?? contacts.find((c) => c.email) ?? contacts[0] ?? null;

  async function handleDiscover(forceRefresh = false) {
    setIsDiscovering(true);
    setDiscoverError(null);
    try {
      const discovered = await jobsApi.discoverContacts(job.id, forceRefresh);
      onContactsUpdated(discovered);
    } catch {
      setDiscoverError("Could not find contacts right now. Please try again.");
    } finally {
      setIsDiscovering(false);
    }
  }

  function copyContactEmail(contact: CompanyContact) {
    if (!contact.email) return;
    void navigator.clipboard.writeText(contact.email).then(() => {
      setCopiedId(contact.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  }

  function categoryLabel(category: string) {
    if (category === "founder") return "Founder";
    if (category === "hr") return "HR";
    if (category === "recruiter") return "Recruiter";
    return "Team";
  }

  function selectAndFocusComposer(contact: CompanyContact) {
    onSelectContact(contact);
    const el = document.getElementById("custom-email-card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    const input = document.getElementById("input-custom-email-info");
    if (input instanceof HTMLTextAreaElement) {
      input.focus();
    }
  }

  return (
    <div className="p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-7 grid place-items-center rounded-lg bg-accent/10 border border-accent/20">
            <Users className="size-3.5 text-accent" />
          </div>
          <h3 className="text-sm font-semibold">Founders &amp; Recruiting</h3>
        </div>
        {contacts.length > 0 && (
          <button
            type="button"
            onClick={() => handleDiscover(true)}
            disabled={isDiscovering}
            title="Refresh contacts"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`size-3 ${isDiscovering ? "animate-spin" : ""}`} />
            Refresh
          </button>
        )}
      </div>

      {discoverError && <p className="text-xs text-destructive">{discoverError}</p>}

      {contacts.length === 0 ? (
        <div className="space-y-2.5">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Discover founder, HR, and recruiter emails at {job.company} for direct outreach.
          </p>
          <button
            id="btn-discover-contacts"
            type="button"
            onClick={() => handleDiscover(false)}
            disabled={isDiscovering}
            className="w-full h-9 inline-flex items-center justify-center gap-2 rounded-lg bg-accent/10 hover:bg-accent/20 text-accent text-xs font-semibold border border-accent/30 transition-all duration-150 cursor-pointer disabled:opacity-50"
          >
            {isDiscovering ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Searching Founders &amp; HR…
              </>
            ) : (
              <>
                <Users className="size-3.5" />
                Find Founders &amp; HR Emails
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {contacts.map((contact) => {
            const isSelected =
              activeContact?.id === contact.id && activeContact?.email === contact.email;
            const displayName = contact.name || contact.role || "Hiring Contact";
            return (
              <div
                key={`${contact.id}-${contact.email ?? contact.name ?? "contact"}`}
                role="button"
                tabIndex={0}
                onClick={() => selectAndFocusComposer(contact)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectAndFocusComposer(contact);
                  }
                }}
                className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-accent/10 border-accent/40"
                    : "bg-surface border-border hover:border-foreground/20"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-foreground truncate">
                        {displayName}
                      </span>
                      <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-accent/10 text-accent border border-accent/20">
                        {categoryLabel(contact.category)}
                      </span>
                      {contact.verificationStatus === "verified_mx" && (
                        <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          MX Verified
                        </span>
                      )}
                    </div>
                    {contact.role && contact.name && (
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {contact.role}
                      </p>
                    )}
                    {contact.email ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <a
                          href={`mailto:${contact.email}?subject=${encodeURIComponent(`Application for ${job.title} at ${job.company}`)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] text-accent hover:underline truncate flex-1 font-mono"
                        >
                          {contact.email}
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyContactEmail(contact);
                          }}
                          className="shrink-0 p-0.5 rounded hover:bg-accent/10 transition-colors cursor-pointer"
                          title="Copy email"
                        >
                          {copiedId === contact.id ? (
                            <Check className="size-3 text-emerald-500" />
                          ) : (
                            <Copy className="size-3 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground italic mt-1">
                        No email found
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <p className="text-[10px] text-muted-foreground text-center pt-0.5">
            Click a contact to target your custom outreach email
          </p>
        </div>
      )}
    </div>
  );
}

/** Custom email generator card available for every job. */
function CustomEmailCard({
  job,
  selectedContact,
}: {
  job: Job;
  selectedContact?: CompanyContact | null;
}) {
  const [customInfo, setCustomInfo] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedSubject, setGeneratedSubject] = useState<string | null>(null);
  const [generatedBody, setGeneratedBody] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const hasGenerated = generatedSubject !== null && generatedBody !== null;
  const targetEmail = selectedContact?.email ?? job.contactEmail ?? "";
  const targetName = selectedContact?.name ?? job.contactName;
  const targetRole = selectedContact?.role ?? job.contactRole;

  const gmailHref = hasGenerated
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(targetEmail)}&su=${encodeURIComponent(generatedSubject)}&body=${encodeURIComponent(generatedBody)}`
    : "#";

  async function handleGenerateEmail() {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await jobsApi.generateOutreach(job.id, targetName, targetRole, customInfo);
      setGeneratedSubject(res.subject);
      setGeneratedBody(res.body);
    } catch {
      setError("Failed to generate email. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  function copyFullDraft() {
    if (!hasGenerated) return;
    const draftText = `Subject: ${generatedSubject}\n\n${generatedBody}`;
    void navigator.clipboard.writeText(draftText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div id="custom-email-card" className="p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-7 grid place-items-center rounded-lg bg-accent/10 border border-accent/20">
            <Mail className="size-3.5 text-accent" />
          </div>
          <h3 className="text-sm font-semibold">Custom email</h3>
        </div>
        {hasGenerated && (
          <button
            type="button"
            onClick={handleGenerateEmail}
            disabled={isGenerating}
            className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? "Regenerating…" : "Regenerate"}
          </button>
        )}
      </div>

      {(targetName || targetEmail) && (
        <div className="px-2.5 py-1.5 rounded-lg bg-surface border border-border text-[11px] text-muted-foreground flex items-center gap-1.5 truncate">
          <span className="font-semibold text-foreground/70 shrink-0">To:</span>
          <span className="truncate text-foreground">
            {targetName || targetRole || "Hiring Contact"}
            {targetEmail ? ` <${targetEmail}>` : ""}
          </span>
        </div>
      )}

      <div>
        <label
          htmlFor="input-custom-email-info"
          className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1.5"
        >
          Custom information
        </label>
        <textarea
          id="input-custom-email-info"
          rows={3}
          value={customInfo}
          onChange={(e) => setCustomInfo(e.target.value)}
          placeholder="Add projects, achievements, or notes to include in the prompt..."
          maxLength={2000}
          className="w-full p-2.5 text-xs bg-surface border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:border-accent resize-none leading-relaxed"
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {!hasGenerated ? (
        <button
          id="btn-generate-custom-email"
          type="button"
          onClick={handleGenerateEmail}
          disabled={isGenerating}
          className="
            w-full h-10 inline-flex items-center justify-center gap-2
            rounded-lg bg-accent/10 hover:bg-accent/20 text-accent text-sm font-semibold
            border border-accent/30 transition-all duration-150 cursor-pointer disabled:opacity-50
          "
        >
          {isGenerating ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Generating email…
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              Generate custom email
            </>
          )}
        </button>
      ) : (
        <a
          id="btn-send-via-gmail"
          href={gmailHref}
          target="_blank"
          rel="noopener noreferrer"
          className="
            w-full h-10 inline-flex items-center justify-center gap-2
            rounded-lg bg-brand text-brand-foreground text-sm font-semibold
            border border-brand/80 hover:opacity-90
            transition-all duration-150 shadow-sm cursor-pointer
          "
        >
          <Mail className="size-4" />
          Send via Gmail
          <ExternalLink className="size-3.5 opacity-75" />
        </a>
      )}

      {hasGenerated && (
        <div className="space-y-2.5 pt-2 border-t border-border">
          <div>
            <label
              htmlFor="input-generated-subject"
              className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1"
            >
              Subject
            </label>
            <input
              id="input-generated-subject"
              type="text"
              value={generatedSubject}
              onChange={(e) => setGeneratedSubject(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-surface border border-border rounded-lg text-foreground focus:outline-hidden focus:border-accent"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="input-generated-body"
                className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
              >
                Body
              </label>
              <button
                type="button"
                onClick={copyFullDraft}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="size-3 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <textarea
              id="input-generated-body"
              rows={6}
              value={generatedBody}
              onChange={(e) => setGeneratedBody(e.target.value)}
              className="w-full p-2.5 text-xs bg-surface border border-border rounded-lg text-foreground focus:outline-hidden focus:border-accent resize-none leading-relaxed font-sans"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/** Shown when applyUrl is absent but contactEmail was discovered by the AI agent. */
function ContactOutreach({ job }: { job: import("@/lib/mock/jobs").Job }) {
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSubject, setGeneratedSubject] = useState<string | null>(null);
  const [generatedBody, setGeneratedBody] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const defaultSubject = `Application for ${job.title} at ${job.company}`;
  const defaultBody =
    `Hi ${job.contactName ?? "there"},\n\n` +
    `I came across the ${job.title} opening at ${job.company} and I'm excited to apply.\n\n` +
    `I believe my background aligns well with the role and I'd love the opportunity to connect.\n\n` +
    `Looking forward to hearing from you.\n\nBest regards`;

  const activeSubject = generatedSubject ?? defaultSubject;
  const activeBody = generatedBody ?? defaultBody;

  const mailtoHref = `mailto:${job.contactEmail}?subject=${encodeURIComponent(activeSubject)}&body=${encodeURIComponent(activeBody)}`;

  async function handleGenerateEmail() {
    setIsGenerating(true);
    try {
      const res = await jobsApi.generateOutreach(job.id, job.contactName, job.contactRole);
      setGeneratedSubject(res.subject);
      setGeneratedBody(res.body);
      setShowModal(true);
    } catch {
      // If AI fails, still allow manual preview
      setShowModal(true);
    } finally {
      setIsGenerating(false);
    }
  }

  function copyEmail() {
    if (!job.contactEmail) return;
    void navigator.clipboard.writeText(job.contactEmail).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function copyFullDraft() {
    const draftText = `Subject: ${activeSubject}\n\n${activeBody}`;
    void navigator.clipboard.writeText(draftText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {/* Primary Mailto Action */}
        <a
          id="btn-contact-email"
          href={mailtoHref}
          className="
            h-10 px-4 inline-flex items-center justify-center gap-2
            rounded-lg bg-brand text-brand-foreground text-sm font-semibold
            border border-brand/80 hover:opacity-90
            transition-all duration-150 shadow-sm cursor-pointer
          "
        >
          <Mail className="size-4" />
          Email {job.contactRole ? job.contactRole : "Recruiter"}
        </a>

        {/* AI Generate Personalized Pitch Button */}
        <button
          id="btn-generate-outreach"
          type="button"
          onClick={handleGenerateEmail}
          disabled={isGenerating}
          className="
            h-10 px-3.5 inline-flex items-center justify-center gap-1.5
            rounded-lg bg-accent/10 hover:bg-accent/20 text-accent text-xs font-semibold
            border border-accent/30 transition-all duration-150 cursor-pointer disabled:opacity-50
          "
        >
          {isGenerating ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Crafting…
            </>
          ) : (
            <>
              <Sparkles className="size-3.5" />
              AI Email
            </>
          )}
        </button>
      </div>

      {/* Compact discovered contact chip */}
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <User className="size-3 text-accent shrink-0" />
        <span className="truncate font-medium text-foreground/80">
          {job.contactName ? `${job.contactName} · ` : ""}
          {job.contactEmail}
        </span>
        <button
          id="btn-copy-email"
          type="button"
          onClick={copyEmail}
          className="shrink-0 p-0.5 rounded hover:bg-accent/10 transition-colors cursor-pointer"
          title="Copy email"
        >
          {copied ? (
            <Check className="size-3 text-emerald-500" />
          ) : (
            <Copy className="size-3 text-muted-foreground" />
          )}
        </button>
      </div>

      {/* Generated Email Preview Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-surface border border-border rounded-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-accent" />
                <h3 className="text-sm font-semibold text-foreground">
                  Personalized Outreach Draft
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={activeSubject}
                  onChange={(e) => setGeneratedSubject(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-hidden focus:border-accent"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Message Body
                </label>
                <textarea
                  rows={7}
                  value={activeBody}
                  onChange={(e) => setGeneratedBody(e.target.value)}
                  className="w-full p-3 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-hidden focus:border-accent resize-none leading-relaxed font-sans"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={copyFullDraft}
                className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 text-xs font-semibold border border-border rounded-lg hover:bg-accent/10 text-foreground transition-all cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-emerald-500" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5 text-muted-foreground" />
                    Copy Draft
                  </>
                )}
              </button>

              <a
                href={mailtoHref}
                onClick={() => setShowModal(false)}
                className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-brand text-brand-foreground rounded-lg hover:opacity-90 transition-all cursor-pointer"
              >
                <Send className="size-3.5" />
                Open Email Client
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Custom tailored resume generator card available for every job. */
function CustomResumeCard({ job }: { job: Job }) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customInstructions, setCustomInstructions] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadingFmt, setDownloadingFmt] = useState<ResumeExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailorResumeResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const profileResumeQ = useQuery({
    queryKey: ["resume"],
    queryFn: () => resumeApi.get(),
  });

  const profileResume = profileResumeQ.data;
  const hasBaseResume = Boolean(selectedFile || profileResume?.fileName);

  async function handleGenerateResume() {
    if (!hasBaseResume) {
      setError("Please upload your previous resume (PDF, DOCX, or TXT) first.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const res = await resumeApi.tailor({
        jobId: job.id,
        customInstructions,
        file: selectedFile,
      });
      setResult(res);
      if (selectedFile && !profileResume?.fileName) {
        void qc.invalidateQueries({ queryKey: ["resume"] });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate custom resume. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleDownload(format: ResumeExportFormat) {
    if (!result) return;
    setDownloadingFmt(format);
    setError(null);
    try {
      const blob = await resumeApi.downloadTailored({
        resume: result.resume,
        format,
        company: job.company,
        jobTitle: job.title,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeCompany = job.company.replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 32) || "Company";
      const safeTitle = job.title.replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 32) || "Role";
      a.href = url;
      a.download = `Resume_${safeCompany}_${safeTitle}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to download ${format.toUpperCase()}.`);
    } finally {
      setDownloadingFmt(null);
    }
  }

  function handleCopyText() {
    if (!result) return;
    void navigator.clipboard.writeText(result.plainText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div
      id="custom-resume-card"
      className="p-5 bg-card border border-border rounded-xl shadow-card space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-7 grid place-items-center rounded-lg bg-accent/10 border border-accent/20">
            <FileText className="size-3.5 text-accent" />
          </div>
          <h3 className="text-sm font-semibold">Custom resume</h3>
        </div>
        {result && (
          <button
            type="button"
            onClick={handleGenerateResume}
            disabled={isGenerating}
            className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? "Regenerating…" : "Regenerate"}
          </button>
        )}
      </div>

      {/* Previous Resume Source */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          setSelectedFile(file);
          setError(null);
        }}
      />

      {selectedFile ? (
        <div className="px-2.5 py-2 rounded-lg bg-surface border border-border text-[11px] flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-1.5">
            <FileText className="size-3.5 text-accent shrink-0" />
            <span className="truncate font-medium text-foreground">{selectedFile.name}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedFile(null);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
            title="Clear uploaded file"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : profileResume?.fileName ? (
        <div className="px-2.5 py-2 rounded-lg bg-surface border border-border text-[11px] flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
            <span className="truncate text-muted-foreground">
              Using <span className="text-foreground font-medium">{profileResume.fileName}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-[11px] font-medium text-accent hover:underline shrink-0 cursor-pointer"
          >
            Replace
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full p-3 rounded-lg border border-dashed border-accent/40 bg-accent/5 hover:bg-accent/10 transition-colors flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
        >
          <Upload className="size-4 text-accent" />
          <span className="text-xs font-medium text-foreground">Upload your previous resume</span>
          <span className="text-[10px] text-muted-foreground">PDF, DOCX, or TXT (max 5 MB)</span>
        </button>
      )}

      {/* Custom instructions input */}
      <div>
        <label
          htmlFor="input-custom-resume-instructions"
          className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1.5"
        >
          Custom instructions
        </label>
        <textarea
          id="input-custom-resume-instructions"
          rows={3}
          value={customInstructions}
          onChange={(e) => setCustomInstructions(e.target.value)}
          placeholder="e.g. Emphasize distributed systems & FastAPI, highlight my SaaS project, keep it concise..."
          maxLength={2000}
          className="w-full p-2.5 text-xs bg-surface border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:border-accent resize-none leading-relaxed"
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {!result ? (
        <button
          id="btn-generate-custom-resume"
          type="button"
          onClick={handleGenerateResume}
          disabled={isGenerating || !hasBaseResume}
          className="
            w-full h-10 inline-flex items-center justify-center gap-2
            rounded-lg bg-accent/10 hover:bg-accent/20 text-accent text-sm font-semibold
            border border-accent/30 transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          {isGenerating ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Tailoring resume…
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              Generate custom resume
            </>
          )}
        </button>
      ) : (
        <div className="space-y-2.5 pt-2 border-t border-border">
          {result.resume.tailoring_notes.length > 0 && (
            <div className="p-2.5 rounded-lg bg-surface border border-border space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Tailored for {job.company}
              </div>
              <ul className="space-y-1">
                {result.resume.tailoring_notes.map((note, idx) => (
                  <li
                    key={idx}
                    className="text-[11px] text-foreground/85 leading-snug flex gap-1.5"
                  >
                    <span className="text-accent">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Export buttons: PDF, DOCX, TXT */}
          <div className="grid grid-cols-3 gap-1.5">
            {(["pdf", "docx", "txt"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => handleDownload(fmt)}
                disabled={downloadingFmt !== null}
                className="h-9 inline-flex items-center justify-center gap-1 rounded-lg bg-brand text-brand-foreground text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {downloadingFmt === fmt ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Download className="size-3.5" />
                )}
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border hover:bg-surface text-xs font-medium text-foreground transition-colors cursor-pointer"
            >
              <Eye className="size-3.5 text-muted-foreground" />
              Preview
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border hover:bg-surface text-xs font-medium text-foreground transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="size-3.5 text-muted-foreground" />
                  Copy Text
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && result && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] bg-card border border-border rounded-2xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-sm font-semibold truncate">
                  Tailored Resume — {job.title} at {job.company}
                </h4>
                <p className="text-[11px] text-muted-foreground truncate">
                  Based on {result.sourceFileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="p-1 rounded-lg hover:bg-surface text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-foreground">
                {result.plainText}
              </pre>
            </div>

            <div className="px-5 py-3 border-t border-border flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-border hover:bg-surface text-xs font-medium cursor-pointer"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copied ? "Copied!" : "Copy Text"}
              </button>
              <button
                type="button"
                onClick={() => handleDownload("pdf")}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-brand text-brand-foreground text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                <Download className="size-3.5" />
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => handleDownload("docx")}
                className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-accent/15 text-accent border border-accent/30 text-xs font-semibold hover:bg-accent/25 cursor-pointer"
              >
                <Download className="size-3.5" />
                Download DOCX
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
