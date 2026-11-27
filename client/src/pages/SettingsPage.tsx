import {
  Database,
  IndianRupee,
  KeyRound,
  LogOut,
  Ruler,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import {
  Button,
  Field,
  PageHeader,
  SectionCard,
} from '../components/ui'

export default function SettingsPage() {
  const { user, refresh, logout } = useAuth()
  const { push } = useToast()
  const [profile, setProfile] = useState({
    name: '',
    phone: '',
    licenseNumber: '',
    licenseExpiry: '',
  })
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    if (!user) return
    setProfile({
      name: user.name,
      phone: user.phone ?? '',
      licenseNumber: user.licenseNumber ?? '',
      licenseExpiry: user.licenseExpiry?.slice(0, 10) ?? '',
    })
  }, [user])

  async function handleProfile(event: FormEvent) {
    event.preventDefault()
    setProfileError('')
    if (profile.name.trim().length < 2) {
      setProfileError('Enter your name.')
      return
    }
    setSavingProfile(true)
    try {
      await api('/profile', {
        method: 'PATCH',
        body: {
          name: profile.name.trim(),
          phone: profile.phone.trim() || null,
          licenseNumber: profile.licenseNumber.trim() || null,
          licenseExpiry: profile.licenseExpiry || null,
        },
      })
      await refresh()
      push({ title: 'Profile updated' })
    } catch (caught) {
      setProfileError(errorMessage(caught))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault()
    setPasswordError('')
    if (passwords.newPassword.length < 8) {
      setPasswordError('The new password must be at least 8 characters.')
      return
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('The two new passwords do not match.')
      return
    }
    setSavingPassword(true)
    try {
      await api('/profile/password', {
        method: 'POST',
        body: {
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        },
      })
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
      push({ title: 'Password changed' })
    } catch (caught) {
      setPasswordError(errorMessage(caught))
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Business"
        title="Settings"
        description="Your driver profile, security and the rules of this ledger."
      />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <SectionCard
            title="Driver profile"
            description="These details appear on your account and licence reminders."
          >
            <form onSubmit={handleProfile} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" required>
                  <div className="relative">
                    <UserRound
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                    />
                    <input
                      className="field pl-9"
                      value={profile.name}
                      onChange={(event) =>
                        setProfile((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                    />
                  </div>
                </Field>
                <Field label="Email" hint="Your sign-in email cannot be changed here.">
                  <input className="field" value={user?.email ?? ''} disabled />
                </Field>
                <Field label="Phone">
                  <input
                    className="field"
                    value={profile.phone}
                    onChange={(event) =>
                      setProfile((current) => ({
                        ...current,
                        phone: event.target.value,
                      }))
                    }
                    placeholder="+91 98400 12345"
                  />
                </Field>
                <Field label="Licence number">
                  <input
                    className="field"
                    value={profile.licenseNumber}
                    onChange={(event) =>
                      setProfile((current) => ({
                        ...current,
                        licenseNumber: event.target.value,
                      }))
                    }
                    placeholder="TN0120190004821"
                  />
                </Field>
                <Field label="Licence expiry" hint="Adds a reminder on your dashboard.">
                  <input
                    type="date"
                    className="field"
                    value={profile.licenseExpiry}
                    onChange={(event) =>
                      setProfile((current) => ({
                        ...current,
                        licenseExpiry: event.target.value,
                      }))
                    }
                  />
                </Field>
              </div>

              {profileError && (
                <div className="rounded-xl border border-coral/20 bg-coral-soft px-3.5 py-3 text-xs font-medium text-coral">
                  {profileError}
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" loading={savingProfile}>
                  Save profile
                </Button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            title="Password"
            description="Use at least 8 characters. You will stay signed in on this device."
          >
            <form onSubmit={handlePassword} className="space-y-3">
              <Field label="Current password" required>
                <div className="relative">
                  <KeyRound
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                  />
                  <input
                    type="password"
                    className="field pl-9"
                    value={passwords.currentPassword}
                    onChange={(event) =>
                      setPasswords((current) => ({
                        ...current,
                        currentPassword: event.target.value,
                      }))
                    }
                    autoComplete="current-password"
                  />
                </div>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="New password" required>
                  <input
                    type="password"
                    className="field"
                    value={passwords.newPassword}
                    onChange={(event) =>
                      setPasswords((current) => ({
                        ...current,
                        newPassword: event.target.value,
                      }))
                    }
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Confirm new password" required>
                  <input
                    type="password"
                    className="field"
                    value={passwords.confirmPassword}
                    onChange={(event) =>
                      setPasswords((current) => ({
                        ...current,
                        confirmPassword: event.target.value,
                      }))
                    }
                    autoComplete="new-password"
                  />
                </Field>
              </div>

              {passwordError && (
                <div className="rounded-xl border border-coral/20 bg-coral-soft px-3.5 py-3 text-xs font-medium text-coral">
                  {passwordError}
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="secondary"
                  loading={savingPassword}
                >
                  Change password
                </Button>
              </div>
            </form>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Account">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-sm font-bold text-brand-dark">
                {user?.name
                  ?.split(' ')
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join('')}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user?.name}</p>
                <p className="truncate text-[11px] text-ink-faint">{user?.email}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-line-soft pt-4 text-[11px]">
              <div className="flex justify-between">
                <span className="text-ink-faint">Member since</span>
                <span className="text-ink">{formatDate(user?.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-faint">Account type</span>
                <span className="text-ink">Single driver</span>
              </div>
            </div>
            <Button
              variant="secondary"
              icon={LogOut}
              className="mt-4 w-full"
              onClick={logout}
            >
              Sign out
            </Button>
          </SectionCard>

          <SectionCard title="This ledger">
            <div className="space-y-3">
              {[
                {
                  icon: IndianRupee,
                  label: 'Currency',
                  value: 'Indian rupee (₹)',
                },
                {
                  icon: Ruler,
                  label: 'Distance',
                  value: 'Kilometres',
                },
                {
                  icon: Database,
                  label: 'Storage',
                  value: 'PostgreSQL',
                },
                {
                  icon: ShieldCheck,
                  label: 'Commission tracking',
                  value: 'None — no platform cuts',
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper text-ink-faint">
                    <item.icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs text-ink">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <div className="rounded-2xl border border-line bg-paper-deep/50 p-4">
            <p className="text-[11px] font-semibold text-ink">Three ways to work</p>
            <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-ink-soft">
              <li>· Your own car, driven by you</li>
              <li>· Your own car, sent out with a hired driver</li>
              <li>· Someone else’s car, driven by you</li>
            </ul>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
              Driver fees reduce net earnings automatically. Acting-driver trips
              carry no fuel or vehicle cost.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
