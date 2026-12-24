import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Topic } from '@/lib/types'

export function useTopics() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data, error: err } = await supabase
        .from('topics')
        .select('*')
        .eq('active', true)
        .order('sort_order')
      if (!mounted) return
      if (err) setError(err.message)
      else setTopics((data as Topic[]) ?? [])
      setLoading(false)
    })()
    return () => {
      mounted = false
    }
  }, [])

  return { topics, loading, error }
}

/** Calendar date only, e.g. "Mon, Dec 22, 2026". For session dates use formatSessionWhen. */
export function formatDate(isoDate: string) {
  const d = new Date(`${isoDate}T12:00:00`)
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const CLOCK = String.raw`(\d{1,2})(?::([0-5]\d))?\s*([ap])\.?m\b\.?`
const START_OF_RANGE = String.raw`(?:(\d{1,2})(?::([0-5]\d))?\s*(?:([ap])\.?m\b\.?)?\s*(?:-|–|—|to)\s*)?`
const CENTRAL = String.raw`(?:\s*\(?(?:C[SD]?T|Central(?:\s+Time)?)\b\)?)?`
const TIME_NOTE = new RegExp(`^\\s*(?:at\\s+)?${START_OF_RANGE}${CLOCK}${CENTRAL}`, 'i')
const OTHER_ZONE = /^\s*\(?(?:[EMP][SD]?T|UTC|GMT|Eastern|Mountain|Pacific)\b/i

/**
 * Mentors type time_note by hand, so it can hold a clock time ("4pm"), a title ("Unit 1 review"),
 * or both. Split it, and never guess: anything that is not clearly a Central clock time is a label.
 */
export function splitTimeNote(note?: string | null): { time: string; label: string } {
  const text = note?.trim() ?? ''
  const m = TIME_NOTE.exec(text)
  if (!m) return { time: '', label: text }
  const rest = text.slice(m[0].length)
  const [, h1, m1, p1, h2, m2, p2] = m
  const validHour = (h: string) => Number(h) >= 1 && Number(h) <= 12
  if (OTHER_ZONE.test(rest) || !validHour(h2) || (h1 && !validHour(h1))) {
    return { time: '', label: text }
  }
  const clock = (h: string, min?: string) => `${Number(h)}:${min ?? '00'}`
  const end = `${clock(h2, m2)} ${p2.toUpperCase()}M`
  const start = h1 ? `${clock(h1, m1)}${p1 ? ` ${p1.toUpperCase()}M` : ''}–` : ''
  return { time: `${start}${end}`, label: rest.replace(/^[\s,;:·—–-]+/, '') }
}

/** "Mon, Dec 22, 2026 · 4:00 PM CT", or "Mon, Dec 22, 2026 CT" when no clock time is known. */
export function formatSessionWhen(isoDate: string, timeNote?: string | null) {
  const { time } = splitTimeNote(timeNote)
  return time ? `${formatDate(isoDate)} · ${time} CT` : `${formatDate(isoDate)} CT`
}

/** Course date range, e.g. "Mon, Jun 1, 2026 – Fri, Jun 26, 2026 CT". */
export function formatSessionRange(startIso: string, endIso: string) {
  return `${formatDate(startIso)} – ${formatDate(endIso)} CT`
}
