const TOKEN_KEY = 'cabledger.token'

let token: string | null = localStorage.getItem(TOKEN_KEY)

export function getToken() {
  return token
}

export function setToken(value: string | null) {
  token = value
  if (value) {
    localStorage.setItem(TOKEN_KEY, value)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Please try again.'
}

export class ApiError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

type ApiOptions = Omit<RequestInit, 'body'> & { body?: unknown }

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let body: BodyInit | undefined
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    body,
  })

  if (response.status === 401) {
    setToken(null)
    window.dispatchEvent(new Event('cab:unauthorized'))
  }

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.'
    let details: unknown
    try {
      const data = (await response.json()) as {
        error?: { message?: string; details?: unknown }
      }
      message = data.error?.message ?? message
      details = data.error?.details
    } catch {
      // Keep the fallback message when the response is not JSON.
    }
    throw new ApiError(message, response.status, details)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export async function downloadFile(path: string, filename: string) {
  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`/api${path}`, { headers })
  if (!response.ok) {
    throw new ApiError('Could not prepare the download', response.status)
  }
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
