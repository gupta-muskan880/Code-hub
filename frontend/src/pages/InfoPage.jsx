import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, Shield, FileText, Info, Code2 } from 'lucide-react'

const CONTENT = {
  about: {
    badge: 'About NexQode',
    icon: Info,
    title: 'Built for deliberate algorithmic practice',
    lead: 'NexQode combines a multi-language coding judge, progressive AI mentoring, structured DSA roadmaps, and mock technical interviews in one developer workspace.',
    sections: [
      {
        heading: 'Why NexQode',
        body: 'Preparing for technical interviews requires more than memorizing solutions. NexQode focuses on intuition building—progressive hints, Big-O reasoning, and structured approach validation before implementation.',
      },
      {
        heading: 'Core Stack',
        body: 'Powered by React, Tailwind CSS, Monaco Editor, Express, MongoDB (with local fallback storage), Piston/Judge0 execution, and Google Gemini / Groq AI mentoring.',
      },
    ],
  },
  contact: {
    badge: 'Contact',
    icon: Mail,
    title: 'Get in touch with the NexQode team',
    lead: 'Found a bug, want to suggest a problem pattern, or interested in contributing? Reach out through GitHub issues or repository discussions.',
    sections: [
      {
        heading: 'Open Source Contributions',
        body: 'Pull requests and issue reports are welcome directly on the official GitHub repository.',
      },
      {
        heading: 'Support & Feedback',
        body: 'You can also use the built-in AI Mentor or community discussion threads inside each problem page for technical questions.',
      },
    ],
  },
  privacy: {
    badge: 'Privacy Policy',
    icon: Shield,
    title: 'How NexQode handles your data',
    lead: 'NexQode collects only the account details and submission records needed to track your coding progress, streaks, bookmarks, and interview feedback.',
    sections: [
      {
        heading: 'Account & Session Storage',
        body: 'Authentication uses bcrypt-hashed passwords and short-lived JWT access tokens held in memory, with an HttpOnly cookie to keep you signed in. Theme preferences and draft editor code are stored locally in your browser via localStorage.',
      },
      {
        heading: 'Code & AI Requests',
        body: 'Code submitted for execution is sent to configured sandboxed runners (Piston/Judge0). Prompts sent to the AI Mentor or Mock Interviewer are processed only to generate responses.',
      },
    ],
  },
  terms: {
    badge: 'Terms of Service',
    icon: FileText,
    title: 'Platform usage terms',
    lead: 'By using NexQode, you agree to practice ethically, respect rate limits on code execution and AI endpoints, and avoid submitting malicious payloads.',
    sections: [
      {
        heading: 'Problem References',
        body: 'External links to LeetCode, GeeksforGeeks, HackerRank, CSES, AtCoder, and Codeforces are provided strictly as study references to original problem sources.',
      },
      {
        heading: 'Acceptable Use',
        body: 'Automated scraping, abuse of execution sandboxes, or attempts to bypass authentication or rate-limiting controls are prohibited.',
      },
    ],
  },
}

export default function InfoPage({ page = 'about' }) {
  const data = CONTENT[page] || CONTENT.about
  const IconComp = data.icon

  return (
    <div className="pt-16 min-h-screen bg-nq-bg text-nq-text">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-nq-muted hover:text-nq-text mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="rounded-2xl border border-nq-border bg-nq-card p-6 sm:p-9 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-nq-border bg-nq-surface text-xs font-semibold text-nq-accent-text">
            <IconComp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{data.badge}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{data.title}</h1>
          <p className="text-sm sm:text-base text-nq-muted leading-relaxed">{data.lead}</p>

          <div className="space-y-5 pt-2 border-t border-nq-border">
            {data.sections.map((sec) => (
              <div key={sec.heading} className="space-y-1.5">
                <h2 className="text-base font-bold text-nq-text">{sec.heading}</h2>
                <p className="text-sm text-nq-muted leading-relaxed">{sec.body}</p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-nq-border flex flex-wrap items-center gap-3">
            <a
              href="https://github.com/mg8881154-glitch/Code-hub"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-nq-border bg-nq-surface text-xs font-semibold text-nq-text hover:border-nq-border-strong"
            >
              <Code2 className="w-4 h-4 text-nq-accent-text" aria-hidden="true" />
              <span>View on GitHub</span>
            </a>
            <Link
              to="/problems"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-[#22D3EE] dark:text-[#0B1017] text-xs font-bold dark:hover:bg-[#38BDF8]"
            >
              <span>Explore Practice Hub</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
