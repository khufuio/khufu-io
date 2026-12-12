import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { site } from '@/content/site'
import { getLeadMagnet, pdfPath } from '@/content/leadMagnets'
import { deliveryEmail, nurtureSequence } from '@/content/leadMagnets/nurture'
import { renderEmail, listUnsubscribeHeaders } from '@/lib/email'
import { captureLead, type LeadCapture } from '@/lib/posthogServer'
import { captureLeadTraqio } from '@/lib/traqioServer'
import { isKnownInternalSource } from '@/lib/internalSource'

export const runtime = 'nodejs'

type Payload = {
  email?: string
  slug?: string
  placement?: string
  utm?: Record<string, unknown>
  /** Internal surface that linked to the guide — blog, footer… See lib/internalSource.ts. */
  source?: unknown
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const

/**
 * Keep only the five known tags, as short strings.
 *
 * The body is public input and these values become analytics properties and
 * email content, so an unbounded object from the client must not flow straight
 * through.
 */
function cleanUtm(raw: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  if (!raw) return out
  for (const key of UTM_KEYS) {
    const value = raw[key]
    if (typeof value === 'string' && value.trim()) out[key] = value.trim().slice(0, 120)
  }
  return out
}

const isEmail = (v: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

/** ISO timestamp N days from now — Resend accepts ISO 8601 up to 30 days out. */
function inDays(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

/**
 * Invisible dispatch tags on our outbound mail: which flow, which guide, which
 * step. They never show in the From or Reply-To, and an agent reading the
 * mailbox over the Gmail API can route on them. They do NOT survive into a
 * lead's reply — that is what the footer ref token is for (see lib/email.ts).
 */
function tagHeaders(slug: string, step: string): Record<string, string> {
  return {
    ...listUnsubscribeHeaders,
    'X-Khufu-Project': 'khufu',
    'X-Khufu-Flow': 'lead-magnet',
    'X-Khufu-Magnet': slug,
    'X-Khufu-Step': step,
  }
}

/** Both sinks, independent: one being down never costs the other its copy. */
async function recordLead(lead: LeadCapture): Promise<void> {
  await Promise.all([captureLead(lead), captureLeadTraqio(lead)])
}

/**
 * Lead magnet capture: delivers the guide, notifies the founder, and schedules
 * the follow-up sequence.
 *
 * The download itself is never gated on this endpoint succeeding — the client
 * shows the PDF link regardless (see leadMagnetForm.tsx). A failure here costs
 * the nurture sequence, not the reader's guide.
 */
export async function POST(req: NextRequest) {
  let body: Payload
  try {
    body = (await req.json()) as Payload
  } catch {
    return NextResponse.json({ ok: false, reason: 'bad_request' }, { status: 400 })
  }

  const email = (body.email ?? '').trim().toLowerCase()
  const magnet = getLeadMagnet((body.slug ?? '').trim())
  const utm = cleanUtm(body.utm)
  // Allow-listed client-side too, but this is public input: an unknown value is
  // dropped rather than echoed into analytics and a notification email.
  const source =
    typeof body.source === 'string' && isKnownInternalSource(body.source) ? body.source : undefined
  if (!isEmail(email) || !magnet) {
    return NextResponse.json({ ok: false, reason: 'invalid' }, { status: 422 })
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    // Not an error the visitor should ever see: they already have the download.
    console.warn('[lead-magnet] RESEND_API_KEY unset — lead not captured:', email, magnet.slug)
    return NextResponse.json({ ok: false, reason: 'not_configured' }, { status: 501 })
  }

  const resend = new Resend(apiKey)
  const from = process.env.LEAD_FROM_EMAIL ?? process.env.CONTACT_FROM_EMAIL ?? 'Khufu <onboarding@resend.dev>'
  const notifyTo = process.env.CONTACT_TO_EMAIL ?? site.email

  // Carried into the WhatsApp deep links in every email of the sequence, so a
  // conversation that starts weeks later still names the campaign that paid for
  // it. utm_source is the fallback: an untagged ad set is still not organic.
  const leadCtx = { campaign: utm.utm_campaign ?? utm.utm_source }

  // 1. Deliver the guide.
  const delivery = deliveryEmail(magnet, leadCtx)
  const rendered = renderEmail(delivery)
  const captureId = randomUUID()
  const { data: sent, error } = await resend.emails.send({
    from,
    to: email,
    subject: delivery.subject,
    html: rendered.html,
    text: rendered.text,
    headers: tagHeaders(magnet.slug, delivery.step),
  })

  if (error) {
    console.error('[lead-magnet] delivery failed:', error)
    // Record the lead anyway before bailing out. The visitor already has the PDF
    // (the client never gates the download on this call), so a Resend outage that
    // also erased the capture would quietly delete a paid click from the funnel —
    // the ad spend would show a visit and no lead that ever existed.
    //
    // The notification goes out here too: the address the guide was refused for is
    // then in the mailbox, and in a mail HQ can read it back from.
    const alert = await resend.emails
      .send({
        from,
        to: notifyTo,
        replyTo: email,
        subject: `[lead] ${magnet.label} — ${email} (guide NOT delivered)`,
        headers: tagHeaders(magnet.slug, 'notification'),
        text: [
          `New lead magnet download — Resend refused the guide email, nothing was sent to the lead.`,
          ``,
          `Guide: ${magnet.title}`,
          `Email: ${email}`,
          `Reason: ${error.message ?? String(error)}`,
          `Capture: ${captureId}`,
        ].join('\n'),
      })
      .catch((e: unknown) => ({ data: null, error: e }))
    if (alert.error) console.error('[lead-magnet] failure notification failed:', alert.error)
    await recordLead({
      captureId,
      email,
      emailRef: alert.data ? { id: alert.data.id, field: 'reply_to' } : undefined,
      magnet: magnet.slug,
      placement: body.placement,
      utm,
      source,
      delivered: false,
    })
    return NextResponse.json(
      { ok: false, reason: 'send_failed', detail: error.message ?? String(error) },
      { status: 502 },
    )
  }

  // 2. Everything below is best-effort: the reader already has their guide, so a
  // failure here is logged and swallowed rather than surfaced as an error.
  //
  // ⚠️ The SDK RESOLVES with `{ error }` on an API rejection instead of throwing,
  // so Promise.allSettled alone reports success on a call that failed. Every
  // result is inspected explicitly — that gap hid a 422 that dropped the lead
  // store entirely (Resend requires custom properties to be declared before use,
  // see hq docs/tools/utm-conventions.md).
  //
  // Awaited before the lead is recorded, on purpose: the ids of the queued mails
  // are part of that record (see below), so they have to exist first.
  const sequence = nurtureSequence(magnet, leadCtx)
  const scheduledIds = (
    await Promise.all(
      sequence.map(async (mail) => {
        const content = renderEmail(mail)
        try {
          const res = await resend.emails.send({
            from,
            to: email,
            subject: mail.subject,
            html: content.html,
            text: content.text,
            headers: tagHeaders(magnet.slug, mail.step),
            scheduledAt: inDays(mail.delayDays),
          })
          if (res.error) {
            console.error(`[lead-magnet] scheduling day ${mail.delayDays} failed:`, res.error)
            return null
          }
          return res.data?.id ?? null
        } catch (e) {
          console.error(`[lead-magnet] scheduling day ${mail.delayDays} threw:`, e)
          return null
        }
      }),
    )
  ).filter((id): id is string => Boolean(id))

  const notify = resend.emails.send({
    from,
    to: notifyTo,
    replyTo: email,
    subject: `[lead] ${magnet.label} — ${email}`,
    headers: tagHeaders(magnet.slug, 'notification'),
    text: [
      `New lead magnet download.`,
      ``,
      `Guide: ${magnet.title}`,
      `Email: ${email}`,
      `Page: ${site.url}/${magnet.slug}`,
      `Form: ${body.placement ?? 'unknown'}`,
      Object.keys(utm).length
        ? `Campaign: ${utm.utm_source ?? '?'} / ${utm.utm_campaign ?? '?'} / ${utm.utm_content ?? '?'}`
        : 'Campaign: none (organic or untagged link)',
      `Came from: ${source ?? 'direct / ad'}`,
      `PDF: ${site.url}${pdfPath(magnet.slug)}`,
      `Capture: ${captureId}`,
      ``,
      `Follow-ups scheduled: ${scheduledIds.length}/${sequence.length} (day ${sequence.map((m) => m.delayDays).join(', ')}).`,
      // Printed here so an "unsubscribe" reply can be honoured from this very
      // thread: these are the ids to pass to Resend's cancel endpoint.
      scheduledIds.length ? `Cancel ids: ${scheduledIds.join(' ')}` : `Cancel ids: none — nothing queued.`,
    ].join('\n'),
  }).then((res) => {
    if (res.error) console.error('[lead-magnet] notification failed:', res.error)
    return res
  })

  // The lead record goes to PostHog and Traqio, not to Resend's contacts.
  //
  // Writing a Resend contact needs a FULL-ACCESS key, and this deployment is a
  // public-facing site: a key that can read every contact and delete a verified
  // domain does not belong here. PostHog's ingestion key is write-only and
  // already public, and Traqio's server key only writes events, so recording the
  // lead costs no privilege at all. HQ — which runs locally and does hold a
  // full-access key — reads these events and owns the list from there.
  const record = recordLead({
    captureId,
    email,
    emailRef: sent ? { id: sent.id, field: 'to' } : undefined,
    magnet: magnet.slug,
    placement: body.placement,
    utm,
    source,
    scheduledIds,
    delivered: true,
  })

  const results = await Promise.allSettled([notify, record])
  for (const r of results) {
    if (r.status === 'rejected') console.error('[lead-magnet] post-delivery step failed:', r.reason)
  }

  return NextResponse.json({ ok: true })
}
