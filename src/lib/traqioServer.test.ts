import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { captureLead, type LeadCapture } from './posthogServer'
import { captureLeadTraqio, traqioLeadBatch } from './traqioServer'

const lead: LeadCapture = {
  captureId: '6f1c2f0e-6c0b-4c53-9b61-0a4f3f3a2b11',
  email: 'founder@example.com',
  emailRef: { id: 'resend-id-1', field: 'to' },
  magnet: 'playbook',
  placement: 'hero',
  utm: { utm_source: 'meta', utm_campaign: 'playbook-202612' },
  scheduledIds: ['s1', 's2'],
  delivered: true,
}

type Call = { url: string; init: RequestInit }
const realFetch = globalThis.fetch
function stubFetch(answers: Array<Response | Error>): Call[] {
  const calls: Call[] = []
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} })
    const next = answers.shift()
    if (!next || next instanceof Error) throw next ?? new Error('unexpected call')
    return next
  }) as typeof fetch
  return calls
}
const accepted = (): Response => Response.json({ ok: true, accepted: 1, refused: {} }, { status: 201 })

afterEach(() => {
  globalThis.fetch = realFetch
  delete process.env.TRAQIO_SECRET_KEY
  delete process.env.NEXT_PUBLIC_POSTHOG_KEY
})

test('no email address reaches Traqio, not even through the public inputs', () => {
  const body = JSON.stringify(
    traqioLeadBatch({ ...lead, placement: 'a@b.co', utm: { ...lead.utm, utm_content: 'x@y.io' } }, 1),
  )
  assert.ok(!body.includes('@'), body)
  assert.ok(body.includes('"utm_campaign":"playbook-202612"'))
})

test('the event carries what HQ needs to find the address and dedupe', () => {
  const batch = traqioLeadBatch(lead, 1765000000000) as { events: Array<{ id: string; name: string; ts: number; props: Record<string, unknown> }> }
  const [event] = batch.events
  assert.equal(event.name, 'lead_magnet_captured')
  assert.equal(event.id, lead.captureId)
  assert.equal(event.ts, 1765000000000)
  assert.equal(event.props.capture_id, lead.captureId)
  assert.equal(event.props.lead_email_id, 'resend-id-1')
  assert.equal(event.props.lead_email_field, 'to')
  assert.equal(event.props.placement, 'hero')
})

test('PostHog and Traqio receive the same capture_id', async () => {
  process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_test'
  const calls = stubFetch([Response.json({ status: 1 })])
  assert.equal(await captureLead(lead), true)
  assert.equal(JSON.parse(String(calls[0].init.body)).properties.capture_id, lead.captureId)
})

test('a network failure is retried once, with the same id', async () => {
  process.env.TRAQIO_SECRET_KEY = 'test'
  const calls = stubFetch([new Error('timeout'), accepted()])
  assert.equal(await captureLeadTraqio(lead), true)
  assert.equal(calls.length, 2)
  assert.equal(calls[0].init.body, calls[1].init.body)
})

test('a refused key is not retried, and never throws', async () => {
  process.env.TRAQIO_SECRET_KEY = 'test'
  const calls = stubFetch([Response.json({ message: 'invalid server key' }, { status: 401 })])
  assert.equal(await captureLeadTraqio(lead), false)
  assert.equal(calls.length, 1)
})

test('a 2xx that accepted nothing is a failure', async () => {
  process.env.TRAQIO_SECRET_KEY = 'test'
  stubFetch([Response.json({ ok: true, accepted: 0, refused: { invalid_name: 1 } }, { status: 201 })])
  assert.equal(await captureLeadTraqio(lead), false)
})

test('without a key nothing is sent', async () => {
  const calls = stubFetch([])
  assert.equal(await captureLeadTraqio(lead), false)
  assert.equal(calls.length, 0)
})
