import { useState } from 'react'
import { AlertTriangle, LoaderCircle, LogOut, ShieldCheck, Trash2 } from 'lucide-react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'
import { SectionHeading } from '../components/ui/SectionHeading'
import { useAuth } from '../auth/AuthContext'
import { getAuthErrorMessage } from '../lib/auth-errors'
import { supabase } from '../lib/supabase'

export default function SettingsPage() {
  const { user, acceptSession } = useAuth()
  const { profile, signOut } = useOutletContext<DashboardOutletContext>()
  const navigate = useNavigate()
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDeleteAccount() {
    if (!supabase) {
      setError('Account deletion is unavailable because Supabase is not configured.')
      return
    }
    if (!window.confirm('Permanently delete your MENTRA account and its associated profile, mood check-ins, and journal entries? This cannot be undone.')) return

    setIsDeletingAccount(true)
    setError(null)
    try {
      const { error: deleteError } = await supabase.functions.invoke('delete-account', {
        method: 'POST',
      })
      if (deleteError) throw deleteError

      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      acceptSession(null)
      if (signOutError) {
        setError(`Your account was deleted, but this browser session could not be cleared. Close this tab. ${getAuthErrorMessage(signOutError)}`)
        return
      }
      navigate('/', { replace: true })
    } catch (deleteError: unknown) {
      setError(getAuthErrorMessage(deleteError))
    } finally {
      setIsDeletingAccount(false)
    }
  }

  async function handleSignOut() {
    setError(null)
    try {
      await signOut()
    } catch (signOutError: unknown) {
      setError(getAuthErrorMessage(signOutError))
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="Your preferences"
        title="Settings"
        description="Manage your account access and understand how MENTRA protects your reflections."
      />
      <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl text-ink">Account</h2>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-paper p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Signed-in email</dt>
            <dd className="mt-2 break-all text-sm font-medium text-ink">{profile?.email || user?.email || 'Unavailable'}</dd>
          </div>
          <div className="rounded-2xl bg-paper p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Saved timezone</dt>
            <dd className="mt-2 text-sm font-medium text-ink">{profile?.timezone || 'Not set'}</dd>
            <Link to="/dashboard/profile" className="mt-2 inline-flex text-xs font-semibold text-forest hover:underline">Update timezone</Link>
          </div>
        </dl>
      </section>

      <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <ShieldCheck size={21} className="mt-1 shrink-0 text-forest" />
          <div>
            <h2 className="font-display text-2xl text-ink">Privacy</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
              Your mood check-ins and journal entries are scoped to your account with Supabase row-level security. MENTRA does not use your reflections to make diagnoses. You can review or remove your records from their respective pages.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl text-ink">Session</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">Sign out of MENTRA on this device.</p>
        <button type="button" onClick={() => void handleSignOut()} disabled={isDeletingAccount} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest hover:bg-sage-light disabled:opacity-60">
          <LogOut size={16} /> Sign out
        </button>
      </section>

      <section className="rounded-[28px] border border-[#d8a57e]/30 bg-[#fffaf6] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="mt-1 shrink-0 text-[#9a5a3f]" />
          <div className="flex-1">
            <h2 className="font-display text-2xl text-ink">Delete account</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
              This permanently removes your authentication account, profile, mood check-ins, and journal entries. This action cannot be undone.
            </p>
            {error && <p role="alert" className="mt-4 rounded-2xl bg-[#fff3ef] p-4 text-sm text-[#8a4435]">{error}</p>}
            <button type="button" onClick={() => void handleDeleteAccount()} disabled={isDeletingAccount} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#8a4435] px-5 text-sm font-semibold text-white hover:bg-[#73382c] disabled:opacity-60">
              {isDeletingAccount ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
              {isDeletingAccount ? 'Deleting account…' : 'Permanently delete account'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
