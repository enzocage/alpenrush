import * as T from 'three'
import wasm from './race.wasm'
import { createRace, step, rivalCount } from './simulation.js'
import { fleet } from './field.js'
import { frame, length, mapPoints, curvature, route, routes, selectRoute, bounds } from './track.js'
import { scenery } from './scenery.js'
import { GameAudio, remember, preference, playlist } from './audio.js'
import { drivetrain } from './acoustics.js'
import { effects } from './effects.js'
import { powers, items } from './items.js'
import { vehicle } from './vehicles.js'
import { roster, defaultCar } from './roster.js'
import { theater, replay } from './theater.js'
import { cinematicView } from './replay.js'
import { speedLens } from './speed.js'
import { createGarage } from './garage.js'
import { Cup, classify, format } from './competition.js'
import { gridMode, showStandings } from './scoreboard.js'
import { Controller, navigate } from './controller.js'
import { TouchDrive } from './touch.js'

const $ = (selector) => document.querySelector(selector)
const race = createRace(wasm)
const dialog = $('dialog')
const keys = new Set()
const touch = new TouchDrive()
const down = (...codes) => codes.some((code) => keys.has(code) || touch.held(code))
const pad = new Controller()
const gas = () => down('KeyW', 'ArrowUp') || pad.gas
const brake = () => down('KeyS', 'ArrowDown') || pad.brake
const steering = () => down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') || touch.steer || pad.steer
const splits = []
let cupEnabled = false,
  cup

let running = false,
  accumulator = 0,
  view = 0,
  loading = true
let loadRoute, openGarage
let selected = defaultCar
const audio = new GameAudio()
let difficulty = preference('difficulty', 1)
$('#difficulty').value = String(difficulty)
$('#difficulty').onchange = (e) => {
  difficulty = Number(e.target.value)
  if (!running) race.reset(difficulty, selected)
  remember('difficulty', difficulty)
}
function sound() {
  audio.enabled = !audio.enabled
  remember('sound', audio.enabled)
  if (audio.enabled) audio.start()
  showSound()
}
function showSound() {
  $('#sound').setAttribute('aria-pressed', String(audio.enabled))
  $('#sound').setAttribute('aria-label', audio.enabled ? 'Ton ausschalten' : 'Ton einschalten')
  $('#waves').setAttribute('d', audio.enabled ? 'M16 9q3 3 0 6m3-9q6 6 0 12' : 'M16 9l6 6m0-6-6 6')
}
showSound()
const radio = $('#station')
$('label[for="station"]').textContent = 'Radio · ' + playlist.length + ' Titel'
for (const [i, t] of playlist.entries())
  radio.add(new Option(t.title + ' · ' + t.genre + ' · ' + t.bpm + ' BPM', i))
