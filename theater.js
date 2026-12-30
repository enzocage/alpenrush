import { Replay, cameras } from './replay.js'
import { route } from './track.js'

const $ = (q) => document.getElementById(q)
const replay = new Replay()
export { replay }

// The recorder consumes the game canvas and the game's own mix only.
// It never requests microphone, screen capture, or filesystem permissions.
function filmWriter(surface, audio) {
  const button = $('record'),
    link = $('download'),
    status = $('videoStatus')
  const type =
    window.MediaRecorder &&
    surface.captureStream &&
    [
      'video/mp4;codecs=avc1.42001E,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ].find((kind) => MediaRecorder.isTypeSupported(kind))
  if (!type) return { stop() {}, clear() {} }
  let encoding,
    stream,
    url,
    token = 0
  button.hidden = false
  function stop() {
    if (encoding?.state === 'recording') encoding.stop()
    button.textContent = 'Rennen aufnehmen'
    button.removeAttribute('aria-pressed')
    $('scrub').disabled = false
  }
  function clear() {
    token++
    stop()
    if (url) URL.revokeObjectURL(url)
    url = undefined
    link.hidden = true
    link.removeAttribute('href')
    status.value = ''
  }
  button.onclick = () => {
    if (encoding?.state === 'recording') {
      stop()
      return
    }
    clear()
    const own = token,
      chunks = []
    audio.start()
    try {
      stream = surface.captureStream(30)
      const sound = audio.captureTrack()
      if (sound) stream.addTrack(sound)
      const captured = stream
      const record = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8500000 })
      encoding = record
      record.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      record.onstop = () => {
        captured.getTracks().forEach((t) => t.stop())
        if (own !== token) return
        if (!chunks.length) {
          status.value = 'Keine Videodaten empfangen'
          return
        }
        url = URL.createObjectURL(new Blob(chunks, { type: record.mimeType }))
        link.href = url
        link.download = 'Alpenrush-' + route.name + (type.includes('mp4') ? '.mp4' : '.webm')
        link.hidden = false
        status.value = 'Aufnahme bereit'
      }
      record.onerror = () => {
        stop()
        status.value = 'Videoformat nicht verfügbar'
      }
      replay.seek(0)
      replay.paused = false
      record.start()
      button.textContent = 'Stopp'
      button.setAttribute('aria-pressed', 'true')
      $('scrub').disabled = true
      status.value = '● Aufnahme'
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      status.value = 'Aufnahme in diesem Browser nicht verfügbar'
      stop()
    }
  }
  return { stop, clear }
}

export function theater(surface, audio, invalidate) {
  const dialog = document.querySelector('dialog')
  const writer = filmWriter(surface, audio)
  let returnToDialog = false
  function open() {
    if (replay.active || !replay.play()) return
    returnToDialog = dialog.open
    dialog.close()
    $('location').textContent = route.name + ' · Wiederholung'
    $('replay').hidden = false
    document.body.classList.add('watching')
    writer.clear()
    invalidate()
  }
  function close(resume = true) {
    if (!replay.active) return
    writer.clear()
    replay.active = false
    $('replay').hidden = true
    document.body.classList.remove('watching')
    if (resume && returnToDialog) dialog.showModal()
    invalidate()
  }
  function pause() {
    if (!replay.paused) writer.stop()
    if (replay.cursor === replay.duration) replay.seek(0)
    replay.paused = !replay.paused
    invalidate()
  }
  function cycle() {
    replay.view = (replay.view + 1) % cameras.length
    invalidate()
  }
  function speed() {
    replay.rate = replay.rate === 1 ? 0.5 : replay.rate === 0.5 ? 0.25 : 1
    invalidate()
  }
  function show() {
    $('playback').textContent = replay.paused ? '▶' : 'Ⅱ'
    $('playback').setAttribute('aria-label', replay.paused ? 'Wiedergeben' : 'Pausieren')
    $('rate').textContent = String(replay.rate).replace('.', ',') + '×'
    $('angle').textContent = cameras[replay.view]
    $('playhead').value = replay.cursor.toFixed(1).replace('.', ',') + ' s'
    $('scrub').value = String(replay.cursor / replay.duration)
    if (replay.cursor === replay.duration) writer.stop()
  }
  function key(e) {
    if (!replay.active) return false
    if (e.code === 'Escape' || e.code === 'KeyV') close()
    else if (e.code === 'KeyC') cycle()
    else if (e.code === 'KeyT') speed()
    else if (e.code === 'Space' || e.code === 'KeyP') {
      e.preventDefault()
      pause()
    } else if (e.code === 'KeyM' || e.code === 'KeyN') return false
    return true
  }
  $('watch').onclick = open
  $('back').onclick = () => close()
  $('angle').onclick = cycle
  $('playback').onclick = pause
  $('rate').onclick = speed
  $('scrub').oninput = (e) => {
    replay.seek(Number(e.target.value) * replay.duration)
    replay.paused = true
    invalidate()
  }
  return { open, close, pause, show, key }
}
