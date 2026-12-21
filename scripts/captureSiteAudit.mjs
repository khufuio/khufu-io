/**
 * Responsive captures of a public site for a prospect audit: each page is shot
 * at desktop (1440×900) and mobile (390×844, touch, DPR 2), above the fold and
 * full page, through the host's scratch Chrome (`hq browser ensure --need public`).
 *
 *   npm run capture:site-audit -- --origin=https://www.example.com \
 *     --paths=/,/about/,/contact/ --out=<dir> [--prefix=example]
 *
 * Read-only: navigates and screenshots, never submits a form.
 */
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.slice(name.length + 3) : fallback
}

const origin = flag('origin', '')
const paths = flag('paths', '/').split(',')
const outDir = flag('out', 'site-audit')
const prefix = flag('prefix', 'site')
const cdp = flag('cdp', 'http://127.0.0.1:9412')
if (!origin) throw new Error('--origin is required')

const VIEWPORTS = {
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
}
const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
// Full-page shots of long pages are capped so the PNG stays readable.
const MAX_FULL_HEIGHT = 9000

const target = await (await fetch(`${cdp}/json/new?about:blank`, { method: 'PUT' })).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = () => reject(new Error(`cannot reach ${cdp} — run: hq browser ensure --need public`))
})

let seq = 0
const pending = new Map()
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  const slot = pending.get(msg.id)
  if (!slot) return
  pending.delete(msg.id)
  if (msg.error) slot.reject(new Error(JSON.stringify(msg.error)))
  else slot.resolve(msg.result)
}
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value

const slug = (p) => (p.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home')

async function shot(file, clip) {
  const params = { format: 'png', captureBeyondViewport: Boolean(clip) }
  if (clip) params.clip = { ...clip, scale: 1 }
  const { data } = await send('Page.captureScreenshot', params)
  fs.writeFileSync(path.join(outDir, file), Buffer.from(data, 'base64'))
  console.log(`✓ ${path.join(outDir, file)}`)
}

fs.mkdirSync(outDir, { recursive: true })
await send('Page.enable')

for (const [name, vp] of Object.entries(VIEWPORTS)) {
  await send('Emulation.setDeviceMetricsOverride', vp)
  await send('Emulation.setTouchEmulationEnabled', { enabled: vp.mobile })
  await send('Network.setUserAgentOverride', { userAgent: vp.mobile ? MOBILE_UA : '' })
  for (const p of paths) {
    await send('Page.navigate', { url: `${origin}${p}` })
    await sleep(4000)
    // Scroll through once so lazy-loaded images resolve, then back to the top.
    await evaluate(`(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight) {
        scrollTo(0, y); await new Promise((r) => setTimeout(r, 250))
      }
      scrollTo(0, 0); return true
    })()`)
    await sleep(1200)
    const base = `${prefix}-${slug(p)}-${name}`
    await shot(`${base}-fold.png`)
    const height = await evaluate('document.documentElement.scrollHeight')
    const overflow = await evaluate('document.documentElement.scrollWidth > innerWidth')
    if (overflow) console.log(`  ! horizontal overflow on ${p} (${name})`)
    await shot(`${base}-full.png`, { x: 0, y: 0, width: vp.width, height: Math.min(height, MAX_FULL_HEIGHT) })
  }
}

ws.close()
await fetch(`${cdp}/json/close/${target.id}`)
