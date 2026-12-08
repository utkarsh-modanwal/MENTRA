import type { ReactNode } from 'react'

type SectionHeadingProps = {
  eyebrow: string
  title: ReactNode
  description?: string
  centered?: boolean
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
}: SectionHeadingProps) {
  return (
    <div className={`max-w-2xl ${centered ? 'mx-auto text-center' : ''}`}>
      <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-forest">
        {eyebrow}
      </p>
      <h2 className="font-display text-4xl leading-[1.08] tracking-[-0.035em] text-ink sm:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg">
          {description}
        </p>
      )}
    </div>
  )
}
