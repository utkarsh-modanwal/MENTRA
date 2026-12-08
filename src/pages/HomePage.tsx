import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  Heart,
  Leaf,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { SectionHeading } from '../components/ui/SectionHeading'

const features = [
  {
    icon: MessageCircleHeart,
    title: 'Check in, your way',
    description:
      'A few thoughtful prompts help you name what is present—without pressure to have it all figured out.',
    color: 'bg-[#f3e7df] text-[#9a6748]',
  },
  {
    icon: BookOpen,
    title: 'Notice your patterns',
    description:
      'See the small connections between your days, your feelings, and the things that help you feel like you.',
    color: 'bg-lilac text-[#786b92]',
  },
  {
    icon: Leaf,
    title: 'Find gentle next steps',
    description:
      'Explore grounded practices that meet you where you are. No streaks, scores, or pressure to keep up.',
    color: 'bg-sage text-forest',
  },
]

const steps = [
  {
    number: '01',
    title: 'Pause for a moment',
    description: 'Take a gentle check-in whenever it feels right. A minute is enough.',
  },
  {
    number: '02',
    title: 'Put words to it',
    description: 'Capture what is on your mind with simple prompts and space to reflect.',
  },
  {
    number: '03',
    title: 'See what supports you',
    description: 'Over time, your reflections can help you notice what brings you back to yourself.',
  },
]

