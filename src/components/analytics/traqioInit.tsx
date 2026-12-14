'use client'

import { initTraqio } from '@/lib/traqio'

/**
 * Starts the Traqio web SDK at module scope, on the client — deliberately NOT in
 * an effect. React runs child effects before the parent's, so an init inside an
 * effect would come after the first `track()` calls of the page and drop them.
 * Module scope runs at hydration, before any effect, so init is always first.
 */
initTraqio()

export function TraqioInit(): null {
  return null
}
