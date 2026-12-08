import { Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="MENTRA home"
      className={`inline-flex items-center gap-2.5 font-semibold tracking-[0.16em] ${
        light ? 'text-white' : 'text-ink'
      }`}
    >
      <span
        className={`grid size-9 place-items-center rounded-full ${
          light ? 'bg-white/15' : 'bg-sage'
        }`}
      >
        <Sprout size={19} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="text-sm">MENTRA</span>
    </Link>
  )
}