$('#autoplay').checked = audio.auto
let airTimer
function onAir() {
  const track = playlist[audio.song]
  radio.value = String(audio.song)
  if (!running || dialog.open || !audio.enabled || !audio.music) return
  const label = $('#onAir')
  label.hidden = false
  label.textContent = '♪   ' + track.title + '   ·   ' + track.genre
  clearTimeout(airTimer)
  airTimer = setTimeout(() => {
    label.hidden = true
  }, 3100)
}
audio.onTrack = onAir
function preview(play) {
  audio.preview = play
  $('#listen').textContent = play ? 'Stopp' : 'Anhören'
  if (play) {
    if (!audio.enabled) sound()
    else audio.start()
  }
}
function tune(index) {
  if (dialog.open) preview(true)
  audio.auto = false
  $('#autoplay').checked = false
  remember('radio', false)
  remember('song', index)
  audio.choose(index)
}
$('#autoplay').onchange = (e) => {
  audio.auto = e.target.checked
  remember('radio', audio.auto)
  if (audio.auto) {
    preview(true)
    audio.station(routes.indexOf(route))
  } else remember('song', audio.song)
}
radio.onchange = () => tune(Number(radio.value))
$('#listen').onclick = () => preview(!audio.preview)
$('#skip').onclick = () => tune((audio.song + 1) % playlist.length)
$('#prev').onclick = () => tune((audio.song + playlist.length - 1) % playlist.length)
dialog.addEventListener('close', () => preview(false))
for (const id of ['motor', 'effects', 'music']) {
  const slider = $('#' + id)
  slider.value = Math.round(audio[id] * 100)
  slider.oninput = () => {
    audio[id] = Number(slider.value) / 100
    remember(id, audio[id])
  }
}
function useItem() {
  if (running && !dialog.open && !race.done) race.activate(length)
}
$('#capsule').onclick = useItem
function cameraView() {
  view = (view + 1) % 3
  dirty = true
}
function showDialog(rows) {
  showStandings(race, selected, cup, rows, splits)
  $('#watch').hidden = replay.duration < 0.45
  dialog.showModal()
  const primary = rows ? ($('#continueCup').hidden ? '#reset' : '#continueCup') : '#resume'
  $(primary).focus({ preventScroll: true })
  dialog.scrollTop = 0
}
function pause() {
  if (race.done || loading || garage.active) return
  keys.clear()
  touch.clear()
  if (dialog.open) dialog.close()
  else showDialog()
}
function grid() {
  pad.release()
  cinema.close(false)
  replay.reset()
  dialog.close()
  keys.clear()
  touch.clear()
  clearTimeout(airTimer)
  $('#onAir').hidden = true
  splits.length = 0
  race.reset(difficulty, selected)
  running = false
  document.body.classList.add('grid')
  gridMode(cupEnabled, cup)
  resize()
  accumulator = 0
  $('#help').hidden = false
}
function exitCup() {
  cup = undefined
  cupEnabled = false
  grid()
}
function reset() {
  if (loading) return
  if (cup?.complete) exitCup()
  else if (!cup || !race.done) grid()
}
function toggleCup() {
  if (running || cup || loading || garage.active || dialog.open) return
  cupEnabled = !cupEnabled
  gridMode(cupEnabled, cup)
}
function finish() {
  keys.clear()
  touch.clear()
  const rows = classify(race, selected)
  cup?.record(route.id, rows)
  showDialog(rows)
}
function advanceCup() {
  if (!cup || !race.done || cup.complete || loading) return
  running = false
  loadRoute(routes.findIndex((r) => r.id === cup.next))
}
$('#cup').onclick = toggleCup
$('#continueCup').onclick = advanceCup
$('#leaveCup').onclick = exitCup
$('#camera').onclick = cameraView
$('#pause').onclick = pause
$('#resume').onclick = pause
$('#reset').onclick = reset
$('#sound').onclick = sound
dialog.oncancel = (e) => {
  e.preventDefault()
  pause()
}
window.addEventListener('keydown', (e) => {
  if (garage.active) {
    garage.key(e)
    if (e.code !== 'KeyW' || garage.active) return
  }
  if (e.code === 'KeyK' && !e.repeat) {
    toggleCup()
    return
  }
  if (e.code === 'KeyG' && !e.repeat && !running && !dialog.open && !cup) {
    openGarage?.()
    return
  }
  if (!dialog.open && !replay.active && (e.code.startsWith('Arrow') || e.code === 'Space'))
    e.preventDefault()
  if (e.repeat) return
  if (cinema.key(e)) return
  if (e.code === 'KeyV' && running) {
    cinema.open()
    return
  }
  if (!running && !dialog.open && /^Digit[1-4]$/.test(e.code)) {
    loadRoute?.(Number(e.code.at(-1)) - 1)
    return
  }
  if (e.code === 'KeyW' || e.code === 'ArrowUp') audio.start()
  if (e.code === 'KeyE') useItem()
  else if (e.code === 'KeyN') {
    if (dialog.open) $('#skip').click()
    else audio.next()
  } else if (e.code === 'KeyC') cameraView()
  else if (e.code === 'KeyR') reset()
  else if (e.code === 'KeyP' || (e.code === 'Escape' && !dialog.open)) pause()
  else if (e.code === 'KeyM') sound()
  else if (!dialog.open) keys.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function leaveGame() {
  pad.release()
  keys.clear()
  touch.clear()
  if (replay.active) {
    if (!replay.paused) cinema.pause()
    return
  }
  if (running && !dialog.open) pause()
}
window.addEventListener('blur', leaveGame)
window.addEventListener('pagehide', leaveGame)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leaveGame()
})

