import { Traqio } from '@traqio/web'
import { CONSENT_KEY } from '@/lib/consent'

/**
 * Traqio Analytics — the site's analytics sink: page views and the custom
 * events of track().
 *
 * The web key is PUBLIC by construction (it ships in the page) and Traqio only
 * accepts it from the origins declared on it (https://khufu.io,
 * https://www.khufu.io) — so it is hard-coded as a fallback, the same way the
 * booking URL is: a forgotten `NEXT_PUBLIC_*` on Vercel would otherwise silently
 * turn analytics off. The env var overrides it (rotation).
 * Traqio product: khufu.io, id cmwuna511002501s637gdtgmm.
 */
const KEY = process.env.NEXT_PUBLIC_TRAQIO_WEB_KEY || 'tq_web__1LgXgaP1IBTnOFcuflIkOYZrhhPy-r5'

/**
 * First-party path, rewritten to https://api.traqio.app in next.config.ts, so
 * ad-blockers that drop third-party trackers let it through. Absolute, built
 * from the page's own origin.
 */
const PROXY_PATH = '/tq'

let started = false

/**
 * Start the SDK once, on the client. Page views (landing + history-API route
 * changes), clicks, scroll depth and front-end errors come from `analytics: true`.
 * Consent model in lib/consent.ts: on by default, never started for a visitor
 * who declined.
 */
export function initTraqio(): void {
  if (typeof window === 'undefined' || started || !KEY) return
  if (localStorage.getItem(CONSENT_KEY) === 'denied') return
  started = true
  void Traqio.init({ sdkKey: KEY, analytics: true, endpoint: `${window.location.origin}${PROXY_PATH}` })
}

/** Send a custom event. No-op until started. */
export function traqioCapture(event: string, props?: Record<string, unknown>): void {
  if (!started) return
  Traqio.capture(event, props)
}

/**
 * The visitor declined in the banner: stop sending and erase what Traqio holds
 * about this browser (the SDK's only stop switch is `forgetMe`). A later
 * "Accepter" in the same browser does not restart it — the browser is forgotten.
 */
export function traqioOptOut(): void {
  if (!started) return
  started = false
  void Traqio.forgetMe()
}
