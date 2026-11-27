import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../lib/format'

type ToastTone = 'success' | 'error' | 'info'

type ToastInput = {
  title: string
  description?: string
  tone?: ToastTone
}

type ToastItem = ToastInput & { id: number; tone: ToastTone }

type ToastContextValue = {
  push: (toast: ToastInput) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const counter = useRef(0)

  const remove = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }, [])

  const push = useCallback(
    (toast: ToastInput) => {
      counter.current += 1
      const id = counter.current
      setItems((current) => [
        ...current.slice(-3),
        { ...toast, id, tone: toast.tone ?? 'success' },
      ])
      window.setTimeout(() => remove(id), 4500)
    },
    [remove],
  )

  const value = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-24 z-[120] flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end">
        {items.map((item) => {
          const Icon = icons[item.tone]
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-[0_18px_50px_-18px_rgba(20,32,28,0.35)]"
            >
              <span
                className={cn(
                  'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                  item.tone === 'success' && 'bg-brand-soft text-brand',
                  item.tone === 'error' && 'bg-coral-soft text-coral',
                  item.tone === 'info' && 'bg-slate-soft text-slate',
                )}
              >
                <Icon size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="text-ink-faint transition hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
