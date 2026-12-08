import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'

export function RouteErrorPage() {
  const error = useRouteError()
  const title = isRouteErrorResponse(error)
    ? `${error.status} — ${error.statusText || 'Something went wrong'}`
    : 'We hit a quiet moment.'

  return (
    <section className="grid min-h-screen place-items-center bg-paper px-5 py-16 text-center">
      <div className="max-w-md">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">MENTRA</p>
        <h1 className="mt-4 font-display text-4xl text-ink">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          This page could not be displayed. Try returning home and starting again.
        </p>
        <Link to="/" className="mt-7 inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark">
          Return home
        </Link>
      </div>
    </section>
  )
}
