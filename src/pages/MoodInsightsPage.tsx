import { useOutletContext } from 'react-router-dom'
import { MoodAnalyticsPanel } from '../components/mood/MoodAnalyticsPanel'
import { SectionHeading } from '../components/ui/SectionHeading'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'

export default function MoodInsightsPage() {
  const { profile } = useOutletContext<DashboardOutletContext>()

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="Patterns over time"
        title="Mood insights"
        description="A clear, gentle summary of the check-ins you have chosen to record—not a diagnosis."
      />
      <MoodAnalyticsPanel timezone={profile?.timezone ?? null} />
    </div>
  )
}
