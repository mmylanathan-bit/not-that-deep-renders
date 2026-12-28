// Parallel Chunk Renderer for GitHub Actions (1080x1920 @ 30fps, zero audio — stitched later with FFmpeg).
// Usage: node render_chunk.js --chunk 0 --chunks 10 --out out/chunk_0.mp4
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.css': 'text/css', '.glb': 'model/gltf-binary',
}

const opt = (name, def = null) => {
  const i = process.argv.indexOf(name)
  return i > 0 ? process.argv[i + 1] : def
}

const chunk = Number(opt('--chunk', 0))
const chunks = Number(opt('--chunks', 10))
const outFile = path.resolve(opt('--out', `out/chunk_${chunk}.mp4`))
const limitFrames = opt('--limit') ? Number(opt('--limit')) : null

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  const file = path.join(ROOT, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end() }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
    res.end(buf)
  })
})

await new Promise((r) => server.listen(0, '127.0.0.1', r))
const browser = await puppeteer.launch({
  headless: true,
  executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  protocolTimeout: 600000,
  args: [
    '--no-sandbox', '--disable-setuid-sandbox', '--allow-file-access-from-files',
    '--disable-web-security', '--enable-webgl', '--ignore-gpu-blocklist',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
  ],
})

const page = await browser.newPage()
page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) console.error('[page]', m.text()) })
page.on('pageerror', (e) => console.error('[page]', e.message))

await page.exposeFunction('__readLocalText', (rel) => {
  const clean = rel.replace(/^\.\//, '').split('?')[0]
  const fp = path.join(ROOT, clean)
  return fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : null
})

await page.evaluateOnNewDocument(() => {
  const origFetch = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url
    if (url && !/^https?:|^data:|^blob:/.test(url)) {
      const txt = await window.__readLocalText(url)
      if (txt === null) return new Response(null, { status: 404 })
      return new Response(txt, { status: 200, headers: { 'content-type': 'application/json' } })
    }
    return origFetch(input, init)
  }
})

await page.goto(`file://${path.join(ROOT, 'index.html')}`, { waitUntil: 'load' })
await page.waitForFunction(() => window.READY || window.FAILED, { timeout: 120000 })
const failed = await page.evaluate(() => window.FAILED)
if (failed) { console.error(failed); await browser.close(); server.close(); process.exit(1) }

const [DUR, FPS] = await page.evaluate(() => [window.DUR, window.FPS])
const TOTAL = Math.round(DUR * FPS)
const startF = Math.floor((TOTAL * chunk) / chunks)
const endF = Math.min(TOTAL, Math.floor((TOTAL * (chunk + 1)) / chunks))
const runEnd = limitFrames ? Math.min(endF, startF + limitFrames) : endF
const count = Math.max(0, runEnd - startF)

fs.mkdirSync(path.dirname(outFile), { recursive: true })
console.log(`Chunk ${chunk}/${chunks}: frames ${startF}..${runEnd - 1} (${count} frames, total ${TOTAL}, ${FPS}fps) -> ${outFile}`)

const args = [
  '-v', 'error', '-y',
  '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
  '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-color_range', 'tv',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium',
  '-movflags', '+faststart', outFile,
]
const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] })

const t0 = Date.now()
for (let f = startF; f < runEnd; f++) {
  const buf = Buffer.from(await page.evaluate((t) => window.frame(t), f / FPS), 'base64')
  if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain')
  const done = f - startF + 1
  if (done % 15 === 0 || done === count) {
    const sec = ((Date.now() - t0) / 1000).toFixed(0)
    console.log(`  [${chunk}] ${done}/${count} (${Math.round((done / count) * 100)}%)  elapsed ${sec}s`)
  }
}

ff.stdin.end()
const [code] = await once(ff, 'close')
await browser.close()
server.close()
if (code !== 0) { console.error('ffmpeg failed:', code); process.exit(1) }
console.log(`Done chunk ${chunk}: ${outFile}`)
