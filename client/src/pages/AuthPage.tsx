import {
  ArrowRight,
  BarChart3,
  LockKeyhole,
  Mail,
  Phone,
  ReceiptText,
  Route,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api, errorMessage } from '../lib/api'
import { Button, Field, Logo, Spinner } from '../components/ui'

type FormState = {
  name: string
  email: string
  phone: string
  password: string
  confirmPassword: string
}

const initialForm: FormState = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
}

export default function AuthPage() {
  const { user, login, setup } = useAuth()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [form, setForm] = useState<FormState>(initialForm)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    api<{ needsSetup: boolean }>('/auth/status')
      .then((response) => {
        if (active) setNeedsSetup(response.needsSetup)
      })
      .catch(() => {
        if (active) setNeedsSetup(false)
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (user) return <Navigate to="/" replace />

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (needsSetup) {
      if (form.name.trim().length < 2) {
        setError('Enter your name to continue.')
        return
      }
      if (form.password.length < 8) {
        setError('Choose a password with at least 8 characters.')
        return
      }
      if (form.password !== form.confirmPassword) {
        setError('The two passwords do not match.')
        return
      }
    }

    setSubmitting(true)
    try {
      if (needsSetup) {
        await setup({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          password: form.password,
        })
      } else {
        await login(form.email.trim(), form.password)
      }
      navigate('/', { replace: true })
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.08fr_0.92fr]">
      <div className="relative hidden overflow-hidden bg-[#12201c] p-10 lg:flex lg:flex-col xl:p-14">
        <div className="absolute -left-24 top-24 h-80 w-80 rounded-full bg-[#0e7c66]/30 blur-[100px]" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#dfa03c]/15 blur-[110px]" />

        <div className="relative z-10">
          <Logo light />
        </div>

        <div className="relative z-10 mt-auto max-w-xl pb-8">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9ae3ce]">
            <ShieldCheck size={13} /> Built for one driver
          </p>
          <h1 className="text-[42px] font-extrabold leading-[1.02] tracking-[-0.05em] text-white xl:text-[52px]">
            Every trip.
            <br />
            Every rupee.
            <br />
            <span className="text-[#7fd6bd]">One clear ledger.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/50">
            Track your own car, the days you drive someone else’s, and every
            fuel bill and service in between.
          </p>

          <div className="mt-9 space-y-4">
            {[
              {
                icon: Route,
                title: 'Three ways of working',
                text: 'Own car, own car with a hired driver, or acting driver.',
              },
              {
                icon: ReceiptText,
                title: 'One money trail',
                text: 'Fares, tips, driver fees, fuel, EMI and repairs.',
              },
              {
                icon: BarChart3,
                title: 'Profit, not guesswork',
                text: 'See net earnings and real profit by vehicle and month.',
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-[#7fd6bd]">
                  <item.icon size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs text-white/40">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 border-t border-white/10 pt-6 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/30">
          <span>INR · ₹</span>
          <span>Kilometres</span>
          <span>PostgreSQL</span>
          <span className="ml-auto">No commissions</span>
        </div>
      </div>

      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-12 xl:px-20">
        <div className="lg:hidden">
          <Logo />
        </div>

        <div className="my-auto w-full max-w-[420px] self-center py-10">
          {checking ? (
            <Spinner className="py-24" />
          ) : (
            <>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">
                {needsSetup ? 'First-time setup' : 'Driver sign in'}
              </p>
              <h2 className="mt-2 text-[30px] font-extrabold tracking-[-0.045em] text-ink">
                {needsSetup ? 'Set up your console' : 'Welcome back.'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {needsSetup
                  ? 'Create the single driver account that owns this ledger.'
                  : 'Sign in to see today’s earnings and your garage.'}
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                {needsSetup && (
                  <Field label="Your name" required>
                    <div className="relative">
                      <UserRound
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                      />
                      <input
                        className="field pl-10"
                        value={form.name}
                        onChange={(event) => update('name', event.target.value)}
                        placeholder="Arun Kumar"
                        autoComplete="name"
                        autoFocus
                      />
                    </div>
                  </Field>
                )}

                <Field label="Email" required>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                    />
                    <input
                      type="email"
                      className="field pl-10"
                      value={form.email}
                      onChange={(event) => update('email', event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      autoFocus={!needsSetup}
                    />
                  </div>
                </Field>

                {needsSetup && (
                  <Field label="Phone" hint="Optional, used on trip records.">
                    <div className="relative">
                      <Phone
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                      />
                      <input
                        className="field pl-10"
                        value={form.phone}
                        onChange={(event) => update('phone', event.target.value)}
                        placeholder="+91 98400 12345"
                        autoComplete="tel"
                      />
                    </div>
                  </Field>
                )}

                <Field
                  label="Password"
                  required
                  hint={needsSetup ? 'At least 8 characters.' : undefined}
                >
                  <div className="relative">
                    <LockKeyhole
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                    />
                    <input
                      type="password"
                      className="field pl-10"
                      value={form.password}
                      onChange={(event) => update('password', event.target.value)}
                      placeholder="••••••••"
                      autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    />
                  </div>
                </Field>

                {needsSetup && (
                  <Field label="Confirm password" required>
                    <div className="relative">
                      <LockKeyhole
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                      />
                      <input
                        type="password"
                        className="field pl-10"
                        value={form.confirmPassword}
                        onChange={(event) =>
                          update('confirmPassword', event.target.value)
                        }
                        placeholder="••••••••"
                        autoComplete="new-password"
                      />
                    </div>
                  </Field>
                )}

                {error && (
                  <div className="rounded-xl border border-coral/20 bg-coral-soft px-3.5 py-3 text-xs font-medium leading-relaxed text-coral">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  loading={submitting}
                  icon={needsSetup ? ArrowRight : undefined}
                >
                  {needsSetup ? 'Create my console' : 'Sign in'}
                  {!needsSetup && <ArrowRight size={16} />}
                </Button>
              </form>

              <div className="mt-6 flex items-start gap-2 rounded-xl border border-line bg-white/60 p-3 text-[11px] leading-relaxed text-ink-faint">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-brand" />
                <p>
                  Single-driver mode. Your data stays in your own PostgreSQL
                  database. There are no platform commissions in this ledger.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
