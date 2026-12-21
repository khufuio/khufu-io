export type LeadCapture = {
  /** Random id of this capture: Traqio's anonymousId and event id, and HQ's dedupe key. */
  captureId: string
  /**
   * A Resend mail that names the lead, and the field the address sits in: `to` on
   * the guide, `reply_to` on the founder notification when the guide was refused.
   * What Traqio gets instead of the address.
   */
  emailRef?: { id: string; field: 'to' | 'reply_to' }
  magnet: string
  placement?: string
  utm: Record<string, string>
  /** Internal surface that sent the visitor, when it was one of ours. */
  source?: string
  /**
   * Resend ids of the follow-up emails queued for this capture, in send order.
   *
   * The nurture mails sit in Resend's schedule for up to a week, so an opt-out
   * arriving on day 1 has to cancel them — and `emails.cancel` needs the id.
   * This deployment cannot cancel anything itself (that takes a full-access
   * key, deliberately absent here, see the route), so the ids are recorded for
   * HQ, which holds the key and reads these events.
   */
  scheduledIds?: string[]
  /**
   * Whether the guide email actually went out. A capture is recorded either way:
   * the visitor downloaded the PDF regardless, so a Resend outage must not make
   * the lead — and the ad that paid for it — disappear from the numbers.
   */
  delivered: boolean
}

/**
 * Server-side Traqio capture of a lead — the business record of a submission
 * the visitor deliberately made, HQ's lead list is built from it.
 *
 * Captured server-side rather than in the browser so a lead is never lost to an
 * ad-blocker, a failed script or a declined analytics banner. The client event
 * (`lead_magnet_submitted`) still fires for funnel analysis.
 *
 * ⚠️ NO EMAIL ADDRESS LEAVES THROUGH HERE. An analytics store has no use for it.
 * The event carries `lead_email_id`, the opaque Resend id of a mail that names the
 * lead; HQ, which holds the full-access Resend key, reads the address there.
 * Resend keeps a sent mail for 30 days, so HQ must import within that window —
 * past it, the founder notification in the mailbox still holds the address.
 *
 * Uses a SECRET server key (`tq_sk_…`): Traqio only accepts backend events with
 * it. It can write events and read nothing.
 */
const ENDPOINT = 'https://api.traqio.app/ingest/analytics/server'
const ATTEMPTS = 2

/** `placement` is public input: anything that is not a plain slug could be an address. */
const SLUG = /^[a-z0-9_-]{1,40}$/i
const EMAIL_LIKE = /\S+@\S+/

export function traqioLeadBatch(lead: LeadCapture, now: number): Record<string, unknown> {
  const utm = Object.fromEntries(Object.entries(lead.utm).filter(([, v]) => !EMAIL_LIKE.test(v)))
  return {
    // Random per capture, never the address.
    anonymousId: lead.captureId,
    events: [
      {
        // Traqio derives the row's key from (product, anonymousId, id): a retry of a
        // request that did land is stored once.
        id: lead.captureId,
        kind: 'custom',
        name: 'lead_magnet_captured',
        ts: now,
        props: {
          capture_id: lead.captureId,
          magnet: lead.magnet,
          placement: lead.placement && SLUG.test(lead.placement) ? lead.placement : 'unknown',
          internal_source: lead.source ?? 'direct',
          ...utm,
          delivered: lead.delivered,
          scheduled_email_ids: lead.scheduledIds ?? [],
          lead_email_id: lead.emailRef?.id ?? null,
          lead_email_field: lead.emailRef?.field ?? null,
        },
      },
    ],
  }
}

/** Record a captured lead in Traqio. Never throws; returns whether it landed. */
export function captureLeadTraqio(lead: LeadCapture): Promise<boolean> {
  return sendTraqioBatch(traqioLeadBatch(lead, Date.now()), '[lead-magnet]', lead.captureId)
}

/**
 * POST one batch to Traqio's server ingest with the secret key, one retry on a
 * network or server failure. Never throws; returns whether Traqio accepted it.
 * `tag` and `id` only label the logs.
 */
export async function sendTraqioBatch(batch: Record<string, unknown>, tag: string, id: string): Promise<boolean> {
  const key = process.env.TRAQIO_SECRET_KEY
  if (!key) {
    console.warn(`${tag} TRAQIO_SECRET_KEY unset — event not sent to Traqio:`, id)
    return false
  }

  const body = JSON.stringify(batch)
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body,
        signal: AbortSignal.timeout(5000),
      })
      // A refused event still answers 2xx, with `accepted: 0` — read the body.
      const answer = (await res.json().catch(() => null)) as { accepted?: number } | null
      if (res.ok && (answer?.accepted ?? 0) > 0) return true
      console.error(`${tag} EVENT NOT IN TRAQIO:`, id, res.status, JSON.stringify(answer))
      // Our fault (bad key, bad payload): the same request would be refused again.
      if (res.status < 500 && res.status !== 429) return false
    } catch (e) {
      console.error(`${tag} EVENT NOT IN TRAQIO:`, id, e instanceof Error ? e.message : String(e))
    }
  }
  return false
}
