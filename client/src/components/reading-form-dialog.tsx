import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/feedback'
import { FieldError, Input, Label } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { api } from '@/lib/api'
import { formatShortDate, todayYmd } from '@/lib/date'
import { SLOTS, type Slot } from '@/lib/glucose'
import type { Reading } from '@/lib/types'

type FieldErrors = Partial<Record<'date' | 'slot' | 'value', string>>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: string
  reading: Reading | null
  readings: Reading[]
  initialSlot?: Slot | null
  onSaved: (date: string) => void
}

export function ReadingFormDialog({
  open,
  onOpenChange,
  date,
  reading,
  readings,
  initialSlot,
  onSaved,
}: Props) {
  const today = todayYmd()
  const [selectedDate, setSelectedDate] = useState(date)
  const [slot, setSlot] = useState('')
  const [value, setValue] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [dayReadings, setDayReadings] = useState<Reading[]>(readings)
  const [checkingDate, setCheckingDate] = useState(false)

  const usedSlots = useMemo(
    () => new Set(dayReadings.filter((item) => item.id !== reading?.id).map((item) => item.slot)),
    [dayReadings, reading?.id],
  )

  const availableSlots = useMemo(
    () => SLOTS.filter((option) => !usedSlots.has(option.id)),
    [usedSlots],
  )

  useEffect(() => {
    if (!open) return

    setSelectedDate(reading?.date ?? date)
    setValue(reading ? String(reading.value) : '')
    setErrors({})
    setFormError('')
  }, [open, reading, date])

  // The journal only knows one day. When the form date moves, look up that
  // day's slots so the picker cannot offer one that is already taken.
  useEffect(() => {
    if (!open) return

    if (!selectedDate || selectedDate === date) {
      setDayReadings(readings)
      setCheckingDate(false)
      return
    }

    let active = true
    setCheckingDate(true)
    api
      .getReadings({ date: selectedDate })
      .then((response) => {
        if (active) setDayReadings(response.readings)
      })
      .catch(() => {
        if (active) setDayReadings([])
      })
      .finally(() => {
        if (active) setCheckingDate(false)
      })

    return () => {
      active = false
    }
  }, [open, selectedDate, date, readings])

  useEffect(() => {
    if (!open) return

    setSlot((current) => {
      if (reading) {
        if (selectedDate === reading.date && availableSlots.some((option) => option.id === reading.slot)) {
          return reading.slot
        }
        return current && availableSlots.some((option) => option.id === current)
          ? current
          : (availableSlots[0]?.id ?? '')
      }

      // A different day starts from that day's first free slot.
      if (selectedDate !== date) return availableSlots[0]?.id ?? ''
      if (initialSlot && availableSlots.some((option) => option.id === initialSlot)) {
        return initialSlot
      }
      return current && availableSlots.some((option) => option.id === current)
        ? current
        : (availableSlots[0]?.id ?? '')
    })
  }, [open, reading, selectedDate, date, initialSlot, availableSlots])

  function validate() {
    const next: FieldErrors = {}
    const trimmedDate = selectedDate.trim()
    const trimmedValue = value.trim()

    if (!trimmedDate) next.date = 'Please choose a date.'
    else if (trimmedDate > today) next.date = 'Date cannot be in the future.'

    if (!slot) next.slot = 'Please choose a time slot.'

    if (!trimmedValue) next.value = 'Please enter a glucose value.'
    else {
      const numericValue = Number(trimmedValue)
      if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
        next.value = 'Value must be between 40 and 600 mg/dl.'
      }
    }

    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setPending(true)
    try {
      const input = {
        date: selectedDate,
        slot: slot as Slot,
        value: Number(value.trim()),
      }

      if (reading) {
        await api.updateReading(reading.id, input)
        toast.success('Reading updated.')
      } else {
        await api.createReading(input)
        toast.success('Reading added.')
      }

      onSaved(input.date)
      onOpenChange(false)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setPending(false)
    }
  }

  const isEditing = Boolean(reading)
  const noSlots = !checkingDate && availableSlots.length === 0 && !reading

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit reading' : 'Add a reading'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the date, time slot or glucose value.'
              : `Record one reading for ${selectedDate ? formatShortDate(selectedDate) : 'the selected date'}.`}
          </DialogDescription>
        </DialogHeader>

        <form className="mt-5 flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
          {formError ? <Alert variant="error">{formError}</Alert> : null}

          {noSlots ? (
            <Alert variant="info">
              You already have a reading in every time slot for this date.
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="reading-date">Date</Label>
              <Input
                id="reading-date"
                name="date"
                type="date"
                max={today}
                value={selectedDate}
                onChange={(event) => {
                  setSelectedDate(event.target.value)
                  setErrors((current) => ({ ...current, date: undefined }))
                }}
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? 'reading-date-error' : undefined}
              />
              <FieldError id="reading-date-error">{errors.date}</FieldError>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="reading-slot">Time slot</Label>
              <Select
                value={slot}
                onValueChange={(next) => {
                  setSlot(next)
                  setErrors((current) => ({ ...current, slot: undefined }))
                }}
              >
                <SelectTrigger
                  id="reading-slot"
                  aria-invalid={Boolean(errors.slot)}
                  aria-describedby={errors.slot ? 'reading-slot-error' : undefined}
                >
                  <SelectValue placeholder="Choose a slot" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {availableSlots.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldError id="reading-slot-error">{errors.slot}</FieldError>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="reading-value">Glucose value</Label>
            <div className="relative">
              <Input
                id="reading-value"
                name="value"
                type="number"
                inputMode="numeric"
                min={40}
                max={600}
                step={1}
                placeholder="e.g. 112"
                autoFocus
                value={value}
                onChange={(event) => {
                  setValue(event.target.value)
                  setErrors((current) => ({ ...current, value: undefined }))
                }}
                className="pr-16"
                aria-invalid={Boolean(errors.value)}
                aria-describedby={errors.value ? 'reading-value-error' : 'reading-value-hint'}
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[12px] font-medium text-muted-foreground">
                mg/dl
              </span>
            </div>
            {errors.value ? (
              <FieldError id="reading-value-error">{errors.value}</FieldError>
            ) : (
              <p id="reading-value-hint" className="text-[12px] text-muted-foreground">
                A whole number from 40 to 600. One reading per time slot.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending || noSlots || checkingDate}>
              {pending ? <Spinner /> : null}
              {pending ? 'Saving...' : isEditing ? 'Save changes' : 'Add reading'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
