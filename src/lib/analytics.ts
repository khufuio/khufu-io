import { traqioCapture } from '@/lib/traqio'

/**
 * Safe capture — no-ops on the server. Sends the event to Traqio Analytics
 * (see lib/traqio.ts). Import only from client components.
 */
export function track(event: string, props?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return
  traqioCapture(event, props)
}
