import { Outlet, useLocation } from 'react-router-dom'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

export function AppLayout() {
  const { pathname } = useLocation()
  const isDashboardPage =
    pathname === '/dashboard' || pathname.startsWith('/dashboard/')
  const isAccountPage = [
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
  ].includes(pathname)

  if (isDashboardPage) {
    return <Outlet />
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      {!isAccountPage && <SiteFooter />}
    </div>
  )
}
