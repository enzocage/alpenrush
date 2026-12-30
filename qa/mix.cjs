// Exercise the same MP3 decoder and audio graph used while driving. The test
// uses no audio hardware, microphone or network.
const assert = require('node:assert/strict')
const esbuild = require('esbuild')
const { chromium } = require('playwright')

;(async () => {
  const bundle = esbuild.buildSync({
    stdin: {
      contents: `import {GameAudio, playlist} from './audio.js'
        import {motors} from './acoustics.js'
        import {selectRoute} from './track.js'
        window.harness={GameAudio, playlist, motors, selectRoute}`,
      resolveDir: process.cwd(),
    },
    loader: { '.mp3': 'dataurl' },
    bundle: true,
    write: false,
    minify: true,
  })
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  try {
    const p = await b.newPage({ offline: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    p.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) errors.push(m.text().slice(0, 200))
    })
    await p.addScriptTag({ content: bundle.outputFiles[0].text })
    const output = await p.evaluate(async () => {
      const { GameAudio, playlist, motors, selectRoute } = window.harness
      selectRoute(3)
      const audio = new GameAudio()
      const rate = 24000
      const ctx = (audio.ctx = new OfflineAudioContext(2, rate * 6, rate))
      audio.initialize()
      const engines = await Promise.all([0, 1, 2, 3].map((i) => audio.sample(i)))
      const songs = []
      for (const entry of playlist) {
        const buf = await audio.decode(entry.src)
        const channel = buf.getChannelData(0)
        let energy = 0
        for (let i = 0; i < channel.length; i += 7) energy += channel[i] ** 2
        songs.push({
          title: entry.title,
          duration: buf.duration,
          rms: Math.sqrt((7 * energy) / channel.length),
        })
      }
      for (const [id, model] of motors.entries()) {
        audio.car(id)
        await audio.sample(model[0])
        if (audio.loaded !== model[0]) throw Error('wrong engine on ' + id)
      }
      audio.car(2)
      await audio.sample(0)
      if (!audio.source || !audio.ignition || audio.neighbours.filter(Boolean).length !== 2)
        throw Error('audio not ready')
      const r = {
        speed: 43,
        lane: 0,
        distance: 250,
        elapsed: 0,
        slide: 0,
        boost: 0,
        rocket: 0,
        stun: 0,
        wheelspin: 0,
        hits: 0,
        blocks: 0,
        used: 0,
        lap: 1,
        shocks: 0,
        rivals: [],
      }
      audio.music = 0
      audio.motor = 0
      audio.effects = 0
      audio.update(r, true, false, false)
      function step(when, fn) {
        return ctx.suspend(when).then(() => {
          r.elapsed = when
          fn()
          audio.update(r, true, false, false)
          return ctx.resume()
        })
      }
      const events = [
        step(0.5, () => {
          audio.motor = 0.46
        }),
        step(1.5, () => {
          r.distance = 564
          r.speed = 67
          r.rivals = [
            { distance: 565, lane: -3, speed: 45 },
            { distance: 560, lane: 4, speed: 53 },
          ]
        }),
        step(2.5, () => {
          audio.effects = 0.65
          audio.music = 0.5
          r.rocket = 3.15
          r.used++
          r.speed = 109
          r.boost = 1
        }),
        step(3.65, () => {
          r.warning = 1
          r.rocket = 0
          r.boost = 0
          r.blocks++
        }),
        step(4.2, () => {
          r.hits++
          r.shocks++
          r.stun = 1
          r.speed = 0
          r.rivals = []
        }),
        step(4.9, () => {
          audio.motor = audio.music = audio.effects = 0
        }),
      ]
      const result = await ctx.startRendering()
      await Promise.all(events)
      function values(first, last) {
        let e = 0,
          peak = 0,
          difference = 0
        const l = result.getChannelData(0),
          r = result.getChannelData(1)
        for (let i = rate * first; i < rate * last; i++) {
          e += l[i] ** 2 + r[i] ** 2
          difference += Math.abs(l[i] - r[i])
          peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
        }
        const n = (last - first) * rate
        return { rms: Math.sqrt(e / (2 * n)), peak, stereo: difference / n }
      }
      return {
        songs,
        engines: engines.map((x) => x.duration),
        ignition: audio.ignition.duration,
        silence: values(0, 0.5),
        single: values(0.75, 1.5),
        tunnel: values(1.8, 2.5),
        power: values(2.6, 4.7),
        fade: values(5.8, 6),
        all: values(0, 6),
      }
    })
    assert.deepEqual(errors, [])
    const { songs, engines, ignition, silence, single, tunnel, power, fade, all } = output
    assert.equal(songs.length, 12)
    assert.equal(new Set(songs.map((t) => t.title)).size, 12)
    assert.ok(
      songs.every((t) => t.duration > 60 && t.rms > 0.025 && t.rms < 0.35),
      JSON.stringify(songs),
    )
    assert.ok(engines.every((v) => v > 7.5 && v < 9))
    assert.ok(ignition > 0.5)
    assert.equal(silence.peak, 0)
    assert.ok(single.rms > 0.001 && tunnel.rms > 0.001 && tunnel.stereo > 0.0001)
    assert.ok(power.rms > 0.02 && all.peak < 1, JSON.stringify(power))
    assert.ok(fade.rms < 0.0002)
    console.log(
      JSON.stringify({
        tracks: songs.length,
        engines,
        ignition,
        silence,
        single,
        tunnel,
        power,
        fade,
        all,
      }),
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
