import { sendTraqioBatch } from './traqioServer'

/**
 * Where khufu.io/cafe sends people: Adrien's Google Calendar booking page
 * « Café virtuel · 20 min ». Change the target here and nowhere else.
 * The link is the one sent in the 2nd LinkedIn message, once a contact says yes
 * (decision cmxxgbag).
 */
export const CAFE_BOOKING_URL =
  'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2AaGucZ1cP2iIK1-HxQpZiszv7beiIirW1I8nH33xa3BL5FUL1IJZctrNdNqCveqFvXq_l-_6V?gv=true'

export const CAFE_CLICK_EVENT = 'cafe_link_click'

/**
 * Link-preview fetchers and crawlers. LinkedIn, WhatsApp, Slack… fetch the link
 * the moment it is pasted in a message: counting them would count a click per
 * message sent, not per person who clicked.
 */
const BOT_UA =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|linkedin|embedly|vkshare|skypeuripreview|bitlybot|discord|telegram|headless|curl|wget|python-requests|go-http-client|node-fetch|undici/i

export function isPreviewBot(userAgent: string | null): boolean {
  // No UA at all is a script, not a browser.
  return !userAgent || BOT_UA.test(userAgent)
}

/** `src`/`ref` are public input: keep plain slugs only, so no address or free text gets stored. */
const SLUG = /^[a-z0-9_.-]{1,64}$/i

function slugParam(params: URLSearchParams, name: string): string | null {
  const v = params.get(name)?.trim()
  return v && SLUG.test(v) ? v.toLowerCase() : null
}

export type CafeClick = {
  /** Random id of this click: Traqio's anonymousId and event id. */
  clickId: string
  src: string | null
  ref: string | null
  /** Host of the Referer header, when the browser sent one. */
  referrerHost: string | null
}

export function cafeClickFromRequest(url: URL, referer: string | null, clickId: string): CafeClick {
  let referrerHost: string | null = null
  try {
    referrerHost = referer ? new URL(referer).host || null : null
  } catch {
    referrerHost = null
  }
  return {
    clickId,
    // `s` is the short form used in messages (`/cafe?s=linkedin`).
    src: slugParam(url.searchParams, 'src') ?? slugParam(url.searchParams, 's'),
    ref: slugParam(url.searchParams, 'ref'),
    referrerHost,
  }
}

export function traqioCafeClickBatch(click: CafeClick, now: number): Record<string, unknown> {
  return {
    anonymousId: click.clickId,
    events: [
      {
        id: click.clickId,
        kind: 'custom',
        name: CAFE_CLICK_EVENT,
        ts: now,
        props: {
          click_id: click.clickId,
          src: click.src ?? 'direct',
          ref: click.ref,
          referrer_host: click.referrerHost,
        },
      },
    ],
  }
}

/** Record a click on khufu.io/cafe in Traqio. Never throws; returns whether it landed. */
export function captureCafeClick(click: CafeClick): Promise<boolean> {
  return sendTraqioBatch(traqioCafeClickBatch(click, Date.now()), '[cafe]', click.clickId)
}
