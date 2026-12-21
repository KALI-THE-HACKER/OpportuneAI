import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check, Github, Play } from "lucide-react";
import { motion, useInView } from "framer-motion";
import { useEffect, useRef } from "react";
import {
  WordsPullUp,
  WordsPullUpMultiStyle,
  ScrollRevealText,
} from "@/components/shared/words-pull-up";
import { TECHNICAL_DOCS } from "@/data/documentation";
import { useAuth } from "@/hooks/use-auth";
import { OpportuneLoader } from "@/components/shared/opportune-loader";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OpportuneAI — The intelligence layer for your professional search" },
      {
        name: "description",
        content:
          "Direct access to the hidden job market. AI matching, skill-gap analysis, and an application tracker built for serious job seekers.",
      },
      {
        property: "og:title",
        content: "OpportuneAI — The intelligence layer for your professional search",
      },
      { property: "og:description", content: "AI-powered job discovery and application copilot." },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const gridRef = useRef<HTMLDivElement>(null);
  const isGridInView = useInView(gridRef, { once: true, margin: "-100px" });
  const saasVideoRef = useRef<HTMLVideoElement>(null);
  const isSaasVideoInView = useInView(saasVideoRef, { amount: 0.35 });

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      void navigate({ to: "/app/dashboard", replace: true });
    }
  }, [isAuthenticated, isAuthLoading, navigate]);

  useEffect(() => {
    const video = saasVideoRef.current;
    if (!video) return;

    if (isSaasVideoInView) {
      void video.play().catch(() => {
        // Browsers may block unmuted autoplay before user interaction; controls remain available
      });
    } else {
      video.pause();
    }
  }, [isSaasVideoInView]);

  const aboutSegments = [
    { text: "We built OpportuneAI, ", className: "font-normal text-[#E1E0CC]" },
    { text: "an AI copilot for your job search. ", className: "italic font-serif text-[#E1E0CC]" },
    {
      text: "It discovers relevant roles, understands your experience, finds the gaps, and prepares personalized applications and outreach.",
      className: "font-normal text-[#E1E0CC]",
    },
  ];

  if (!isAuthLoading && isAuthenticated) {
    return <OpportuneLoader fullScreen label="Opening your dashboard…" />;
  }

  return (
    <div className="min-h-screen bg-black text-[#E1E0CC] flex flex-col relative select-none">
      {/* SECTION 1: HERO */}
      <section className="h-screen w-full p-4 md:p-6 bg-black relative flex flex-col box-border">
        <div className="flex-1 w-full relative rounded-2xl md:rounded-[2rem] overflow-hidden flex flex-col justify-between">
          {/* Background Video */}
          <video
            src="https://cdn.luckylinux.dev/opportuneai-assets/hero-background-loop.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover z-0"
          />

          {/* Noise Overlay */}
          <div className="absolute inset-0 noise-overlay opacity-[0.1] mix-blend-overlay pointer-events-none z-10" />

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60 pointer-events-none z-10" />

          {/* Navbar */}
          <motion.nav
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-0 left-0 right-0 z-20 flex justify-center"
          >
            <div className="bg-black rounded-b-2xl md:rounded-b-3xl px-4 py-2 md:px-8 border-x border-b border-[#E1E0CC]/10 flex items-center gap-3 sm:gap-6 md:gap-12 lg:gap-14">
              <a
                href="#features"
                style={{ color: "rgba(225, 224, 204, 0.8)" }}
                className="text-[10px] sm:text-xs md:text-sm font-medium tracking-wide uppercase transition-colors hover:!text-[#E1E0CC]"
              >
                Features
              </a>
              <a
                href="#insights"
                style={{ color: "rgba(225, 224, 204, 0.8)" }}
                className="text-[10px] sm:text-xs md:text-sm font-medium tracking-wide uppercase transition-colors hover:!text-[#E1E0CC]"
              >
                Insights
              </a>
              <Link
                to="/documentation"
                style={{ color: "rgba(225, 224, 204, 0.8)" }}
                className="text-[10px] sm:text-xs md:text-sm font-medium tracking-wide uppercase transition-colors hover:!text-[#E1E0CC]"
              >
                Docs
              </Link>
              <Link
                to="/about"
                style={{ color: "rgba(225, 224, 204, 0.8)" }}
                className="text-[10px] sm:text-xs md:text-sm font-medium tracking-wide uppercase transition-colors hover:!text-[#E1E0CC]"
              >
                About
              </Link>
              <Link
                to="/auth/sign-in"
                style={{ color: "rgba(225, 224, 204, 0.8)" }}
                className="text-[10px] sm:text-xs md:text-sm font-medium tracking-wide uppercase transition-colors hover:!text-[#E1E0CC]"
              >
                Sign In
              </Link>
              <Link
                to="/auth/sign-up"
                style={{ color: "rgba(225, 224, 204, 0.8)" }}
                className="text-[10px] sm:text-xs md:text-sm font-medium tracking-wide uppercase transition-colors hover:!text-[#E1E0CC]"
              >
                Get Started
              </Link>
            </div>
          </motion.nav>

          {/* Hero Content (bottom-aligned) */}
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 md:p-12 lg:p-16 z-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              {/* Giant Heading */}
              <div className="lg:col-span-8 flex justify-start">
                <WordsPullUp
                  text="OpportuneAI"
                  showAsterisk={true}
                  className="text-[16vw] sm:text-[14vw] md:text-[12vw] lg:text-[11vw] xl:text-[10vw] 2xl:text-[10.5vw] font-medium leading-[0.85] tracking-[-0.07em]"
                />
              </div>

              {/* Description + CTA */}
              <div className="lg:col-span-4 flex flex-col items-start gap-6 pb-6 lg:pb-8">
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="text-[#E1E0CC]/70 text-xs sm:text-sm md:text-base leading-[1.2] text-left"
                >
                  OpportuneAI matches your resume with relevant jobs, analyzes the company and job
                  description, and prepares personalized recruiter emails for you — ready to review
                  and send.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-wrap items-center gap-3"
                >
                  <Link
                    to="/auth/sign-up"
                    className="group flex items-center justify-between gap-2 pl-6 pr-2 py-2 bg-[#E1E0CC] hover:bg-[#DEDBC8] text-black rounded-full font-medium text-sm sm:text-base transition-all duration-300 hover:gap-3 cursor-pointer shrink-0"
                  >
                    <span>Start exploring</span>
                    <div className="flex items-center justify-center bg-black rounded-full w-9 h-9 sm:w-10 sm:h-10 transition-transform duration-300 group-hover:scale-110 shrink-0">
                      <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#E1E0CC]" />
                    </div>
                  </Link>

                  <a
                    href="https://github.com/KALI-THE-HACKER/OpportuneAI"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-2.5 px-5 py-3 rounded-full border border-[#E1E0CC]/25 bg-black/50 backdrop-blur-md hover:bg-[#E1E0CC]/10 hover:border-[#E1E0CC]/50 text-[#E1E0CC] font-medium text-sm sm:text-base transition-all duration-300 shrink-0"
                  >
                    <span>Open Source</span>
                    <Github className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
                  </a>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: ABOUT */}
      <section
        id="insights"
        className="bg-black py-24 px-6 flex justify-center items-center relative overflow-hidden"
      >
        {/* Ambient Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#DEDBC8]/5 blur-[120px] pointer-events-none z-0" />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
          className="bg-[#101010] rounded-[2rem] w-full max-w-6xl p-8 sm:p-12 md:p-24 text-center relative z-10 overflow-hidden"
        >
          <span className="text-[#E1E0CC] text-[10px] sm:text-xs uppercase tracking-widest block mb-6">
            YOUR AI CAREER COPILOT
          </span>

          <div className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl max-w-3xl mx-auto leading-[0.95] sm:leading-[0.9] text-center mb-12">
            <WordsPullUpMultiStyle segments={aboutSegments} />
          </div>

          <ScrollRevealText
            text="Stop searching, researching, writing, and tracking everything manually. OpportuneAI brings the entire job search into one workflow — from finding an opportunity to sending a thoughtful message to the right person."
            className="text-[#DEDBC8] text-xs sm:text-sm md:text-base max-w-2xl mx-auto text-center leading-relaxed mt-12"
          />
        </motion.div>
      </section>

      {/* SECTION 2.5: PRODUCT DEMO VIDEO */}
      <section id="demo" className="bg-black py-16 sm:py-24 px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-10 sm:mb-14">
            <span className="text-[#E1E0CC]/60 text-[10px] sm:text-xs font-mono uppercase tracking-widest block mb-3">
              PRODUCT WALKTHROUGH
            </span>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-medium tracking-tight text-[#E1E0CC]">
              See OpportuneAI in Action
            </h2>
            <p className="mt-3 text-xs sm:text-sm md:text-base text-gray-400 max-w-2xl mx-auto">
              Watch how OpportuneAI ranks roles, tailors ATS-ready resumes, uncovers verified founder
              and recruiter emails, and drafts personalized outreach in seconds.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-2xl md:rounded-[2rem] overflow-hidden border border-[#E1E0CC]/15 bg-[#101010] shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#E1E0CC]/10 bg-[#141416]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E1E0CC]/25" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#E1E0CC]/25" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#E1E0CC]/25" />
              </div>
              <span className="text-[11px] font-mono text-[#E1E0CC]/60 inline-flex items-center gap-1.5">
                <Play className="w-3 h-3 text-[#E1E0CC]" />
                opportuneai.app — live copilot workflow
              </span>
              <span className="text-[10px] font-mono text-gray-500 hidden sm:inline">HD DEMO</span>
            </div>

            <video
              ref={saasVideoRef}
              src="https://cdn.luckylinux.dev/opportuneai-assets/saas-video.mp4"
              loop
              playsInline
              controls
              preload="metadata"
              className="w-full aspect-video object-cover bg-black"
            />
          </motion.div>
        </div>
      </section>

      {/* SECTION 2.6: JOB PAGE PREVIEW IN MACOS WINDOW CANVAS */}
      <section className="bg-black pb-20 sm:pb-28 px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-10 sm:mb-14">
            <span className="text-[#E1E0CC]/60 text-[10px] sm:text-xs font-mono uppercase tracking-widest block mb-3">
              JOB INTELLIGENCE
            </span>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-medium tracking-tight text-[#E1E0CC]">
              Every Role, Deeply Analyzed
            </h2>
            <p className="mt-3 text-xs sm:text-sm md:text-base text-gray-400 max-w-2xl mx-auto">
              Semantic match scoring, skill-gap breakdown, MX-verified founder and recruiter
              contacts, and one-click tailored resumes — all in a single workspace.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-2xl md:rounded-[2rem] overflow-hidden border border-[#E1E0CC]/15 bg-[#101010] shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#E1E0CC]/10 bg-[#141416]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]/85" />
              </div>
              <span className="text-[11px] font-mono text-[#E1E0CC]/60 truncate px-3">
                opportuneai.luckylinux.dev/app/jobs/staff-ai-systems-engineer
              </span>
              <span className="text-[10px] font-mono text-gray-500 hidden sm:inline">JOB VIEW</span>
            </div>

            <img
              src="/job-page-preview.png"
              alt="OpportuneAI Job Intelligence Page"
              loading="lazy"
              className="w-full h-auto block bg-[#0a0a0f]"
            />
          </motion.div>
        </div>
      </section>

      {/* SECTION 3: FEATURES */}
      <section
        id="features"
        className="min-h-screen bg-black py-24 px-6 relative flex flex-col justify-center overflow-hidden"
      >
        {/* Subtle background noise overlay */}
        <div className="absolute inset-0 bg-noise opacity-[0.15] pointer-events-none z-0" />

        {/* Ambient Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[#DEDBC8]/5 blur-[140px] pointer-events-none z-0" />

        {/* Section Header */}
        <div className="text-center mb-16 relative z-10 flex flex-col gap-3">
          <WordsPullUp
            text="From discovery to outreach."
            className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-normal"
          />
          <WordsPullUp
            text="AI handles the tedious work. You make the final call."
            className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-normal text-gray-500"
            delayOffset={0.4}
          />
        </div>

        {/* 4-Column Card Grid */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-2 md:gap-1 lg:h-[480px] max-w-7xl mx-auto w-full px-4 relative z-10"
        >
          {/* Card 1 - Video Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={isGridInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8, delay: 0 * 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="h-full relative rounded-2xl overflow-hidden group aspect-[3/4] md:aspect-auto"
          >
            <video
              src="https://cdn.luckylinux.dev/opportuneai-assets/card-1-astro-video.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover z-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none z-10" />
            <div className="absolute bottom-6 left-6 text-left z-20">
              <span className="text-lg sm:text-xl font-medium" style={{ color: "#E1E0CC" }}>
                Your career, with an AI copilot.
              </span>
            </div>
          </motion.div>

          {/* Card 2 - AI-Powered Job Matching */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={isGridInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8, delay: 1 * 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="bg-[#212121] rounded-2xl p-6 sm:p-8 flex flex-col justify-between h-full text-left"
          >
            <div>
              <img
                src="https://cdn.luckylinux.dev/opportuneai-assets/card-2-astro-image.webp"
                alt="AI-Ranked Matches Icon"
                className="w-10 h-10 sm:w-12 sm:h-12 rounded object-cover mb-6"
              />
              <div className="flex justify-between items-baseline mb-6">
                <h3 className="text-lg sm:text-xl font-medium" style={{ color: "#E1E0CC" }}>
                  AI-Powered Job Matching
                </h3>
                <span className="text-xs text-gray-500 font-mono">01</span>
              </div>
              <ul className="space-y-3">
                {[
                  "Resume-aware job recommendations",
                  "Personalized match scores",
                  "Skills & experience comparison",
                  "Relevant opportunities, not endless listings",
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm">
                    <Check className="w-4 h-4 text-[#E1E0CC] shrink-0 mt-0.5" />
                    <span className="text-gray-400">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/auth/sign-up"
              style={{ color: "#E1E0CC" }}
              className="flex items-center gap-1 text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity mt-6 group/link w-fit"
            >
              <span>Learn more</span>
              <ArrowRight className="w-3.5 h-3.5 transform -rotate-45 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </Link>
          </motion.div>

          {/* Card 3 - Opportunity Intelligence */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={isGridInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8, delay: 2 * 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="bg-[#212121] rounded-2xl p-6 sm:p-8 flex flex-col justify-between h-full text-left"
          >
            <div>
              <img
                src="https://cdn.luckylinux.dev/opportuneai-assets/card-3-astro-image.webp"
                alt="Skill-Gap Analytics Icon"
                className="w-10 h-10 sm:w-12 sm:h-12 rounded object-cover mb-6"
              />
              <div className="flex justify-between items-baseline mb-6">
                <h3 className="text-lg sm:text-xl font-medium" style={{ color: "#E1E0CC" }}>
                  Understand the Opportunity
                </h3>
                <span className="text-xs text-gray-500 font-mono">02</span>
              </div>
              <ul className="space-y-3">
                {[
                  "Analyze the company and job description",
                  "See why you're a strong match",
                  "Identify skills worth highlighting",
                  "Uncover gaps before you apply",
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm">
                    <Check className="w-4 h-4 text-[#E1E0CC] shrink-0 mt-0.5" />
                    <span className="text-gray-400">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/auth/sign-up"
              style={{ color: "#E1E0CC" }}
              className="flex items-center gap-1 text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity mt-6 group/link w-fit"
            >
              <span>Learn more</span>
              <ArrowRight className="w-3.5 h-3.5 transform -rotate-45 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </Link>
          </motion.div>

          {/* Card 4 - Personalized Outreach */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={isGridInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8, delay: 3 * 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="bg-[#212121] rounded-2xl p-6 sm:p-8 flex flex-col justify-between h-full text-left"
          >
            <div>
              <img
                src="https://cdn.luckylinux.dev/opportuneai-assets/card-4-astro-image.webp"
                alt="Application Tracker Icon"
                className="w-10 h-10 sm:w-12 sm:h-12 rounded object-cover mb-6"
              />
              <div className="flex justify-between items-baseline mb-6">
                <h3 className="text-lg sm:text-xl font-medium" style={{ color: "#E1E0CC" }}>
                  Ready-to-Send Recruiter Outreach
                </h3>
                <span className="text-xs text-gray-500 font-mono">03</span>
              </div>
              <ul className="space-y-3">
                {[
                  "Personalized emails for every opportunity",
                  "Based on your resume, company & JD",
                  "Tailored to your strongest experiences",
                  "Review, edit, and send when yourself",
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm">
                    <Check className="w-4 h-4 text-[#E1E0CC] shrink-0 mt-0.5" />
                    <span className="text-gray-400">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/auth/sign-up"
              style={{ color: "#E1E0CC" }}
              className="flex items-center gap-1 text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity mt-6 group/link w-fit"
            >
              <span>Learn more</span>
              <ArrowRight className="w-3.5 h-3.5 transform -rotate-45 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </Link>
          </motion.div>
        </div>

        {/* Elite User-Facing Capabilities Grid */}
        <div className="max-w-7xl mx-auto w-full px-4 mt-20 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[#E1E0CC]/60 text-[10px] sm:text-xs font-mono uppercase tracking-widest block mb-2">
                BUILT FOR SERIOUS CANDIDATES
              </span>
              <h3 className="text-2xl sm:text-3xl font-medium text-[#E1E0CC]">
                Every Elite Feature You Need to Land the Role
              </h3>
            </div>
            <Link
              to="/auth/sign-up"
              className="text-xs font-mono uppercase tracking-wider text-[#E1E0CC]/80 hover:text-[#E1E0CC] inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Create free account</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                num: "01",
                title: "Two-Stage Hybrid AI Job Matching",
                desc: "Combines 768-dim semantic vector search with 5-axis scoring across skills, roles, location, remote/relocation preferences, and experience.",
              },
              {
                num: "02",
                title: "Per-Job Custom Resume Generator",
                desc: "Generates an ATS-friendly, strictly truthful resume tailored to any listing—complete with tailoring notes, live preview, and PDF, DOCX & TXT downloads.",
              },
              {
                num: "03",
                title: "Founder, HR & Recruiter Email Finder",
                desc: "Discovers up to 5 DNS MX-verified decision-maker contacts per company so you can bypass the ATS black hole and reach real humans.",
              },
              {
                num: "04",
                title: "AI Cold Outreach & Pitch Generator",
                desc: "Drafts concise 100–160 word cold emails grounded in your resume and custom notes, with one-click copy and pre-filled Gmail / mailto links.",
              },
              {
                num: "05",
                title: "Multi-Platform Discovery & Enrichment",
                desc: "Aggregates deduplicated roles from LinkedIn, Naukri, Wellfound, and RemoteOK with clean salary extraction, deadlines, and direct ATS apply URLs.",
              },
              {
                num: "06",
                title: "Application Pipeline & Smart Alerts",
                desc: "Track Applied, Interviewing, Offer, and Rejected roles in one dashboard—automatically excluding applied jobs from your feed and alerting on top matches.",
              },
            ].map((feature) => (
              <div
                key={feature.num}
                className="rounded-2xl bg-[#161618] border border-[#E1E0CC]/10 p-6 flex flex-col justify-between hover:border-[#E1E0CC]/25 transition-colors"
              >
                <div>
                  <span className="text-[11px] font-mono text-[#E1E0CC]/50">{feature.num}</span>
                  <h4 className="mt-2 text-base sm:text-lg font-medium text-[#E1E0CC]">
                    {feature.title}
                  </h4>
                  <p className="mt-2 text-xs sm:text-sm text-gray-400 leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: TECHNICAL DOCUMENTATION */}
      <section className="bg-black py-24 px-6 border-t border-[#E1E0CC]/10 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="inline-flex items-center gap-2 text-[#E1E0CC]/70 text-[10px] sm:text-xs font-mono uppercase tracking-widest mb-3">
                <BookOpen className="w-3.5 h-3.5" />
                ENGINEERING &amp; ARCHITECTURE
              </span>
              <h2 className="text-2xl sm:text-4xl font-medium tracking-tight text-[#E1E0CC]">
                Technical Documentation
              </h2>
              <p className="mt-3 text-xs sm:text-sm md:text-base text-gray-400 max-w-2xl">
                Explore how we built OpportuneAI under the hood—from vector math and prompt-injection
                sandboxing to stealth CDP ingestion, Redis caching, and RQ worker queues.
              </p>
            </div>
            <Link
              to="/documentation"
              className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E1E0CC] hover:bg-[#DEDBC8] text-black text-xs sm:text-sm font-medium transition-all w-fit shrink-0"
            >
              <span>Explore all docs</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {TECHNICAL_DOCS.map((doc) => (
              <Link
                key={doc.slug}
                to="/documentation/$slug"
                params={{ slug: doc.slug }}
                className="group rounded-2xl bg-[#141416] border border-[#E1E0CC]/10 overflow-hidden flex flex-col justify-between hover:border-[#E1E0CC]/30 transition-all"
              >
                <div>
                  <div className="aspect-video w-full overflow-hidden bg-[#111113] border-b border-[#E1E0CC]/10 relative">
                    <img
                      src={doc.heroImage}
                      alt={doc.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/75 border border-white/10 text-[10px] font-mono text-[#E1E0CC]">
                      {doc.number} · {doc.category}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-base font-medium text-[#E1E0CC] group-hover:text-white transition-colors">
                      {doc.title}
                    </h3>
                    <p className="mt-2 text-xs text-gray-400 leading-relaxed line-clamp-2">
                      {doc.summary}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[#E1E0CC]/10 flex items-center justify-between text-xs text-[#E1E0CC]/80">
                  <span>{doc.readTime}</span>
                  <span className="inline-flex items-center gap-1 group-hover:text-[#E1E0CC]">
                    Read architecture
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-12 px-6 border-t border-[#E1E0CC]/10 bg-black relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold tracking-wider" style={{ color: "#E1E0CC" }}>
              OPPORTUNEAI
            </span>
            <nav className="flex gap-4 text-xs font-medium text-gray-500">
              <Link to="/privacy" className="hover:text-[#E1E0CC] transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-[#E1E0CC] transition-colors">
                Terms
              </Link>
              <Link to="/security" className="hover:text-[#E1E0CC] transition-colors">
                Security
              </Link>
              <Link to="/about" className="hover:text-[#E1E0CC] transition-colors">
                About
              </Link>
            </nav>
          </div>
          <div className="text-[10px] text-gray-500 font-medium tracking-wide uppercase">
            © 2026 LUCKYLINUX · All rights reserved
          </div>
        </div>
      </footer>
    </div>
  );
}
