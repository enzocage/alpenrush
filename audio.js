import apex from './assets/apex.mp3'
import velocity from './assets/velocity.mp3'
import touring from './assets/touring.mp3'
import afterglow from './assets/afterglow.mp3'
import redline from './assets/redline.mp3'
import outlaw from './assets/outlaw.mp3'
import glacier from './assets/glacier.mp3'
import groove from './assets/groove.mp3'
import subline from './assets/subline.mp3'
import summit from './assets/summit.mp3'
import palm from './assets/palm.mp3'
import ignition from './assets/ignition.mp3'
import lantern from './assets/lantern.mp3'
import clutch from './assets/clutch.mp3'
import boxflat from './assets/boxflat.mp3'
import sixcyl from './assets/sixcyl.mp3'
import electric from './assets/current.mp3'
import { defaultCar } from './roster.js'
import { length, route } from './track.js'
import { drivetrain, motors, motorSettings, enclosure, passBy } from './acoustics.js'

const engineBank = [touring, sixcyl, boxflat, electric]

export const playlist = [
  { title: 'Ridgeline', genre: 'Orchester & Breaks', bpm: 152, src: summit },
  { title: 'Neon Afterglow', genre: 'Synthwave', bpm: 132, src: afterglow },
  { title: 'Dust Outlaw', genre: 'Desert Rock', bpm: 148, src: outlaw },
  { title: 'Polar Echo', genre: 'Progressive Trance', bpm: 138, src: glacier },
  { title: 'Redline', genre: 'Drum & Bass', bpm: 174, src: redline },
  { title: 'Pit Stop Brass', genre: 'Jazz-Funk', bpm: 122, src: groove },
  { title: 'Subline', genre: 'Bass House', bpm: 126, src: subline },
  { title: 'Palma Azul', genre: 'Latin House', bpm: 128, src: palm },
  { title: 'Apex Soleil', genre: 'Electro', bpm: 132, src: apex, level: 0.69 },
  { title: 'Velocity', genre: 'Drum & Bass', bpm: 174, src: velocity, level: 0.87 },
  { title: 'Lantern Sprint', genre: 'Taiko & Breaks', bpm: 154, src: lantern },
  { title: 'Clutch Kick', genre: 'Pop-Punk', bpm: 168, src: clutch },
]
export function preference(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('alpen:' + key)) ?? fallback
  } catch {
    return fallback
  }
}
export function remember(key, value) {
  try {
    localStorage.setItem('alpen:' + key, JSON.stringify(value))
  } catch {}
}

