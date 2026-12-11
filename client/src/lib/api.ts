import type { Pagination, Reading, Report, ReportType, Slot, User } from './types'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  if (response.status === 204) return undefined as T

  const data = (await response.json().catch(() => ({}))) as T & { error?: string }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data.error ?? 'Something went wrong. Please try again.',
    )
  }

  return data
}

export const api = {
  getMe: () => request<{ user: User }>('/auth/me'),

  login: (email: string, password: string) =>
    request<{ user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  register: (name: string, email: string, password: string) =>
    request<{ user: User }>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    }),

  logout: () => request<void>('/auth/logout', { method: 'POST' }),

  getReadings: (params: { date?: string; page?: number; limit?: number } = {}) => {
    const query = new URLSearchParams()
    if (params.date) query.set('date', params.date)
    if (params.page) query.set('page', String(params.page))
    if (params.limit) query.set('limit', String(params.limit))
    const suffix = query.size > 0 ? `?${query.toString()}` : ''
    return request<{ readings: Reading[]; pagination: Pagination }>(`/readings${suffix}`)
  },

  createReading: (input: { date: string; slot: Slot; value: number | string }) =>
    request<{ reading: Reading }>('/readings', { method: 'POST', body: input }),

  updateReading: (
    id: number,
    input: { date?: string; slot?: Slot; value?: number | string },
  ) => request<{ reading: Reading }>(`/readings/${id}`, { method: 'PUT', body: input }),

  deleteReading: (id: number) => request<void>(`/readings/${id}`, { method: 'DELETE' }),

  getReport: (type: ReportType, date: string) =>
    request<{ report: Report }>(`/reports/${type}?date=${encodeURIComponent(date)}`),
}
