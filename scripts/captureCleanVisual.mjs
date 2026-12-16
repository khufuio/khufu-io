/**
 * Captures ONE clean visual of a khufu.io page for a third-party marketplace
 * (Malt portfolio thumbnail, todo cmxqplba): the header, the floating WhatsApp
 * button and every fixed/sticky element are hidden, then the rendered clip is
 * checked for what a marketplace forbids — a price, a booking call, an
 * outside contact (e-mail, phone, WhatsApp). Exits 1 when the clip shows one.
 *
 * Driving: the host's scratch Chrome (`hq browser ensure --need public`) over
 * raw CDP, like captureSprintPage.mjs.
 *   npm run capture:clean-visual -- --url=https://khufu.io/realisations --out=shot.png
 *     [--width=1600] [--height=900] [--scroll=0] [--hide=".css,.selectors"] [--full]
 */
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.slice(name.length + 3) : fallback
}

const url = flag('url', 'https://khufu.io/realisations')
const cdp = flag('cdp', 'http://127.0.0.1:9412')
const out = flag('out', 'clean-visual.png')
const width = Number(flag('width', '1600'))
const height = Number(flag('height', '900'))
const scroll = Number(flag('scroll', '0'))
const extraHide = flag('hide', '')
const full = args.includes('--full')
/** Grid cards carrying this exact badge text are dropped (e.g. --drop=Client keeps own products only). */
const drop = flag('drop', '')
/** Re-flow the grid that held the dropped cards on N columns. */
const gridCols = Number(flag('grid-cols', '0'))

/** What a marketplace thumbnail must not show. */
const FORBIDDEN = [
  { label: 'price', re: /\d[\d\s.,]*\s?(€|k€|EUR|\$)/i },
  { label: 'booking call', re: /réserver|book a|prendre rendez-vous|calendly/i },
  { label: 'e-mail', re: /[\w.+-]+@[\w-]+\.[\w.]+/ },
  { label: 'phone', re: /\+\d[\d\s]{7,}/ },
  { label: 'whatsapp', re: /whatsapp/i },
]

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

try {
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url })
  await sleep(4000)

  // Reveal-on-scroll content: walk the page once so every section is painted.
  await evaluate(`(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)) }
    window.scrollTo(0, 0)
    document.querySelectorAll('[data-reveal]').forEach(el => el.setAttribute('data-reveal', 'in'))
  })()`)

  const hideSelectors = ['header', 'nav', '[aria-label*="WhatsApp" i]', 'a[href*="wa.me"]', ...extraHide.split(',').filter(Boolean)]
  await evaluate(`(() => {
    const style = document.createElement('style')
    style.textContent = ${JSON.stringify(hideSelectors.join(',') + '{display:none !important}')}
    document.head.appendChild(style)
    for (const el of document.querySelectorAll('body *')) {
      const pos = getComputedStyle(el).position
      if (pos === 'fixed' || pos === 'sticky') el.style.setProperty('display', 'none', 'important')
    }
    const dropText = ${JSON.stringify(drop)}
    if (dropText) {
      const badges = [...document.querySelectorAll('body *')].filter(el => el.children.length === 0 && el.textContent.trim() === dropText)
      for (const badge of badges) {
        let card = badge
        while (card.parentElement && getComputedStyle(card.parentElement).display !== 'grid') card = card.parentElement
        const grid = card.parentElement
        if (!grid) continue
        card.style.setProperty('display', 'none', 'important')
        if (${gridCols}) {
          grid.style.gridTemplateColumns = 'repeat(${gridCols}, minmax(0, 1fr))'
        }
      }
    }
    window.scrollTo(0, ${scroll})
  })()`)
  await sleep(1200)

  // Text actually visible inside the clip.
  const visible = await evaluate(`(() => {
    const top = ${full ? 0 : scroll}, bottom = ${full ? 'document.body.scrollHeight' : scroll + height}
    const out = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!node.textContent.trim()) continue
      const range = document.createRange(); range.selectNodeContents(node)
      const r = range.getBoundingClientRect()
      const absTop = r.top + window.scrollY
      if (r.width && r.height && absTop < bottom && absTop + r.height > top) out.push(node.textContent.trim())
    }
    return out.join('\\n')
  })()`)

  const shot = full
    ? await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
    : await send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: scroll, width, height, scale: 1 },
        captureBeyondViewport: true,
      })
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log(`wrote ${out} (${width}x${full ? 'full' : height}, scroll ${scroll})`)

  const hits = FORBIDDEN.flatMap(({ label, re }) =>
    visible.split('\n').filter((line) => re.test(line)).map((line) => `${label}: ${line.slice(0, 80)}`),
  )
  if (hits.length) {
    console.log(`✗ the clip shows what a marketplace forbids:\n  ${hits.join('\n  ')}`)
    process.exitCode = 1
  } else {
    console.log('✓ no price, booking call or outside contact in the clip')
  }
} finally {
  await fetch(`${cdp}/json/close/${target.id}`).catch(() => {})
  ws.close()
}
