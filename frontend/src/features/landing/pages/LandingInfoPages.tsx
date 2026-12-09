import React, { useEffect } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import {
  ArrowLeft,
  Code2,
  Database,
  ExternalLink,
  FileText,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { LandingNavbar } from '../components/LandingNavbar'
import {
  InteractiveAuroraField,
  RevealOnScroll,
  SeamlessScrollEffects,
  TiltSpotlightCard,
} from '../components/MotionPrimitives'

export type AllowedLandingDoc = 'terms' | 'privacy' | 'overview'

interface LocationGateState {
  allowedFromLanding?: AllowedLandingDoc
}

interface InfoPageShellProps {
  docKey: AllowedLandingDoc
  badge: string
  title: string
  subtitle: string
  icon: React.ReactNode
  children: React.ReactNode
}

/**
 * Shared standalone shell for landing sub-pages.
 * Access is strictly gated on navigating from the respective link on the landing page.
 */
const InfoPageShell: React.FC<InfoPageShellProps> = ({
  docKey,
  badge,
  title,
  subtitle,
  icon,
  children,
}) => {
  const location = useLocation()
  const state = (location.state as LocationGateState | null) ?? null
  const isAllowed = state?.allowedFromLanding === docKey

  useEffect(() => {
    if (isAllowed) {
      window.scrollTo(0, 0)
      document.title = `${title} | Team Resource Manager`
    }
  }, [isAllowed, title])

  if (!isAllowed) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-sans transition-colors">
      <LandingNavbar />
      <SeamlessScrollEffects />

      <InteractiveAuroraField className="min-h-[calc(100vh-5rem)] bg-gradient-to-b from-indigo-50/50 via-white to-transparent dark:from-slate-900/50 dark:via-slate-900 dark:to-slate-900 py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 text-xs font-bold text-primary dark:text-indigo-400 hover:border-primary/60 hover:-translate-x-0.5 transition-all shadow-xs mb-8"
            >
              <ArrowLeft size={15} />
              <span>Back to Landing Page</span>
            </Link>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80}>
            <TiltSpotlightCard maxTilt={1.5} className="rounded-3xl">
              <article className="rounded-3xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-gray-200/80 dark:border-slate-800 shadow-2xl p-6 sm:p-10 md:p-12 space-y-6 animate-panel-enter">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 text-xs font-extrabold uppercase tracking-wider text-primary dark:text-indigo-400">
                  {icon}
                  <span>{badge}</span>
                </div>

                <div>
                  <h1 className="text-3xl sm:text-4xl font-black text-gray-950 dark:text-white tracking-tight">
                    {title}
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-gray-500 dark:text-slate-400">
                    {subtitle}
                  </p>
                </div>

                <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200">
                  <Sparkles size={16} className="text-primary dark:text-indigo-400 shrink-0 mt-0.5" />
                  <p>
                    <strong className="font-bold">Personal Engineering Project:</strong> Team Resource Manager (TRM) is an open portfolio and demonstration application built by{' '}
                    <a
                      href="https://github.com/0ANSHKUMARSINGH4/Team-Resource-Manager"
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold underline hover:text-primary dark:hover:text-indigo-300"
                    >
                      Ansh Kumar Singh
                    </a>
                    .
                  </p>
                </div>

                <div className="space-y-4 text-sm sm:text-base text-gray-600 dark:text-slate-300 leading-relaxed pt-2">
                  {children}
                </div>

                <div className="pt-6 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-400 dark:text-slate-500">
                  <span>Team Resource Manager (TRM) • Personal Project Showcase</span>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 font-bold text-primary dark:text-indigo-400 hover:underline"
                  >
                    <ArrowLeft size={14} /> Return Home
                  </Link>
                </div>
              </article>
            </TiltSpotlightCard>
          </RevealOnScroll>
        </div>
      </InteractiveAuroraField>
    </div>
  )
}

