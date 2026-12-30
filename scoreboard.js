import { roster } from './roster.js'
import { portraits } from './garage.js'
import { recordKey, records, format, points } from './competition.js'
import { preference, remember } from './audio.js'
import { route, routes, length } from './track.js'

const $ = (selector) => document.querySelector(selector)
const times = new Map()
const saveKey = (race, driver) => recordKey(route.id, driver, race.difficulty)
const read = (key) => times.get(key) ?? preference(key, null)
const delta = (t) => t.toFixed(3).replace('.', ',') + ' s'
const podium = $('#podest')
const table = $('#rankings tbody')
const create = (type, parent, text) => {
  const cell = document.createElement(type)
  if (text) cell.textContent = text
  parent.append(cell)
  return cell
}

export function gridMode(enabled, cup) {
  document.body.classList.toggle('series', !!cup)
  $('#difficulty').disabled = !!cup
  $('#levelLabel').textContent = cup ? 'Cup-Stufe' : 'Nächstes Rennen'
  $('#cup').setAttribute('aria-pressed', String(enabled))
  $('#cup span').textContent = enabled ? 'Cup aktiv · 1 / 4' : '4-Strecken-Cup'
  const next = $('#nextGrid')
  next.hidden = !cup
  if (cup) {
    next.replaceChildren()
    const progress = cup.rounds.length + 1
    create('span', next, 'Cup ' + progress + ' / 4')
    create('b', next, route.name)
  }
}

function showRecords(race, driver, laps) {
  const key = saveKey(race, driver)
  const result = records(read(key), race)
  times.set(key, result.result)
  remember(key, result.result)
  $('#times b').textContent = format(race.elapsed)
  $('#times div:last-child b').textContent = format(race.best)
  const badge = $('#personal')
  badge.classList.toggle('improved', result.faster || result.betterLap)
  badge.textContent = result.first
    ? 'Erste Bestzeit · ' + roster[driver].name
    : result.faster
      ? 'Neue Bestzeit · ' + delta(result.gain / 1000) + ' schneller'
      : result.betterLap
        ? 'Neuer Rundenrekord · ' + roster[driver].name
        : 'Deine Bestzeit · ' + format(result.result.time / 1000)
  const splits = $('#splits')
  splits.replaceChildren()
  laps.forEach((time, i) => {
    const segment = create('div', splits)
    create('span', segment, 'R' + (i + 1))
    create('b', segment, format(time))
    if (time === race.best) segment.classList.add('fastest')
  })
}

function standings(rows, cup, driver, line) {
  const field = cup ? cup.standings() : rows
  const place = field.findIndex((entry) => entry.id === driver) + 1
  $('#classification').hidden = false
  $('#rankings').open = false
  podium.replaceChildren()
  table.replaceChildren()
  const winner = field[0]
  const lead = (entry, i) => {
    if (!i) return format(entry.time)
    if (entry.time) return '+' + delta(entry.time - winner.time)
    return Math.max(1, Math.round(line - entry.distance)) + ' m bis Ziel'
  }
  $('#roundColumn').textContent = cup ? 'Letzter Lauf' : 'Ziel'
  $('#totalColumn').hidden = !cup
  $('#rankings summary').textContent = cup
    ? 'Cup · Platz ' + place + ' / 12 · ' + field[place - 1].score + ' Punkte'
    : 'Alle 12 Platzierungen'
  field.forEach((entry, i) => {
    const car = roster[entry.id]
    const me = entry.id === driver
    const score = cup ? entry.score + ' Pkt.' : lead(entry, i)
    if (i < 3) {
      const card = create('div', podium)
      const image = create('img', card)
      image.alt = ''
      image.src = portraits[car.id]
      create('b', card, String(i + 1))
      create('span', card, car.name)
      create('small', card, score)
      card.classList.toggle('own', me)
    }
    const row = create('tr', table)
    row.classList.toggle('own', me)
    create('td', row, String(i + 1))
    create('td', row, car.name + (me ? ' · Du' : ''))
    if (cup) create('td', row, 'P' + (entry.last + 1) + ' · +' + points[entry.last])
    create('td', row, score)
  })
  return place
}

export function showStandings(race, driver, cup, rows, laps) {
  const done = !!rows
  const continuing = done && cup && !cup.complete
  const active = cup && !cup.complete
  const title = $('#heading')
  const dialog = $('dialog')
  dialog.classList.toggle('finished', done)
  $('#venue').textContent =
    route.name +
    ' · ' +
    (cup ? 'Cup ' + (cup.rounds.length + (done ? 0 : 1)) + ' / 4' : 'Einzelrennen') +
    ' · ' +
    $('#difficulty').options[race.difficulty].text
  $('#summary').hidden = !done
  $('#mixer').hidden = done
  $('dialog footer').hidden = done
  $('#classification').hidden = true
  $('#previousTime').hidden = true
  $('#resume').hidden = done
  $('#reset').hidden = !!continuing
  $('#reset').textContent = active ? 'Lauf neu starten' : 'Neustart · Streckenwahl'
  $('#leaveCup').hidden = !active
  $('#continueCup').hidden = !continuing
  if (continuing) {
    const target = routes.find((t) => t.id === cup.next)
    $('#continueCup').textContent = 'Weiter · ' + target.name + ' →'
  }
  if (!done) {
    title.textContent = 'Pause'
    const last = read(saveKey(race, driver))
    if (
      Number.isSafeInteger(last?.time) &&
      last.time > 0 &&
      Number.isSafeInteger(last?.lap) &&
      last.lap > 0
    ) {
      $('#previousTime').textContent =
        roster[driver].name +
        ' · Bestzeit ' +
        format(last.time / 1000) +
        ' · Runde ' +
        format(last.lap / 1000)
      $('#previousTime').hidden = false
    }
    if (cup?.rounds.length) standings(null, cup, driver)
    return
  }
  const line = race.gate + race.laps * length
  const place = standings(rows, cup, driver, line)
  title.textContent = cup?.complete
    ? place === 1
      ? 'Cup-Sieg!'
      : 'Cup-Platz ' + place + ' / 12'
    : race.place === 1
      ? 'Sieg!'
      : 'Platz ' + race.place + ' / 12'
  showRecords(race, driver, laps)
  const gap =
    race.place > 1
      ? '+' + delta(race.elapsed - rows[0].time) + ' auf P1'
      : rows[1].time
        ? delta(rows[1].time - race.elapsed) + ' Vorsprung'
        : Math.max(0, Math.round(line - rows[1].distance)) + ' m Vorsprung'
  $('#stats').textContent =
    (cup ? 'Lauf P' + race.place + ' · ' : '') +
    gap +
    ' · ' +
    race.used +
    ' Extras · ' +
    race.blocks +
    ' Blocks · ' +
    Math.round(race.driftTotal) +
    ' m Drift'
}
