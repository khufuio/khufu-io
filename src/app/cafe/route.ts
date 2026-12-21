import { randomUUID } from 'node:crypto'
import { after, NextRequest } from 'next/server'
import { CAFE_BOOKING_URL, cafeClickFromRequest, captureCafeClick, isPreviewBot } from '@/lib/cafeLink'

// Every hit must reach this function: a cached redirect would be a lost click.
export const dynamic = 'force-dynamic'

/**
 * khufu.io/cafe — short link to Adrien's « Café virtuel · 20 min » booking page.
 *
 * A route rather than a Vercel/Cloudflare redirect rule: the click is recorded
 * server-side (Traqio `cafe_link_click`) before the 302, so an ad-blocker cannot
 * hide it. The event is sent in `after()`, the visitor does not wait for it.
 * Link-preview bots (LinkedIn, WhatsApp…) get the same redirect — their preview
 * is the calendar page's — but are not counted.
 *
 * Not in the sitemap (lib/sitemapPages.ts lists pages explicitly) and noindex.
 */
function redirectToBooking(): Response {
  return new Response(null, {
    status: 302,
    headers: {
      location: CAFE_BOOKING_URL,
      'cache-control': 'private, no-store',
      'x-robots-tag': 'noindex, nofollow',
    },
  })
}

export function GET(req: NextRequest): Response {
  if (!isPreviewBot(req.headers.get('user-agent'))) {
    const click = cafeClickFromRequest(req.nextUrl, req.headers.get('referer'), randomUUID())
    after(async () => {
      await captureCafeClick(click)
    })
  }
  return redirectToBooking()
}

// HEAD is what link checkers send: same answer, never counted.
export function HEAD(): Response {
  return redirectToBooking()
}
