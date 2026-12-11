import type { Slot } from './glucose'

export type { Slot }

export type AuthMode = 'login' | 'register'

export type User = {
  id: number
  name: string
  email: string
  createdAt: string
}

export type Reading = {
  id: number
  date: string
  slot: Slot
  value: number
  createdAt?: string
  updatedAt?: string
}

export type Pagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type ReportType = 'daily' | 'month-to-date' | 'monthly'

export type Report = {
  type: ReportType
  date: string
  from: string
  to: string
  label: string
  stats: {
    highest: number | null
    lowest: number | null
    average: number | null
    count: number
  }
  readings: Reading[]
}
