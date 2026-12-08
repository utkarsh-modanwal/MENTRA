import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Brand } from './Brand'

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
        <div className="grid gap-12 border-b border-white/15 pb-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Brand light />
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/65">
              A little more understanding, a little more room to breathe.
            </p>
          </div>
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white/45">
              Explore
            </p>
            <div className="flex flex-col items-start gap-3 text-sm text-white/75">
              <a className="hover:text-white" href="/#approach">Our approach</a>
              <a className="hover:text-white" href="/#how-it-works">How it works</a>
              <Link className="hover:text-white" to="/signup">Get started</Link>
            </div>
          </div>
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-white/45">
              Your space
            </p>
            <div className="flex flex-col items-start gap-3 text-sm text-white/75">
              <Link className="hover:text-white" to="/login">Log in</Link>
              <Link className="hover:text-white" to="/dashboard">Dashboard preview</Link>
              <Link className="hover:text-white" to="/signup">Get started</Link>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-5 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} MENTRA. A gentler way forward.</p>
          <div className="flex items-center gap-2">
            <Heart size={14} className="text-white/60" />
            <span>Made for your wellbeing.</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