const driveArea = $('main')
const touchMode = $('#touchMode')
const mobile = matchMedia('(any-pointer: coarse), (max-width: 680px)')
touchMode.value = preference('touchMode', 'gestures') === 'buttons' ? 'buttons' : 'gestures'
function applyTouchMode() {
  touch.clear()
  document.body.classList.toggle('gestures', mobile.matches && touchMode.value === 'gestures')
}
touchMode.onchange = () => {
  remember('touchMode', touchMode.value)
  applyTouchMode()
}
applyTouchMode()
mobile.addEventListener('change', applyTouchMode)
window.addEventListener('resize', () => touch.clear())
driveArea.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || loading || garage.active || replay.active || dialog.open || race.done) return
  const button = e.target.closest('#touch button')
  if (button) {
    touch.buttons.set(e.pointerId, button.dataset.key)
  } else {
    if (!document.body.classList.contains('gestures') || e.target.closest('button, nav, #picker')) return
    if (!touch.start(e.pointerId, e.clientX, e.clientY, innerWidth, innerHeight)) return
  }
  e.preventDefault()
  driveArea.setPointerCapture(e.pointerId)
  if (button?.dataset.key === 'KeyW' || touch.right?.id === e.pointerId) audio.start()
})
driveArea.addEventListener('pointermove', (e) => {
  if (touch.move(e.pointerId, e.clientX, e.clientY)) useItem()
})
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  driveArea.addEventListener(name, (e) => touch.end(e.pointerId))
}
driveArea.addEventListener('contextmenu', (e) => {
  if (mobile.matches) e.preventDefault()
})

const choices = routes.map((course, i) => {
  const b = document.createElement('button')
  b.innerHTML = '<span>' + course.name + '</span><label>' + course.light + '</label>'
  b.style.setProperty('--color', course.accent)
  b.title = i + 1 + ' · ' + course.region + ' bei ' + course.light
  b.setAttribute('aria-keyshortcuts', String(i + 1))
  b.onclick = () => loadRoute?.(i)
  $('#picker').append(b)
  return b
})
function showRoute() {
  const outline = 'M' + mapPoints.map((p) => p.x + ',' + p.z).join('L') + 'Z'
  $('#map').setAttribute('viewBox', bounds.join(' '))
  for (const line of document.querySelectorAll('#map path')) line.setAttribute('d', outline)
  choices.forEach((b, i) => b.setAttribute('aria-pressed', String(routes[i] === route)))
  $('#venue').textContent = route.name + ' · ' + (length / 1000).toFixed(2).replace('.', ',') + ' km'
}
const dots = Array.from({ length: rivalCount }, () => {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  circle.setAttribute('r', 16)
  $('#map').insertBefore(circle, $('#ownDot'))
  return circle
})
const bars = Array.from({ length: 22 }, () => $('#meter').appendChild(document.createElement('i')))
let scene
const camera = new T.PerspectiveCamera(54, 1, 0.08, 1800)
const surface = document.createElement('canvas')
const gl = surface.getContext('webgl2', { antialias: true })
if (!gl) {
  document.body.classList.remove('loading')
  $('main').textContent = 'Für Alpenrush benötigst du einen Browser mit WebGL 2.'
  throw Error('WebGL 2 ist nicht verfügbar')
}
const debug = gl.getExtension('WEBGL_debug_renderer_info')
const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
const renderer = new T.WebGLRenderer({ canvas: surface, context: gl })
const lens = speedLens(renderer, software)
let motion = preference('motion', matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.18 : 1)
$('#motion').value = Math.round(motion * 100)
$('#motion').oninput = (e) => {
  motion = Number(e.target.value) / 100
  remember('motion', motion)
}
let dirty = true
const cinema = theater(surface, audio, () => {
  if (replay.active) touch.clear()
  dirty = true
})
let quality = preference('quality', 'auto')
let resolution = 1,
  frames = 0,
  frameTime = 0