export const TermsPage: React.FC = () => (
  <InfoPageShell
    docKey="terms"
    badge="Sandbox Usage Guidelines"
    title="Terms of Service"
    subtitle="Usage notes for this personal engineering showcase and demonstration sandbox."
    icon={<FileText size={14} />}
  >
    <p>
      By exploring Team Resource Manager (TRM), you understand that this website is a personal portfolio and technical demonstration project—not a commercial software-as-a-service offering.
    </p>
    <ul className="list-disc pl-5 space-y-2.5 text-sm">
      <li>
        <strong className="text-gray-900 dark:text-white">As-Is Availability:</strong> Provided strictly &ldquo;as-is&rdquo; for educational review and testing, with no commercial uptime guarantees or SLA commitments.
      </li>
      <li>
        <strong className="text-gray-900 dark:text-white">Shared Demo Sandbox:</strong> Demo credentials (<code className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-xs">admin@trm.com</code>) share a demonstration PostgreSQL database that may be reset or seeded again at any time.
      </li>
      <li>
        <strong className="text-gray-900 dark:text-white">No Confidential Data:</strong> Please avoid entering real personal, payroll, or confidential company information while testing forms.
      </li>
      <li>
        <strong className="text-gray-900 dark:text-white">Responsible Testing:</strong> Automated scraping, load testing, or abusive traffic against the free-tier Vercel/Render infrastructure is not permitted.
      </li>
    </ul>
  </InfoPageShell>
)

export const PrivacyPage: React.FC = () => (
  <InfoPageShell
    docKey="privacy"
    badge="Data & Local Storage"
    title="Privacy Policy"
    subtitle="Minimal data handling built around transparency for a personal developer demo."
    icon={<Lock size={14} />}
  >
    <p>
      Because Team Resource Manager (TRM) is an independent personal project rather than an ad-supported commercial product, data handling stays minimal and transparent:
    </p>
    <ul className="list-disc pl-5 space-y-2.5 text-sm">
      <li>
        <strong className="text-gray-900 dark:text-white">Zero Ad Trackers:</strong> No third-party advertising cookies, marketing pixels, or behavioral tracking scripts are used.
      </li>
      <li>
        <strong className="text-gray-900 dark:text-white">Browser Storage Only:</strong> Browser <code className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-xs">localStorage</code> keeps only your session JWT token, dark/light theme choice, and pinned App Drawer shortcuts.
      </li>
      <li>
        <strong className="text-gray-900 dark:text-white">Demo Database Records:</strong> Sample employee, project, and transaction entries created during evaluation live inside the demo PostgreSQL instance and can be removed directly via the UI.
      </li>
      <li>
        <strong className="text-gray-900 dark:text-white">Contact:</strong> Questions or deletion requests can be raised via the{' '}
        <a
          href="https://github.com/0ANSHKUMARSINGH4/Team-Resource-Manager"
          target="_blank"
          rel="noreferrer"
          className="text-primary dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1"
        >
          GitHub repository <ExternalLink size={12} />
        </a>
        .
      </li>
    </ul>
  </InfoPageShell>
)

export const OverviewPage: React.FC = () => (
  <InfoPageShell
    docKey="overview"
    badge="Architecture & Security"
    title="Project Overview"
    subtitle="How this personal full-stack CRM platform is architected and secured."
    icon={<ShieldCheck size={14} />}
  >
    <p>
      Team Resource Manager (TRM) is a personal full-stack enterprise CRM &amp; workforce operations project uniting employee directory intelligence, Kanban project delivery, milestone calendars, and financial ledger analytics.
    </p>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
      <div className="p-4 rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/50">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-xs mb-1.5">
          <Code2 size={15} className="text-primary" /> Frontend UI
        </div>
        <p className="text-xs text-gray-500 dark:text-slate-400">
          React 19, TypeScript, Vite, Tailwind CSS, TanStack Query &amp; Zustand deployed on Vercel.
        </p>
      </div>
      <div className="p-4 rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/50">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-xs mb-1.5">
          <Server size={15} className="text-emerald-500" /> Spring API
        </div>
        <p className="text-xs text-gray-500 dark:text-slate-400">
          Java 21 &amp; Spring Boot 3.4 REST backend with Spring Security 6, BCrypt hashing, and JJWT tokens.
        </p>
      </div>
      <div className="p-4 rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/50">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-xs mb-1.5">
          <Database size={15} className="text-violet-500" /> Data Layer
        </div>
        <p className="text-xs text-gray-500 dark:text-slate-400">
          PostgreSQL persistence managed via Flyway SQL migrations (v1–v4) and automated demo seeding.
        </p>
      </div>
    </div>
    <ul className="list-disc pl-5 space-y-2 text-sm">
      <li>Stateless JWT authentication secures all employee, project, and ledger API routes.</li>
      <li>Built as an open personal engineering project with an Offline Demo Mode fallback when the free-tier Render instance is waking from sleep.</li>
    </ul>
  </InfoPageShell>
)
