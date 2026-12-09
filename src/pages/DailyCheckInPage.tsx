import { useOutletContext } from 'react-router-dom'
import { MoodCheckInPanel } from '../components/mood/MoodCheckInPanel'
import { SectionHeading } from '../components/ui/SectionHeading'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'

export default function DailyCheckInPage() {
  const {
    profile,
    isTimezoneReady,
    timezoneError,
    ensureProfileTimezone,
  } = useOutletContext<DashboardOutletContext>()

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="A moment for yourself"
        title="Daily check-in"
        description="Notice what is here today, at your own pace. Your reflections are private to your account."
      />
      <MoodCheckInPanel
        isTimezoneReady={isTimezoneReady}
        timezoneError={timezoneError}
        timezone={profile?.timezone ?? null}
        ensureProfileTimezone={ensureProfileTimezone}
      />
    </div>
  )
}
