import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { PageBack } from '@/components/PageBack'
import { SubjectMenu } from '@/components/SubjectMenu'
import { useAuth } from '@/lib/auth'
import { formatSessionWhen, splitTimeNote } from '@/lib/hooks'
import { formatSlotTopics, SLOT_TOPICS_EMBED } from '@/lib/sessionTopics'
import { usePageView } from '@/lib/stats'
import { useSubject } from '@/lib/subject'
import {
  fetchAllSubjectLiveStats,
  hubStatsFor,
  subjectLooksEmpty,
  type SubjectLiveStats,
} from '@/lib/subjectStats'
import {
  areaForSubject,
  canSaveForSubject,
  getArea,
  getSubject,
  SUBJECT_AREAS,
  type SubjectArea,
} from '@/lib/subjects'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Booking } from '@/lib/types'

export function StudentHubPage() {
  usePageView('/students')

  return (
    <section className="section">
      <PageBack to="/" label="Back to home" />

      <div className="page-banner page-banner-student">
        <div className="badge-row">
          <span className="badge badge-green">Open to everyone</span>
        </div>
        <h1 className="page-title">Student hub</h1>
        <p className="lead" style={{ margin: 0, maxWidth: '42rem' }}>
          Choose Math or Science, then pick a course to browse free resources and enroll in live
          sessions with a mentor.
        </p>
      </div>

      <div className="card-grid-spacer">
        <div className="card-grid cols-2 area-grid">
          {SUBJECT_AREAS.map((area) => (
            <Link
              key={area.slug}
              to={`/students/${area.slug}`}
              className="card card-accent card-student subject-card-btn area-card"
            >
              <h2>{area.name}</h2>
              <p>{area.description}</p>
              <span className="btn btn-primary">Browse {area.name} courses</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function SubjectAreaPage({ area }: { area: SubjectArea }) {
  usePageView(`/students/${area.slug}`)

  return (
    <section className="section">
      <PageBack to="/students" label="Back to student hub" />

      <div className="page-banner page-banner-student">
        <div className="badge-row">
          <span className="badge badge-green">Open to everyone</span>
        </div>
        <h1 className="page-title">{area.name}</h1>
        <p className="lead" style={{ margin: 0, maxWidth: '42rem' }}>
          {area.description} Every course has the same tools, and new sessions and materials appear
          as mentors publish them.
        </p>
      </div>

      <div className="card-grid-spacer">
        <SubjectMenu slugs={area.subjectSlugs} getHref={(slug) => `/students/${slug}`} />
      </div>
    </section>
  )
}

function FeatureMeta({
  count,
  emptyHint,
  readyHint,
}: {
  count: number
  emptyHint: string
  readyHint: string
}) {
  return (
    <span className="hub-card-meta">
      {count === 0 ? (
        <>0 — {emptyHint}</>
      ) : (
        <>
          {count} {readyHint}
        </>
      )}
    </span>
  )
}

/** /students/:subjectSlug is either an area (math, science) or a course. */
export function StudentSubjectPage() {
  const { subjectSlug } = useParams<{ subjectSlug: string }>()
  const area = getArea(subjectSlug)
  return area ? <SubjectAreaPage key={area.slug} area={area} /> : <CoursePage />
}

function CoursePage() {
  const { subjectSlug } = useParams<{ subjectSlug: string }>()
  const subject = getSubject(subjectSlug)
  const { setSubjectSlug } = useSubject()
  const { user } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loadingEnroll, setLoadingEnroll] = useState(Boolean(user && isSupabaseConfigured))
  const [live, setLive] = useState<SubjectLiveStats | null>(null)

  useEffect(() => {
    if (subjectSlug && getSubject(subjectSlug)) {
      setSubjectSlug(subjectSlug)
    }
  }, [subjectSlug, setSubjectSlug])

  useEffect(() => {
    if (!subject) return
    let mounted = true
    void fetchAllSubjectLiveStats().then((all) => {
      if (mounted) setLive(all[subject.slug] ?? null)
    })
    return () => {
      mounted = false
    }
  }, [subject])

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setBookings([])
      setLoadingEnroll(false)
      return
    }

    let mounted = true
    ;(async () => {
      const { data } = await supabase
        .from('bookings')
        .select(
          `*, availability_slots(*, ${SLOT_TOPICS_EMBED}, profiles!availability_slots_tutor_id_fkey(display_name))`,
        )
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
      if (!mounted) return
      setBookings((data as Booking[]) ?? [])
      setLoadingEnroll(false)
    })()

    return () => {
      mounted = false
    }
  }, [user])

  usePageView(subject ? `/students/${subject.slug}` : '/students')

  if (!subject) {
    return <Navigate to="/students" replace />
  }

  const stats = hubStatsFor(
    subject,
    live ?? { upcoming: 0, past: 0, courses: 0, openQuestions: 0 },
  )
  const comingSoon = subjectLooksEmpty(stats)
  const area = areaForSubject(subject.slug)

  const today = new Date().toISOString().slice(0, 10)
  const activeBookings = bookings.filter((b) => b.availability_slots?.status !== 'cancelled')
  const upcoming = activeBookings
    .filter((b) => {
      const d = b.availability_slots?.session_date
      return d && d >= today
    })
    .sort((a, b) =>
      (a.availability_slots?.session_date ?? '').localeCompare(
        b.availability_slots?.session_date ?? '',
      ),
    )
  const attended = activeBookings.filter((b) => {
    const d = b.availability_slots?.session_date
    return d && d < today
  })
  const enrolled = activeBookings.length > 0
  const nextSession = upcoming[0]?.availability_slots
  const schedulePath = `/students/${subject.slug}/schedule`
  const resourcesPath = `/students/resources/${subject.slug}`
  const pastPath = `/students/${subject.slug}/past`
  const questionsPath = `/students/${subject.slug}/questions`
  const coursesPath = `/students/${subject.slug}/courses`
  const tests = subject.resources.filter((item) => item.kind === 'test' && !item.comingSoon)
  const hasTests = tests.length > 0

  return (
    <section className="section">
      <PageBack
        to={area ? `/students/${area.slug}` : '/students'}
        label={`Back to ${area?.name ?? 'student hub'}`}
      />

      <div className="subject-hub-head">
        <div className="subject-hub-head-top">
          <div className="badge-row">
            <span className="badge badge-blue">{subject.name}</span>
            {enrolled && <span className="badge badge-green">Enrolled</span>}
            {comingSoon && <span className="badge">Coming soon</span>}
          </div>
          <h1>{subject.shortName}</h1>
        </div>
        <p className="subject-hub-desc">
          {subject.description}
          {comingSoon
            ? ' Sessions and materials will appear here.'
            : null}
        </p>
      </div>

      <div className="card-grid cols-2 subject-hub-grid">
        <article className="card card-accent card-student stack">
          <div className="hub-card-head">
            <h3>Sessions &amp; courses</h3>
            <span className="hub-card-meta">
              {stats.courses + stats.upcoming + stats.past === 0 ? (
                <>0 sessions yet</>
              ) : (
                <>
                  {stats.courses > 0 && (
                    <>
                      {stats.courses} {stats.courses === 1 ? 'course' : 'courses'} ·{' '}
                    </>
                  )}
                  {stats.upcoming + stats.past}{' '}
                  {stats.upcoming + stats.past === 1 ? 'session' : 'sessions'}
                  {' · '}
                  {stats.upcoming} up · {stats.past} past
                </>
              )}
            </span>
          </div>
          <p className="hub-card-blurb">
            Bootcamps unlock every linked session; standalone live and past stay on the public lists.
          </p>
          <div className="btn-group">
            <Link className="btn btn-primary" to={coursesPath}>
              Browse courses
            </Link>
            <Link className="btn btn-secondary" to={schedulePath}>
              Live schedule
            </Link>
            <Link className="btn btn-secondary" to={pastPath}>
              Past sessions
            </Link>
          </div>
        </article>
        <article className="card card-accent card-student stack">
          <div className="hub-card-head">
            <h3>Open questions</h3>
            <FeatureMeta
              count={stats.openQuestions}
              emptyHint={canSaveForSubject(subject.slug) ? 'be the first to ask' : 'coming soon'}
              readyHint="open"
            />
          </div>
          <p className="hub-card-blurb">
            {canSaveForSubject(subject.slug)
              ? `Ask anything in ${subject.shortName}; mentors answer when they can.`
              : `${subject.shortName} questions will open here soon.`}
          </p>
          <div className="btn-group">
            <Link className="btn btn-primary" to={questionsPath}>
              {canSaveForSubject(subject.slug) ? 'Ask or browse' : 'View questions'}
            </Link>
          </div>
        </article>
        <article className="card stack">
          <div className="hub-card-head">
            <h3>Other materials</h3>
            <FeatureMeta
              count={stats.materials}
              emptyHint="none yet"
              readyHint={stats.materials === 1 ? 'material' : 'materials'}
            />
          </div>
          <p className="hub-card-blurb">Worksheets, notes, and extra practice.</p>
          <div className="btn-group">
            <Link className="btn btn-secondary" to={resourcesPath}>
              Browse materials
            </Link>
          </div>
        </article>
        <article className="card card-accent card-student stack">
          <div className="hub-card-head">
            <h3>Practice tests</h3>
            <FeatureMeta
              count={stats.tests}
              emptyHint="none yet"
              readyHint={stats.tests === 1 ? 'test' : 'tests'}
            />
          </div>
          <p className="hub-card-blurb">
            {hasTests ? 'Open assessments — no enrollment required.' : 'Tests will appear here when ready.'}
          </p>
          <div className="btn-group">
            {hasTests ? (
              tests.map((test) => (
                <Link key={test.id} className="btn btn-primary" to={test.href}>
                  {test.title}
                </Link>
              ))
            ) : (
              <Link className="btn btn-secondary" to={resourcesPath}>
                Materials &amp; tests
              </Link>
            )}
          </div>
        </article>
      </div>

      {loadingEnroll && user ? (
        <p className="muted subject-hub-enroll">Loading your enrollment…</p>
      ) : enrolled ? (
        <div className="stack subject-hub-enroll">
          <div className="card stack">
            <h2 style={{ margin: 0 }}>Current session schedule</h2>
            {upcoming.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                No upcoming classes on your schedule.{' '}
                <Link to={schedulePath}>View schedule</Link> to enroll in another session.
              </p>
            ) : (
              <ul className="schedule-list">
                {upcoming.map((b) => {
                  const slot = b.availability_slots
                  return (
                    <li key={b.id}>
                      <strong>
                        {slot ? formatSessionWhen(slot.session_date, slot.time_note) : '—'}
                      </strong>
                      {splitTimeNote(slot?.time_note).label
                        ? ` · ${splitTimeNote(slot?.time_note).label}`
                        : ''}
                      {' — '}
                      {formatSlotTopics(slot, 'Session')}
                      {' · '}
                      {slot?.profiles?.display_name ?? 'Mentor'}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="stat-grid">
            <article className="stat-card stat-green">
              <p className="stat-value">{attended.length}</p>
              <p className="stat-label">Classes attended</p>
            </article>
            <article className="stat-card stat-amber">
              <p className="stat-value">{upcoming.length}</p>
              <p className="stat-label">Remaining</p>
            </article>
            <article className="stat-card stat-blue">
              <p className={`stat-value${nextSession ? ' stat-value-when' : ''}`}>
                {nextSession
                  ? formatSessionWhen(nextSession.session_date, nextSession.time_note)
                  : '—'}
              </p>
              <p className="stat-label">Next class</p>
            </article>
          </div>

          {attended.length > 0 && (
            <div className="card stack">
              <h3>Classes attended</h3>
              <ul className="schedule-list">
                {attended.map((b) => {
                  const slot = b.availability_slots
                  return (
                    <li key={b.id}>
                      <strong>
                        {slot ? formatSessionWhen(slot.session_date, slot.time_note) : '—'}
                      </strong>
                      {' — '}
                      {formatSlotTopics(slot, 'Session')}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="callout callout-info subject-hub-enroll">
          <strong>Not enrolled yet?</strong> Enroll from the schedule to see your current session,
          classes attended, and what is remaining.
          {!user && (
            <>
              {' '}
              <Link to="/auth">Sign in</Link> first to enroll.
            </>
          )}
        </div>
      )}
    </section>
  )
}