function MoodCard() {
  const bars = [35, 54, 43, 76, 57, 91, 67]

  return (
    <div
      className="relative mx-auto w-full max-w-[500px]"
      aria-label="Illustrative sample of the MENTRA reflection dashboard"
    >
      <div className="hero-orb absolute -inset-5 rounded-[42%] opacity-80 blur-[1px] sm:-inset-8" />
      <div className="soft-shadow relative rotate-[1deg] rounded-[26px] border border-white/80 bg-white/90 p-5 backdrop-blur sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-ink-soft/70">
              A sample of your space
            </p>
            <h2 className="mt-2 font-display text-2xl text-ink">A week in reflection</h2>
          </div>
          <span className="grid size-10 place-items-center rounded-full bg-sage-light text-forest">
            <Sparkles size={18} />
          </span>
        </div>

        <div className="mt-7 rounded-2xl bg-paper px-4 pb-4 pt-5 sm:px-5">
          <div className="flex items-center justify-between text-xs text-ink-soft">
            <span>Daily check-in rhythm</span>
            <span className="rounded-full bg-white px-3 py-1 font-medium text-forest">
              Sample week
            </span>
          </div>
          <div className="mt-5 flex h-28 items-end justify-between gap-2 sm:h-32">
            {bars.map((height, index) => (
              <div key={index} className="flex h-full flex-1 items-end justify-center">
                <div
                  className={`w-full max-w-8 rounded-full ${
                    index === 5 ? 'bg-forest' : 'bg-[#d5e0d4]'
                  }`}
                  style={{ height: `${height}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between px-1 text-[10px] font-medium text-ink-soft/70">
            <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-ink/5 bg-white px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f7e9dd] text-[#986c4a]">
            <Heart size={17} fill="currentColor" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-ink-soft">A reflection prompt</p>
            <p className="mt-1 truncate text-sm font-semibold text-ink">What helped me feel steady?</p>
          </div>
          <ArrowRight size={17} className="text-ink-soft/55" />
        </div>
      </div>

      <div className="absolute -left-7 top-16 hidden -rotate-6 items-center gap-2 rounded-full border border-white/80 bg-white px-4 py-3 text-xs font-semibold text-ink shadow-lg sm:flex">
        <span className="grid size-7 place-items-center rounded-full bg-sage-light text-forest">
          <Check size={14} />
        </span>
        Your pace, always
      </div>
      <div className="absolute -bottom-6 right-0 grid size-14 place-items-center rounded-full bg-[#f2d7c3] text-ink shadow-lg sm:-right-5">
        <Leaf size={22} strokeWidth={1.7} />
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <>
      <section className="overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-12 lg:pb-28 lg:pt-24">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-forest/10 bg-white/60 px-4 py-2 text-xs font-semibold text-forest">
              <span className="size-1.5 rounded-full bg-forest" />
              A softer way to understand yourself
            </div>
            <h1 className="font-display text-[3.55rem] leading-[0.99] tracking-[-0.045em] text-ink sm:text-7xl lg:text-[5.35rem]">
              Make space for the way you <em className="font-normal text-forest">feel.</em>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
              A calm place to check in with yourself, make sense of your patterns, and find a little more room to breathe.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to="/signup" className="group">
                Begin your check-in
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Button>
              <a
                href="#approach"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-ink-soft transition-colors hover:text-forest"
              >
                Get to know MENTRA <ArrowDown size={15} />
              </a>
            </div>
            <div className="mt-10 flex items-center gap-3 text-xs text-ink-soft">
              <span className="flex -space-x-2">
                <span className="grid size-8 place-items-center rounded-full border-2 border-paper bg-[#edd3bf] text-[10px] font-bold text-ink">M</span>
                <span className="grid size-8 place-items-center rounded-full border-2 border-paper bg-[#d7e3d6] text-[10px] font-bold text-ink">J</span>
                <span className="grid size-8 place-items-center rounded-full border-2 border-paper bg-[#e6dff0] text-[10px] font-bold text-ink">A</span>
              </span>
              <span>A thoughtful space, just for you.</span>
            </div>
          </div>
          <div className="relative py-4 sm:px-5 lg:px-0">
            <MoodCard />
          </div>
        </div>
      </section>

      <section id="approach" className="scroll-mt-20 bg-white/65 py-20 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-12 flex flex-col justify-between gap-8 md:mb-14 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="The MENTRA approach"
              title={<>Your mind deserves <em className="font-normal text-forest">kindness,</em> not another metric.</>}
            />
            <p className="max-w-sm text-sm leading-6 text-ink-soft md:pb-1">
              This is not about fixing yourself. It is about building a more understanding relationship with the person you already are.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description, color }, index) => (
              <article
                key={title}
                className="lift-on-hover rounded-[24px] border border-ink/5 bg-paper p-7 sm:p-8"
              >
                <div className={`mb-7 grid size-12 place-items-center rounded-2xl ${color}`}>
                  <Icon size={21} strokeWidth={1.8} />
                </div>
                <p className="mb-3 text-xs font-semibold tracking-[0.13em] text-ink-soft/65">
                  0{index + 1}
                </p>
                <h3 className="font-display text-2xl text-ink">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-ink-soft">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 py-20 sm:py-24 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:px-12">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <SectionHeading
              eyebrow="How it works"
              title={<>Small moments. <em className="font-normal text-forest">More understanding.</em></>}
              description="No big life overhaul. Just a few small moments of attention that add up to something meaningful."
            />
            <div className="mt-8">
              <Button to="/signup" variant="secondary">
                Explore your space <ArrowRight size={16} />
              </Button>
            </div>
          </div>
          <div className="divide-y divide-ink/10">
            {steps.map((step) => (
              <article key={step.number} className="grid gap-3 py-7 first:pt-0 sm:grid-cols-[72px_1fr] sm:gap-6 sm:py-9">
                <span className="font-display text-2xl text-forest/50">{step.number}</span>
                <div>
                  <h3 className="font-display text-2xl text-ink">{step.title}</h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-ink-soft">{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-12 lg:pb-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[30px] bg-forest px-7 py-14 text-white sm:px-12 sm:py-16 lg:px-16">
          <div className="absolute -right-10 -top-32 size-80 rounded-full border border-white/10" />
          <div className="absolute -right-1 top-8 size-44 rounded-full border border-white/10" />
          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.17em] text-white/70">
              <Sparkles size={15} /> A small beginning
            </div>
            <h2 className="font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">
              You can start right where you are.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-6 text-white/70 sm:text-base">
              Make a little space for yourself today. There is no perfect way to begin.
            </p>
            <Link
              to="/signup"
              className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-6 text-sm font-semibold text-forest transition-colors hover:bg-sage-light"
            >
              Find your quiet space <ArrowRight size={16} />
            </Link>
          </div>
          <div className="absolute bottom-8 right-12 hidden size-24 items-center justify-center rounded-full border border-white/20 text-white/80 lg:flex">
            <span className="font-display text-4xl">m.</span>
          </div>
        </div>
      </section>
    </>
  )
}
