import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReadingFormDialog } from './reading-form-dialog'
import { api } from '@/lib/api'

vi.mock('@/lib/api', () => ({
  api: {
    createReading: vi.fn(),
    updateReading: vi.fn(),
  },
}))

const createReading = vi.mocked(api.createReading)

function renderDialog(overrides: Partial<Parameters<typeof ReadingFormDialog>[0]> = {}) {
  const props = {
    open: true,
    onOpenChange: vi.fn(),
    date: '2026-12-10',
    reading: null,
    readings: [],
    initialSlot: null,
    onSaved: vi.fn(),
    ...overrides,
  }

  render(<ReadingFormDialog {...props} />)
  return props
}

describe('ReadingFormDialog', () => {
  beforeEach(() => {
    createReading.mockReset()
    createReading.mockResolvedValue({
      reading: {
        id: 1,
        date: '2026-12-10',
        slot: 'morning',
        value: 112,
      },
    })
  })

  it('asks for a value before submitting', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Add reading' }))

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument()
    expect(createReading).not.toHaveBeenCalled()
  })

  it('rejects values outside 40 to 600', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.type(screen.getByLabelText('Glucose value'), '39')
    await user.click(screen.getByRole('button', { name: 'Add reading' }))

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument()
    expect(createReading).not.toHaveBeenCalled()
  })

  it('saves a valid reading and closes the dialog', async () => {
    const user = userEvent.setup()
    const props = renderDialog()

    await user.type(screen.getByLabelText('Glucose value'), '112')
    await user.click(screen.getByRole('button', { name: 'Add reading' }))

    await waitFor(() =>
      expect(createReading).toHaveBeenCalledWith({
        date: '2026-12-10',
        slot: 'morning',
        value: 112,
      }),
    )
    expect(props.onSaved).toHaveBeenCalled()
    expect(props.onOpenChange).toHaveBeenCalledWith(false)
  })
})