export class GameAudio {
  enabled = preference('sound', true)
  music = preference('music', 0.42)
  effects = preference('effects', 0.5)
  motor = preference('motor', 0.25)
  model = defaultCar
  samples = new Map()
  song = 0
  preview = false
  auto = preference('radio', true)
  get title() {
    return playlist[this.song].title
  }
  start() {
    if (!this.enabled || !window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.initialize()
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
  }
  async decode(src) {
    const res = await fetch(src)
    return this.ctx.decodeAudioData(await res.arrayBuffer())
  }
  channel(bus) {
    const gain = this.ctx.createGain()
    gain.gain.value = 0
    gain.connect(bus)
    return gain
  }
  initialize() {
    const ctx = this.ctx
    const limiter = ctx.createDynamicsCompressor()
    this.limiter = limiter
    limiter.threshold.value = -10
    limiter.ratio.value = 5
    limiter.connect(ctx.destination)
    this.master = this.channel(limiter)
    this.bus = this.channel(this.master)
    this.player = this.channel(this.master)
    this.engine = this.channel(this.master)
    this.exhaust = ctx.createBiquadFilter()
    this.exhaust.type = 'lowpass'
    this.exhaust.Q.value = -4
    this.exhaust.connect(this.engine)
    // Early reflections are fed only by the motor bus. The radio remains
    // clear and the motor fader also mutes nearby opponents and the tunnel.
    this.echo = this.channel(this.master)
    const walls = ctx.createBiquadFilter()
    walls.type = 'lowpass'
    walls.frequency.value = 740
    this.engine.connect(walls)
    for (const [seconds, level, side] of [
      [0.039, 0.247, -0.79],
      [0.063, 0.192, 0.79],
      [0.117, 0.115, -0.38],
    ]) {
      const delay = ctx.createDelay(0.18)
      delay.delayTime.value = seconds
      const send = ctx.createGain()
      send.gain.value = level
      walls.connect(delay).connect(send)
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner()
        pan.pan.value = side
        send.connect(pan).connect(this.echo)
      } else send.connect(this.echo)
    }
    this.decode(ignition)
      .then((b) => {
        this.ignition = b
      })
      .catch(() => {})
    this.car(this.model)
    this.neighbours = []
    for (const i of [1, 2]) {
      this.sample(i)
        .then((buffer) => {
          const filter = ctx.createBiquadFilter()
          filter.type = 'lowpass'
          filter.Q.value = -4
          filter.frequency.value = 671
          const pan = ctx.createStereoPanner?.()
          if (pan) filter.connect(pan)
          const send = this.channel(this.master)
          ;(pan ?? filter).connect(send)
          const loop = ctx.createBufferSource()
          loop.buffer = buffer
          loop.loop = true
          loop.connect(filter)
          loop.start(0, i * 1.824)
          this.neighbours[i - 1] = { loop, pan, gain: send.gain }
        })
        .catch((e) => console.warn('Umgebungsgeräusch konnte nicht geladen werden', e))
    }
    this.buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const noise = this.buffer.getChannelData(0)
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1
    this.wind = this.noise(380, 1)
    this.tires = this.noise(1300, 4)
    this.turbo = this.noise(480, 2.1)
    this.play()
  }
  sample(index) {
    if (!this.samples.has(index)) this.samples.set(index, this.decode(engineBank[index]))
    return this.samples.get(index)
  }
  car(id) {
    this.model = id
    if (!this.ctx) return
    const bank = motors[id][0]
    if (bank === this.loaded && this.engineLoop) return
    this.sample(bank)
      .then((buffer) => {
        if (motors[this.model][0] !== bank || this.loaded === bank) return
        this.engineLoop?.stop()
        this.engineLoop?.disconnect()
        const loop = this.ctx.createBufferSource()
        loop.buffer = buffer
        loop.loop = true
        loop.playbackRate.value = motors[this.model][1]
        loop.connect(this.exhaust)
        loop.start()
        this.engineLoop = loop
        this.loaded = bank
      })
      .catch((e) => console.warn('Motor konnte nicht geladen werden', e))
  }
  captureTrack() {
    if (!this.ctx || !this.enabled || !this.ctx.createMediaStreamDestination) return
    if (!this.output) {
      this.output = this.ctx.createMediaStreamDestination()
      this.limiter.connect(this.output)
    }
    return this.output.stream.getAudioTracks()[0]?.clone()
  }
  async play() {
    if (!this.ctx) return
    const ticket = (this.ticket = Symbol())
    const ctx = this.ctx
    this.changing = true
    const track = playlist[this.song]
    try {
      const buf = await this.decode(track.src)
      if (ticket !== this.ticket) return
      const old = this.source
      if (old) {
        old.onended = null
        old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.24)
        old.stop(ctx.currentTime + 1)
      }
      const node = ctx.createBufferSource()
      node.buffer = buf
      node.gain = this.channel(this.player)
      node.gain.gain.setTargetAtTime(track.level ?? 1, ctx.currentTime, old ? 0.23 : 0.09)
      node.connect(node.gain)
      node.onended = () => {
        if (this.source === node) {
          this.source = null
          if (!this.changing) this.next()
        }
      }
      this.source = node
      node.start()
      this.trackEnd = ctx.currentTime + buf.duration
    } catch (e) {
      console.warn('Musik konnte nicht geladen werden', e)
    } finally {
      if (ticket === this.ticket) this.changing = false
    }
  }
  choose(id, play = true) {
    if (!playlist[id]) return
    const changed = id !== this.song
    this.song = id
    if (play && (changed || !this.source)) this.play()
    this.onTrack?.()
  }
  next() {
    this.choose((this.song + 1) % playlist.length)
  }
  station(index) {
    if (this.auto) this.choose(index)
    else if (!this.ctx) this.choose(preference('song', 0), false)
  }
  noise(hz, q, duration = 0) {
    const src = this.ctx.createBufferSource(),
      now = this.ctx.currentTime
    src.buffer = this.buffer
    src.loop = !duration
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    const gain = this.channel(this.bus)
    src.connect(filter).connect(gain)
    src.start(now, Math.random() * 1.8)
    if (duration) {
      gain.gain.setValueAtTime(0.62, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      src.stop(now + duration)
    }
    return { gain: gain.gain, hz: filter.frequency }
  }
  cue(start, end, duration, level = 0.14) {
    if (!this.ctx || !this.enabled) return
    const ctx = this.ctx,
      now = ctx.currentTime
    const src = ctx.createOscillator(),
      gain = this.channel(this.bus)
    src.frequency.setValueAtTime(start, now)
    src.frequency.exponentialRampToValueAtTime(end, now + duration)
    src.connect(gain)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(level, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    src.start(now)
    src.stop(now + duration)
  }
  update(race, gas, brake, paused) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const audition = paused && this.preview
    if (this.enabled && (!paused || audition) && this.ctx.state === 'suspended' && this.suspended) {
      this.suspended = false
      this.ctx.resume().catch(() => {})
    }
    const ramp = (param, v, t = 0.055) => param.setTargetAtTime(v, now, t)
    if (!this.enabled || (paused && !audition)) {
      if (!this.suspended) {
        this.suspended = true
        ramp(this.master.gain, 0, 0.022)
        setTimeout(() => {
          if (this.suspended) this.ctx.suspend()
        }, 130)
      }
      return
    }
    this.suspended = false
    if (this.source && !this.changing && now > this.trackEnd - 1.08) this.next()
    ramp(this.master.gain, 1)
    ramp(this.player.gain, this.music * (race.rocket > 2.66 && !paused ? 0.76 : 1))
    if (audition) {
      ramp(this.bus.gain, 0)
      ramp(this.engine.gain, 0)
      ramp(this.echo.gain, 0)
      this.neighbours.forEach((n) => ramp(n.gain, 0))
      return
    }
    ramp(this.bus.gain, this.effects)
    const { gear } = drivetrain(race.speed, this.model)
    if (gear !== this.previousGear) {
      this.shift = now
      this.previousGear = gear
    }
    const torque = gas && !brake && now - this.shift > 0.135
    const engine = motorSettings(this.model, race.speed, race.wheelspin, torque, race.stun)
    if (this.engineLoop) ramp(this.engineLoop.playbackRate, engine.pitch, 0.134)
    ramp(this.engine.gain, engine.level * this.motor, 0.09)
    ramp(this.exhaust.frequency, engine.cutoff, 0.13)
    ramp(this.echo.gain, this.motor ? enclosure(route.id, race.distance % length) : 0, 0.119)
    const lanes = passBy(race, length)
    this.neighbours.forEach(({ loop, pan, gain }, i) => {
      const near = lanes[i]
      ramp(gain, (near?.level ?? 0) * this.motor, 0.067)
      if (near) {
        if (pan) ramp(pan.pan, near.pan, 0.062)
        ramp(loop.playbackRate, near.pitch, 0.103)
      }
    })
    ramp(this.wind.gain, race.speed * 0.00114)
    ramp(
      this.tires.gain,
      Math.min(1, race.speed / 35) * (brake ? 0.095 : Math.abs(race.slide) * 0.16) +
        race.wheelspin * 0.07,
    )
    ramp(this.tires.hz, 900 + 430 * Math.abs(race.slide) + 110 * Math.sin(race.elapsed * 19))
    ramp(this.turbo.gain, race.boost * 0.27)
    ramp(this.turbo.hz, 330 + race.speed * 12)
    if (race.rocket > this.rocket && this.ignition) {
      const source = this.ctx.createBufferSource()
      source.buffer = this.ignition
      source.connect(this.bus)
      source.start()
    }
    if (race.warning && !this.warning) this.cue(370, 780, 0.42, 0.18)
    if (race.shocks > this.shocks) {
      this.noise(890, 1.9, 0.45)
      this.cue(490, 39, 0.63, 0.24)
    }
    if (race.blocks > this.blocks) this.cue(230, 1240, 0.43, 0.22)
    if (!race.stun && this.stun) this.cue(69, 145, 0.31, 0.14)
    this.warning = race.warning
    this.blocks = race.blocks
    this.shocks = race.shocks
    this.stun = race.stun
    if (race.boost && !this.boost && !race.rocket) this.noise(415, 0.6, 0.51)
    if (race.hits > this.hits) {
      this.noise(173, 0.65, 0.41)
      this.cue(91, 37, 0.28, 0.46)
    }
    if (race.item && !this.item) this.cue(567, 1530, 0.24, 0.135)
    if (race.used > this.used) this.cue(race.rocket ? 129 : 340, 48, 0.43, race.rocket ? 0.36 : 0.28)
    this.rocket = race.rocket
    if (race.lap > this.lap) this.cue(620, 1030, 0.46, 0.12)
    this.lap = race.lap
    this.hits = race.hits
    this.item = race.item
    this.boost = race.boost
    this.used = race.used
  }
}
