import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="grid min-h-[60vh] place-items-center px-5 py-16 text-center">
      <div className="max-w-md">
        <p className="font-display text-7xl text-forest/35">404</p>
        <h1 className="mt-4 font-display text-4xl text-ink">A little off the path.</h1>
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          We could not find that page, but there is always a way back to center.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark"
        >
          <ArrowLeft size={15} /> Back to MENTRA
        </Link>
      </div>
    </section>
  )
}
