import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Brand } from './Brand'
import { Button } from '../ui/Button'

const navItems = [
  { label: 'The approach', href: '/#approach' },
  { label: 'How it works', href: '/#how-it-works' },
]

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="relative z-20 border-b border-ink/5 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand />

        <nav className="hidden items-center gap-9 md:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-sm font-medium text-ink-soft transition-colors hover:text-forest"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          <NavLink
            to="/login"
            className="text-sm font-semibold text-ink-soft transition-colors hover:text-forest"
          >
            Log in
          </NavLink>
          <Button to="/signup" className="min-h-11 px-5">
            Get started
          </Button>
        </div>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-sage md:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="absolute inset-x-0 top-full border-b border-ink/10 bg-paper px-5 pb-6 pt-2 shadow-lg md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={closeMenu}
                className="rounded-xl px-3 py-3 text-sm font-medium text-ink-soft hover:bg-sage-light"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/login"
              onClick={closeMenu}
              className="rounded-xl px-3 py-3 text-sm font-medium text-ink-soft hover:bg-sage-light"
            >
              Log in
            </Link>
            <Button to="/signup" className="mt-2" onClick={closeMenu}>
              Get started
            </Button>
          </div>
        </nav>
      )}
    </header>
  )
}
