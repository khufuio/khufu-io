import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { CAFE_BOOKING_URL, cafeClickFromRequest, captureCafeClick, isPreviewBot, traqioCafeClickBatch } from './cafeLink'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  delete process.env.TRAQIO_SECRET_KEY
})

const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

test('the target is the Google booking page', () => {
  assert.match(CAFE_BOOKING_URL, /^https:\/\/calendar\.google\.com\/calendar\/appointments\/schedules\//)
})

test('link-preview fetchers are not counted, browsers are', () => {
  assert.equal(isPreviewBot(CHROME), false)
  assert.equal(isPreviewBot('LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)'), true)
  assert.equal(isPreviewBot('WhatsApp/2.23.20.0 A'), true)
  assert.equal(isPreviewBot('facebookexternalhit/1.1'), true)
  assert.equal(isPreviewBot('Slackbot-LinkExpanding 1.0'), true)
  assert.equal(isPreviewBot(null), true)
})

test('src (or its short form s) and ref are kept as slugs', () => {
  const click = cafeClickFromRequest(new URL('https://www.khufu.io/cafe?s=LinkedIn&ref=msg2'), 'https://www.linkedin.com/messaging/', 'id-1')
  assert.deepEqual(click, { clickId: 'id-1', src: 'linkedin', ref: 'msg2', referrerHost: 'www.linkedin.com' })
  assert.equal(cafeClickFromRequest(new URL('https://www.khufu.io/cafe?src=whatsapp&s=x'), null, 'i').src, 'whatsapp')
})

test('free text and addresses in the query never reach Traqio', () => {
  const click = cafeClickFromRequest(new URL('https://www.khufu.io/cafe?s=a@b.co&ref=hello%20world'), 'not a url', 'id-2')
  assert.deepEqual(click, { clickId: 'id-2', src: null, ref: null, referrerHost: null })
  const body = JSON.stringify(traqioCafeClickBatch(click, 1))
  assert.ok(!body.includes('@'), body)
  assert.ok(body.includes('"src":"direct"'), body)
})

test('the event is cafe_link_click, keyed by the click id', () => {
  const batch = traqioCafeClickBatch({ clickId: 'c1', src: 'linkedin', ref: null, referrerHost: null }, 1765000000000) as {
    anonymousId: string
    events: Array<{ id: string; name: string; kind: string; ts: number; props: Record<string, unknown> }>
  }
  assert.equal(batch.anonymousId, 'c1')
  const [event] = batch.events
  assert.equal(event.name, 'cafe_link_click')
  assert.equal(event.kind, 'custom')
  assert.equal(event.id, 'c1')
  assert.equal(event.ts, 1765000000000)
  assert.equal(event.props.src, 'linkedin')
})

test('the click is posted with the server key', async () => {
  process.env.TRAQIO_SECRET_KEY = 'test'
  const calls: Array<{ url: string; init: RequestInit }> = []
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} })
    return Response.json({ ok: true, accepted: 1 }, { status: 201 })
  }) as typeof fetch
  assert.equal(await captureCafeClick({ clickId: 'c2', src: null, ref: null, referrerHost: null }), true)
  assert.equal(calls.length, 1)
  assert.equal((calls[0].init.headers as Record<string, string>).authorization, 'Bearer test')
  assert.ok(String(calls[0].init.body).includes('cafe_link_click'))
})