$('#quality').value = quality
$('#quality').onchange = (e) => {
  quality = e.target.value
  resolution = 1
  remember('quality', quality)
  resize()
}
renderer.shadowMap.type = T.PCFShadowMap
document.body.prepend(renderer.domElement)
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  const ultra = quality === 'high'
  renderer.shadowMap.enabled = ultra || (!software && quality !== 'low')
  const maxPixels = ultra ? 6400000 : quality === 'low' ? 1100000 : 3200000
  const native = Math.min(devicePixelRatio * (ultra ? 1.27 : 1), ultra ? 2 : 1.75)
  const scale = ultra
    ? native
    : quality === 'low'
      ? software
        ? 0.53
        : 0.82
      : software && running
        ? 0.65
        : resolution * native
  renderer.setPixelRatio(Math.min(scale, Math.sqrt(maxPixels / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight)
  dirty = true
}
function adjustQuality(dt) {
  if (software || quality !== 'auto') return
  frames++
  frameTime += dt
  if (frameTime < 2.6) return
  const fps = frames / frameTime
  const next = T.MathUtils.clamp(resolution + (fps < 42 ? -0.12 : fps > 56 ? 0.06 : 0), 0.64, 1)
  frames = frameTime = 0
  if (next !== resolution) {
    resolution = next
    resize()
  }
}
window.addEventListener('resize', resize)
resize()

function releaseWorld(scene) {
  const resources = new Set()
  scene.traverse((obj) => {
    if (obj.isInstancedMesh) resources.add(obj)
    if (obj.shadow) resources.add(obj.shadow)
    if (obj.geometry) resources.add(obj.geometry)
    if (obj.material) {
      for (const m of [].concat(obj.material)) {
        resources.add(m)
        if (m.map) resources.add(m.map)
      }
    }
  })
  resources.forEach((r) => r.dispose())
  scene.clear()
  renderer.renderLists.dispose()
}

const garage = createGarage(renderer, software, releaseWorld)
const keyHint = $('#help').innerHTML
let gamepads = typeof navigator.getGamepads === 'function'
function controller() {
  if (!gamepads || document.hidden) return
  let list
  try {
    list = navigator.getGamepads()
  } catch {
    // Some hosts turn off the Gamepad API in embedded pages.
    gamepads = false
    list = []
  }
  const last = pad.index
  const lost = pad.read(list)
  if (last !== pad.index) {
    const active = pad.index !== undefined
    $('#help').innerHTML = active
      ? '<kbd>RT</kbd> Gas <kbd>LT</kbd> Bremse <kbd>A</kbd> Nitro <kbd>B</kbd> Drift <kbd>X</kbd> Extra'
      : keyHint
    $('#cup kbd').textContent = active ? 'X' : 'K'
    $('#openGarage kbd').textContent = active ? 'B' : 'G'
    $('#capsule kbd').textContent = active ? 'X' : 'E'
  }
  if (lost && running && !dialog.open) {
    if (replay.active) {
      if (!replay.paused) cinema.pause()
    } else pause()
    return
  }
  if (pad.index === undefined || loading) return
  if (garage.active) {
    for (const [k, code] of [
      ['left', 'ArrowLeft'],
      ['right', 'ArrowRight'],
      ['up', 'ArrowUp'],
      ['down', 'ArrowDown'],
      ['ok', 'Enter'],
      ['back', 'Escape'],
    ]) {
      if (!pad.tap(k)) continue
      pad.release()
      garage.key({ code, target: document.body, preventDefault() {} })
      return
    }
    return
  }
  if (replay.active) {
    if (pad.tap('view') || pad.tap('back')) cinema.close()
    else if (pad.tap('camera')) $('#angle').click()
    else if (pad.tap('item')) $('#rate').click()
    else if (pad.tap('ok') || pad.tap('menu')) cinema.pause()
    return
  }
  if (dialog.open) {
    if (!race.done && (pad.tap('menu') || pad.tap('back'))) pause()
    else if (pad.tap('view') && !$('#watch').hidden) cinema.open()
    else if (pad.pressed.size) navigate(dialog, pad)
    return
  }
  if (pad.tap('menu')) {
    pause()
    return
  }
  if (pad.tap('camera')) cameraView()
  if (pad.gas && !audio.ctx) audio.start()
  if (!running) {
    const shift = Number(pad.tap('next')) - Number(pad.tap('previous'))
    if (shift) loadRoute((routes.indexOf(route) + shift + routes.length) % routes.length)
    if (pad.tap('back')) openGarage()
    if (pad.tap('item')) toggleCup()
  } else if (pad.tap('item')) useItem()
  else if (pad.tap('view')) cinema.open()
  else if (pad.tap('next')) audio.next()
}

async function start() {
  await document.fonts.load('italic 900 48px Exo')
  let sky, cars, fx, updateItems, field, hero, squad
  let force = 0,
    shown = -1
  function gridCars() {
    const change = $('#openGarage')
    change.title = roster[selected].name + ' · Fahrzeug wechseln (G)'
    change.setAttribute('aria-label', 'Garage öffnen, ausgewählt ist ' + roster[selected].name)
    if (squad?.parent) {
      squad.removeFromParent()
      releaseWorld(squad)
    }
    squad = new T.Group()
    scene.add(squad)
    field = fleet(squad, sky.map, selected, dots)
    hero = vehicle(squad, selected, sky.map)
    cars = [...field.racers, hero]
    fx = effects(squad, renderer, hero.group)
    updateItems = items(squad, cars)
    force = 0
    dirty = true
  }
  openGarage = () => {
    if (running || cup || dialog.open || garage.active) return
    keys.clear()
    touch.clear()
    garage.open(selected, (id) => {
      if (id !== selected) {
        selected = id
        audio.car(selected)
        race.reset(difficulty, selected)
        if (scene && !loading) gridCars()
      }
      dirty = true
    })
  }
  $('#openGarage').onclick = openGarage
  loadRoute = async (index) => {
    if (!routes[index] || (cup && routes[index].id !== cup.next)) return
    if (scene && (loading || running || routes[index] === route)) return
    loading = true
    document.body.classList.add('loading')
    selectRoute(index)
    race.reset(difficulty, selected)
    audio.station(routes.indexOf(route))
    $('#loadingText').textContent = route.name + ' wird aufgebaut'
    if (scene) {
      grid()
      sky.dispose()
      releaseWorld(scene)
    }
    showRoute()
    scene = new T.Scene()
    sky = await scenery(scene, race, renderer.capabilities.maxTextureSize)
    gridCars()
    remember('route', route.id)
    dirty = true
    loading = false
    document.body.classList.remove('loading')
  }
  if (!scene) openGarage()
  const first = location.hash.slice(1) || preference('route', 'alps')
  await loadRoute(
    Math.max(
      0,
      routes.findIndex((r) => r.id === first),
    ),
  )
  function hud(race) {
    $('#nitro i').style.transform = 'scaleX(' + race.charge / 100 + ')'
    const first = race.place === 1
    const gap = first
      ? race.distance - Math.max(...race.rivals.map((c) => c.distance))
      : Math.min(
          ...race.rivals.map((c) =>
            c.distance > race.distance ? c.distance - race.distance : Infinity,
          ),
        )
    $('#gap').textContent = Number.isFinite(gap)
      ? (first ? 'Vorsprung  ' : 'Auf P' + (race.place - 1) + '  ') + Math.round(Math.max(0, gap)) + ' m'
      : ''
    if (race.item !== shown) {
      shown = race.item
      $('#capsule').hidden = !race.item
      const power = powers[race.item - 1]
      if (power) {
        $('#capsule').style.color = power.color
        $('#capsule svg path').setAttribute('d', power.path)
        $('#capsule span').textContent = power.name + (race.item === 1 ? ' · Auto' : '')
        $('#capsule').setAttribute('aria-label', power.name + ' einsetzen')
      }
    }
    const countdown = (s) => s.toFixed(1).replace('.', ',') + ' s'
    const sender = race.rivals[race.sender]
    const threat = sender.distance - race.distance
    const alert =
      race.item === 1 || race.shield
        ? 'Schild bereit'
        : Math.abs(threat) > 78
          ? 'Außer Reichweite'
          : 'Impuls ' + (threat < 0 ? 'von hinten' : 'von vorn')
    const message = race.stun
      ? 'Antrieb aus · ' + countdown(race.stun)
      : race.autoShield
        ? 'Impuls geblockt!'
        : race.warning
          ? alert + ' · ' + countdown(race.warning)
          : race.impact > 0.18
            ? 'Kontakt!'
            : race.pulse > 0.05 && !race.enemyPulse
              ? 'Impuls · ' + race.pulseHits + ' Treffer'
              : race.rocket
                ? 'Rakete · ' + countdown(race.rocket)
                : race.shield
                  ? 'Schild · ' + countdown(race.shield)
                  : race.boost
                    ? 'Nitro'
                    : race.driftMetres > 0
                      ? 'Drift · ' + Math.round(race.driftMetres) + ' m'
                      : race.draft > 0.09
                        ? 'Windschatten'
                        : race.lap > 1 && race.elapsed - race.split < 2.8
                          ? 'Runde ' + race.lap + '  ·  ' + format(race.lastLap)
                          : ''
    $('#cue').hidden = !message
    $('#cue').textContent = message
    $('#cue').style.color =
      race.stun || race.warning
        ? '#ffa3ff'
        : race.impact > 0.18
          ? '#ff8b67'
          : race.boost || race.shield
            ? '#69efff'
            : '#e3ff6a'
  }
  function position(race, stopping, turn) {
    const f = frame(race.distance)
    hero.group.position.copy(f.position).addScaledVector(f.side, race.lane)
    $('#ownDot').setAttribute('cx', hero.group.position.x)
    $('#ownDot').setAttribute('cy', hero.group.position.z)
    hero.group.rotation.y = f.yaw - race.yaw
    hero.update(
      race.distance,
      stopping || race.stun,
      turn,
      race.lateral * 0.0024 + race.load * 0.028,
      race.pitch * 0.05,
    )
    return f
  }
  function draw(state) {
    renderState(state ?? race)
  }
  function renderState(race) {
    const stopping = replay.active ? race.brake : brake(),
      turn = replay.active ? race.steer : steering()
    const f = position(race, stopping, turn)
    const mobile = Math.max(0, 1 - camera.aspect)
    const launch = race.rocket ? Math.max(0, 3.15 - race.rocket) : 10
    const punch = motion * Math.exp(-launch * 4.25) * Math.sin(launch * 10.2)
    const firing = motion * force
    camera.fov = 52 + race.speed * 0.09 + mobile * 31 + firing * (race.rocket ? 14 : 7) + punch * 12
    camera.updateProjectionMatrix()
    camera.position
      .copy(f.position)
      .addScaledVector(f.side, race.lane * 0.86)
      .addScaledVector(f.tangent, -7.45 - mobile * 1.6 - punch * 1.72 - firing * 0.46)
    const height = selected === 5 ? 0.49 : selected === 10 ? 0.36 : selected === 6 ? 0.19 : 0
    camera.position.y = 2.73 + mobile * 1.1 - firing * 0.33 + height
    const next = frame(race.distance + 11)
    const aim = next.position.addScaledVector(next.side, race.lane * 0.95)
    aim.y = 0.32
    camera.lookAt(aim)
    if (view === 1) {
      camera.position.addScaledVector(f.tangent, -2.14)
      camera.position.y += 1.75
      camera.lookAt(aim)
    } else if (view === 2) {
      camera.position
        .copy(f.position)
        .addScaledVector(f.side, race.lane)
        .addScaledVector(f.tangent, 1.36)
      camera.position.y += 1.09 + height
      camera.lookAt(aim)
    }
    camera.rotation.z += 0.0023 * race.lateral
    if (running) camera.position.y += Math.sin(race.distance * 1.35) * race.speed * 0.00014
    const shake = motion * (race.impact * 0.14 + force * 0.025) + punch * 0.075
    camera.position.x += Math.sin(race.elapsed * 95) * shake
    camera.position.y += Math.sin(race.elapsed * 123) * shake
    if (replay.active) cinematicView(camera, race, replay)
    field.update(race, dots, camera)
    updateItems(race)
    force = fx(race, camera, stopping)
    sky.update(camera, race.elapsed, race.distance % length)
    sky.reflect(
      renderer,
      camera,
      quality === 'high' || (quality === 'auto' && (!software || !running) && resolution > 0.68),
      race,
      stopping,
    )
    lens(scene, camera, hero.group, f, race, force, replay.active ? 0 : motion)
    if (replay.active) {
      cinema.show()
      return
    }
    hud(race)
    const { kmh, gear, rpm } = drivetrain(race.speed, selected)
    $('#gear').textContent = gear
    $('#speed').textContent = String(kmh).padStart(3, '0')
    bars.forEach((b, i) => {
      b.classList.toggle('lit', i < Math.floor(rpm / 350))
      b.classList.toggle('hot', i >= 19 && i < Math.floor(rpm / 350))
    })
    $('#time').textContent = format(race.elapsed)
    $('#best').textContent = race.best ? format(race.best) : '--:--.---'
    $('#place').textContent = race.place
    $('#lap').textContent = race.lap
  }
  let previous = performance.now()
  function animate(now) {
    const dt = Math.max(0, Math.min(0.15, (now - previous) / 1000))
    previous = now
    controller()
    if (loading || garage.active) {
      if (audio.ctx) audio.update(race, false, false, true)
      requestAnimationFrame(animate)
      return
    }
    if (replay.active) {
      if (dirty || !replay.paused) {
        const state = replay.advance(dt)
        draw(state)
        dirty = false
        if (audio.ctx) audio.update(state, state.gas, state.brake, replay.paused)
      } else if (audio.ctx) audio.update(race, false, false, true)
      requestAnimationFrame(animate)
      return
    }
    if (!dialog.open && !running && gas()) {
      running = true
      if (cupEnabled && !cup) {
        cup = new Cup(routes, routes.indexOf(route))
        gridMode(true, cup)
      }
      onAir()
      document.body.classList.remove('grid')
      if (software) resize()
      replay.capture(race, gas(), brake(), steering())
      $('#help').hidden = true
    }
    if (!dialog.open && running) {
      adjustQuality(dt)
      accumulator += dt
      while (accumulator >= step && !race.done) {
        race.tick(
          gas(),
          brake(),
          steering(),
          curvature(race.distance),
          length,
          down('ShiftLeft', 'ShiftRight') || pad.held('ok'),
          down('Space') || pad.held('back'),
        )
        if (race.lap > splits.length + 1 || race.done) splits.push(race.lastLap)
        replay.capture(race, gas(), brake(), steering())
        accumulator -= step
      }
      if (race.done) {
        dirty = true
        finish()
      }
    }
    if (dirty || (running && !dialog.open)) {
      draw()
      dirty = false
    }
    if (audio.ctx) audio.update(race, gas(), brake(), dialog.open)
    requestAnimationFrame(animate)
  }
  animate(previous)
}
start().catch((e) => {
  $('#loadingText').textContent = 'Start fehlgeschlagen · ' + e.message
  console.error(e)
})
