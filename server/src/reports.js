export function summarize(readings) {
  if (readings.length === 0) {
    return { highest: null, lowest: null, average: null, count: 0 }
  }

  let highest = -Infinity
  let lowest = Infinity
  let sum = 0

  for (const reading of readings) {
    const value = Number(reading.value)
    highest = Math.max(highest, value)
    lowest = Math.min(lowest, value)
    sum += value
  }

  return {
    highest,
    lowest,
    average: Math.round((sum / readings.length) * 10) / 10,
    count: readings.length,
  }
}
