// node render.js check                 list beats, styles and timing
// node render.js stills                one picture per beat (middle of each) + stills/sheet.jpg
// node render.js stills 1.5,4,9        pictures at those seconds of the whole video
// node render.js video                 out/video.mp4 with the full soundtrack (voice + a score + SFX + beds, made in code by
//                                        audio/soundtrack.js; story.sound sets it up). SFX are always in; music can be off
//                                        (sound.music: false) or a track the person owns (story.music).
// node render.js preview               serve the project, open the printed URL to watch it live
// options for video: --until <sec> (render only the start, e.g. a preview loop), --out <file>, --silent (no audio)

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.glb': 'model/gltf-binary' }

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

const cmd = process.argv[2] ?? 'help'
const hasFfmpeg = () => spawnSync('ffmpeg', ['-version']).status === 0

if (cmd === 'help') {
  console.log('Usage: node render.js check | stills [t1,t2,...] | video | preview')
  process.exit(0)
}

if (cmd === 'preview') {
  server.listen(Number(process.env.PORT ?? 5173), () => {
    console.log(`Open http://localhost:${server.address().port}/?play and click the page to play. Ctrl+C to stop.`)
  })
} else {
  let puppeteer
  try { puppeteer = (await import('puppeteer')).default } catch { console.error('Missing packages. Run: npm i'); process.exit(1) }
  await new Promise((r) => server.listen(0, r))
  const gl = process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader'
  const browser = await puppeteer.launch({ headless: true, protocolTimeout: 600000, args: ['--enable-webgl', '--ignore-gpu-blocklist', gl, '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const page = await browser.newPage()
  // Missing optional files (no voice yet, favicon) show up as 404s: not worth reporting.
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) console.error('[page]', m.text()) })
  page.on('pageerror', (e) => console.error('[page]', e.message))
  await page.goto(`http://localhost:${server.address().port}/index.html`, { waitUntil: 'load' })
  await page.waitForFunction(() => window.READY || window.FAILED, { timeout: 120000 })
  const failed = await page.evaluate(() => window.FAILED)
  if (failed) { console.error(failed); await browser.close(); server.close(); process.exit(1) }

  const [DUR, FPS, BEATS] = await page.evaluate(() => [window.DUR, window.FPS, window.BEATS])
  const frame = (t) => page.evaluate((v) => window.frame(v), t)
  const story = JSON.parse(fs.readFileSync(path.join(ROOT, 'story.json'), 'utf8'))

  if (cmd === 'check') {
    for (const b of BEATS) console.log(`${String(b.index + 1).padStart(2)}  ${b.start.toFixed(2)}s +${b.dur.toFixed(2)}s  ${b.style.padEnd(10)} ${b.scene.padEnd(10)} ${b.line ?? ''}`)
    console.log(`Total ${DUR.toFixed(2)}s at ${FPS} fps.`)
  } else if (cmd === 'stills') {
    const dir = path.join(ROOT, 'stills')
    fs.rmSync(dir, { recursive: true, force: true })
    fs.mkdirSync(dir, { recursive: true })
    const custom = process.argv[3]
    const shots = custom
      ? custom.split(',').map(Number).map((t) => ({ t, name: `t${t.toFixed(2).padStart(6, '0')}.jpg` }))
      : BEATS.map((b) => ({ t: b.start + b.dur * 0.6, name: `beat${String(b.index + 1).padStart(2, '0')}.jpg` }))
    for (const s of shots) {
      fs.writeFileSync(path.join(dir, s.name), Buffer.from(await frame(s.t), 'base64'))
      console.log(`stills/${s.name}`)
    }
    // always one sheet of every still (the app shows stills/sheet.jpg), for beat stills and custom times alike
    if (hasFfmpeg()) {
      const cols = Math.min(shots.length, 6), rows = Math.ceil(shots.length / cols)
      spawnSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-framerate', '1', '-i', path.join(dir, custom ? 't*.jpg' : 'beat*.jpg'), '-vf', `scale=320:-1,tile=${cols}x${rows}:padding=6:color=black`, '-frames:v', '1', path.join(dir, 'sheet.jpg')])
      console.log('stills/sheet.jpg  (all stills on one picture)')
    }
  } else if (cmd === 'video') {
    if (!hasFfmpeg()) { console.error('ffmpeg is not installed. Mac: brew install ffmpeg'); process.exit(1) }
    fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true })
    const opt = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null }
    const silent = process.argv.includes('--silent')
    const until = opt('--until') ? Math.min(DUR, Number(opt('--until'))) : DUR
    const voice = !silent && fs.existsSync(path.join(ROOT, 'voice/voice.mp3')) ? path.join(ROOT, 'voice/voice.mp3') : null
    const music = !silent && story.music && fs.existsSync(path.resolve(ROOT, story.music)) ? path.resolve(ROOT, story.music) : null
    const args = ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-']
    let mixed = null
    if (!silent) {
      if (story.customMix && fs.existsSync(path.resolve(ROOT, story.customMix))) {
        mixed = path.resolve(ROOT, story.customMix)
        console.log('audio: using custom mastered mix ->', story.customMix)
      } else {
        try { mixed = await (await import('./audio/soundtrack.js')).soundtrack(ROOT, story) } catch (e) { console.error('soundtrack failed, using the voice alone:', e.message) }
      }
    }
    if (mixed) args.push('-i', mixed, '-map', '0:v', '-map', '1:a')
    else if (voice) args.push('-i', voice)
    if (music && !mixed) args.push('-stream_loop', '-1', '-i', music)
    const mv = story.musicVolume ?? (voice ? 0.15 : 0.8)
    if (mixed) { /* mapped above */ }
    else if (voice && music) args.push('-filter_complex', `[2:a]volume=${mv}[m];[1:a][m]amix=inputs=2:duration=first:normalize=0[a]`, '-map', '0:v', '-map', '[a]')
    else if (voice) args.push('-map', '0:v', '-map', '1:a')
    else if (music) args.push('-filter_complex', `[1:a]volume=${mv}[a]`, '-map', '0:v', '-map', '[a]')
    args.push('-t', until.toFixed(3), '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-color_range', 'tv', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium')
    if (mixed || voice || music) args.push('-c:a', 'aac', '-b:a', '192k')
    const outFile = opt('--out') ? path.resolve(opt('--out')) : path.join(ROOT, 'out', 'video.mp4')
    args.push('-movflags', '+faststart', outFile)
    const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] })
    const N = Math.round(until * FPS)
    for (let n = 0; n < N; n++) {
      const buf = Buffer.from(await frame(n / FPS), 'base64')
      if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain')
      if (n % FPS === 0) process.stdout.write(`\rrendering ${Math.round((n / N) * 100)}%  (${(n / FPS).toFixed(0)}s of ${DUR.toFixed(0)}s)`)
    }
    ff.stdin.end()
    const [code] = await once(ff, 'close')
    console.log(code === 0 ? `\rDone: ${path.relative(ROOT, outFile)} (${until.toFixed(1)}s)            ` : `\nffmpeg failed (${code})`)
  }
  await browser.close()
  server.close()
}
