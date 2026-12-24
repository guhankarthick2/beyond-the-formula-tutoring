import { Link } from 'react-router-dom'
import { PageBack } from '@/components/PageBack'
import {
  CONTACT_EMAIL,
  CONTACT_MAILTO,
  REFERRAL_CTA_HREF,
  REFERRAL_FORM_URL,
  TEXTBOOK_DONATION_CTA_HREF,
  TEXTBOOK_DONATION_FORM_URL,
} from '@/lib/contact'
import { usePageView } from '@/lib/stats'

export function ProgramsPage() {
  usePageView('/programs')

  return (
    <section className="section">
      <PageBack to="/" label="Back to home" />

      <h1 className="page-title">Programs</h1>
      <p className="lead">
        Beyond The Formula provides free math and STEM tutoring, with a focus on students who cannot
        afford paid help, and redistributes donated textbooks to underfunded schools and community
        organizations.
      </p>

      <div className="card-grid cols-2 programs-grid">
        <article className="card card-accent card-student">
          <h2 style={{ marginTop: 0 }}>Need-based tutoring</h2>
          <p>
            Everyone is welcome on our student hub. We prioritize students referred by counselors,
            libraries, and community partners, and families who cannot afford paid tutoring.
          </p>
          <ul>
            <li>100% free volunteer mentors</li>
            <li>Privacy-light eligibility (referral or self-attest—no tax documents)</li>
            <li>Online sessions; public-library meetups when arranged</li>
          </ul>
          <div className="btn-group">
            <a className="btn btn-primary" href={REFERRAL_CTA_HREF} rel="noopener noreferrer">
              {REFERRAL_FORM_URL ? 'Request priority tutoring' : 'Email a tutoring referral'}
            </a>
            <Link className="btn btn-secondary" to="/students">
              Browse student hub
            </Link>
          </div>
        </article>

        <article className="card card-accent card-student">
          <h2 style={{ marginTop: 0 }}>Textbook redistribution</h2>
          <p>
            We collect lightly used textbooks from schools and donors, inventory them, and donate them
            to underfunded schools and community partners—starting in Plano / North Texas.
          </p>
          <ul>
            <li>Math &amp; STEM first; other subjects welcome</li>
            <li>Usable condition only (no mold or missing chapters)</li>
            <li>Every book tracked from donor to destination</li>
          </ul>
          <div className="btn-group">
            <a className="btn btn-primary" href={TEXTBOOK_DONATION_CTA_HREF} rel="noopener noreferrer">
              {TEXTBOOK_DONATION_FORM_URL ? 'Donate textbooks' : 'Email textbook donation interest'}
            </a>
            <a className="btn btn-ghost" href={CONTACT_MAILTO}>
              Partner with us
            </a>
          </div>
        </article>
      </div>

      <aside className="alert">
        <strong>Nonprofit status.</strong> Beyond The Formula is organizing as a Texas nonprofit and
        applying for IRS 501(c)(3) recognition. Tutoring is free now. Until we receive a determination
        letter, we do <em>not</em> represent donations as tax-deductible.
      </aside>

      <p className="muted" style={{ marginTop: '1.5rem' }}>
        Schools and counselors: email{' '}
        <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a> for a one-page partner overview, or start a
        student referral above.
      </p>
    </section>
  )
}
