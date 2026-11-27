import { ExternalLink, Loader2, Paperclip, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { api, errorMessage } from '../lib/api'
import { useToast } from '../contexts/ToastContext'

export function FileUpload({
  value,
  onChange,
  label = 'Attachment',
}: {
  value: string
  onChange: (url: string) => void
  label?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const { push } = useToast()

  async function handleFile(file: File | undefined) {
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await api<{ url: string }>('/uploads', {
        method: 'POST',
        body: formData,
      })
      onChange(response.url)
      push({ title: 'File attached', description: file.name })
    } catch (error) {
      push({
        title: 'Upload failed',
        description: errorMessage(error),
        tone: 'error',
      })
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <p className="label">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
      {value ? (
        <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
          <Paperclip size={15} className="shrink-0 text-brand" />
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-xs font-semibold text-brand hover:underline"
          >
            View attached file <ExternalLink size={12} />
          </a>
          <button
            type="button"
            onClick={() => onChange('')}
            className="icon-btn h-8 w-8 shrink-0 text-coral"
            aria-label="Remove attachment"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-white px-3 py-3 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Upload size={15} />
          )}
          {uploading ? 'Uploading…' : 'Attach a photo or PDF (max 10 MB)'}
        </button>
      )}
    </div>
  )
}
