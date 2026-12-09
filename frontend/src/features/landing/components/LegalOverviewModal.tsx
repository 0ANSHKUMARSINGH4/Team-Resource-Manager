import React from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  ArrowLeft,
  X,
  Code2,
  Database,
  Server,
} from 'lucide-react'

export type InfoDocTab = 'terms' | 'privacy' | 'overview'

interface TabMeta {
  id: InfoDocTab
  label: string
  subtitle: string
  icon: React.ReactNode
}

const TABS: TabMeta[] = [
  {
    id: 'overview',
    label: 'Project Overview',
    subtitle: 'Architecture & personal project summary',
    icon: <ShieldCheck size={15} />,
  },
  {
    id: 'terms',
    label: 'Terms of Service',
    subtitle: 'Sandbox usage guidelines',
    icon: <FileText size={15} />,
  },
  {
    id: 'privacy',
    label: 'Privacy Policy',
    subtitle: 'Data, cookies & demo storage',
    icon: <Lock size={15} />,
  },
]

interface LegalOverviewBodyProps {
  activeTab: InfoDocTab
  onSelectTab: (tab: InfoDocTab) => void
}

export const LegalOverviewBody: React.FC<LegalOverviewBodyProps> = ({
  activeTab,
  onSelectTab,
}) => {
  return (
    <div>
      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-gray-100 dark:bg-slate-800/80 mb-6">
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-primary dark:text-indigo-400 shadow-sm'
                  : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Personal Project Context Callout */}
      <div className="mb-6 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3 flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-200">
        <Sparkles size={16} className="text-primary dark:text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Personal Engineering Project:</span> Team Resource Manager (TRM) is an open portfolio and demonstration application built by{' '}
          <a
            href="https://github.com/0ANSHKUMARSINGH4/Team-Resource-Manager"
            target="_blank"
            rel="noreferrer"
            className="font-bold underline hover:text-primary dark:hover:text-indigo-300"
          >
            Ansh Kumar Singh
          </a>
          . All features are live for hands-on evaluation and testing.
        </div>
      </div>

      {/* Active Document Content */}
      <div key={activeTab} className="animate-panel-enter space-y-4 text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
        {activeTab === 'overview' && (
          <>
            <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
              Security & Architecture Overview
            </h3>
            <p>
              Team Resource Manager (TRM) is a full-stack enterprise CRM and workforce resource management demonstration project combining employee intelligence, Kanban sprint tracking, and financial ledger analytics.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/50">
                <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-xs mb-1">
                  <Code2 size={14} className="text-primary" /> Frontend UI
                </div>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  React 19, TypeScript, Vite, Tailwind CSS, TanStack Query &amp; Zustand hosted on Vercel.
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/50">
                <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-xs mb-1">
                  <Server size={14} className="text-emerald-500" /> Spring API
                </div>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Java 21 &amp; Spring Boot 3.4 REST backend with Spring Security 6, BCrypt hashing, and JJWT tokens.
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/50">
                <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-xs mb-1">
                  <Database size={14} className="text-violet-500" /> Data Layer
                </div>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  PostgreSQL persistence managed with Flyway SQL migrations (v1–v4) and automatic demo data seeding.
                </p>
              </div>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Stateless JWT authentication protects all read/write CRM endpoints while keeping health checks lightweight.</li>
              <li>Offline Demo Mode fallback allows read-only UI inspection even if the cloud backend is sleeping.</li>
              <li>Built strictly as a personal technical showcase; free-tier cloud hosting may sleep after 15 minutes of inactivity.</li>
            </ul>
          </>
        )}

        {activeTab === 'terms' && (
          <>
            <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
              Terms of Service (Demo &amp; Personal Project)
            </h3>
            <p>
              By accessing Team Resource Manager (TRM), you acknowledge that this site is a personal software engineering project intended strictly for demonstration, portfolio review, and educational testing.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong className="text-gray-900 dark:text-white">As-Is Availability:</strong> The application is provided &ldquo;as-is&rdquo; without commercial warranties, uptime guarantees, or service-level agreements.
              </li>
              <li>
                <strong className="text-gray-900 dark:text-white">Shared Demo Sandbox:</strong> Sample accounts (such as <code className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-xs">admin@trm.com</code>) operate on a shared demo database that may be reset or wiped at any time.
              </li>
              <li>
                <strong className="text-gray-900 dark:text-white">No Sensitive Data:</strong> Please do not upload confidential personal records, real payroll figures, or sensitive proprietary files into the demo forms.
              </li>
              <li>
                <strong className="text-gray-900 dark:text-white">Fair Use:</strong> Automated scraping, stress testing, or intentional disruption of the free-tier Render/Vercel deployment is prohibited.
              </li>
            </ul>
          </>
        )}

        {activeTab === 'privacy' && (
          <>
            <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
              Privacy Policy
            </h3>
            <p>
              Because TRM is a personal developer showcase rather than an ad-supported SaaS product, data collection is kept strictly minimal:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong className="text-gray-900 dark:text-white">No Trackers or Ads:</strong> TRM uses zero third-party advertising cookies, tracking pixels, or analytics brokers.
              </li>
              <li>
                <strong className="text-gray-900 dark:text-white">Local Browser Storage:</strong> Your browser&apos;s <code className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-xs">localStorage</code> stores only your authentication token, theme mode (dark/light), and UI preferences such as pinned App Drawer shortcuts.
              </li>
              <li>
                <strong className="text-gray-900 dark:text-white">Demo Database Records:</strong> Any employees, projects, or transactions you add while testing are stored in the project&apos;s PostgreSQL database solely to make CRUD features work and can be deleted anytime inside the UI.
              </li>
              <li>
                <strong className="text-gray-900 dark:text-white">Questions or Removal Requests:</strong> Reach out via the{' '}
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
          </>
        )}
      </div>
    </div>
  )
}

interface LegalOverviewModalProps {
  activeTab: InfoDocTab | null
  onSelectTab: (tab: InfoDocTab) => void
  onClose: () => void
}

export const LegalOverviewModal: React.FC<LegalOverviewModalProps> = ({
  activeTab,
  onSelectTab,
  onClose,
}) => {
  if (!activeTab) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-panel-enter"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 shadow-2xl p-6 sm:p-8 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-indigo-600 flex items-center justify-center text-white font-black text-xs shadow-md">
              TRM
            </div>
            <span className="font-extrabold text-base text-gray-950 dark:text-white">
              Team Resource Manager Info
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <LegalOverviewBody activeTab={activeTab} onSelectTab={onSelectTab} />

        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs text-gray-400 dark:text-slate-500">
          <span>Updated for Release 2.3 • Personal Project</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-primary text-white font-bold hover:bg-indigo-600 transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}

interface LegalInfoPageProps {
  initialTab: InfoDocTab
}

export const LegalInfoPage: React.FC<LegalInfoPageProps> = ({ initialTab }) => {
  const [tab, setTab] = React.useState<InfoDocTab>(initialTab)

  React.useEffect(() => {
    setTab(initialTab)
    window.scrollTo(0, 0)
  }, [initialTab])

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-slate-900 py-12 px-4 sm:px-6 transition-colors">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-primary dark:text-indigo-400 hover:underline mb-6"
        >
          <ArrowLeft size={16} /> Back to Landing Page
        </Link>
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xl p-6 sm:p-10">
          <LegalOverviewBody activeTab={tab} onSelectTab={setTab} />
        </div>
      </div>
    </div>
  )
}
