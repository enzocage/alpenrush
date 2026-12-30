// The W3C standard layout gives the same indices on Xbox-style and
// PlayStation-style pads. Ignore devices without a declared mapping.
export const buttons = {
  ok: 0,
  back: 1,
  item: 2,
  camera: 3,
  previous: 4,
  next: 5,
  brake: 6,
  gas: 7,
  view: 8,
  menu: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
}
export function axis(value) {
  if (!Number.isFinite(value)) return 0
  const x = Math.min(1, Math.max(0, (Math.abs(value) - 0.14) / 0.86))
  return Math.sign(value) * x * (0.68 + 0.32 * x * x) || 0
}
function trigger(b) {
  if (!Number.isFinite(b?.value) || b.value <= 0.06) return 0
  return Math.min(1, (b.value - 0.06) / 0.94)
}
function sample(pad) {
  const active = new Set()
  for (const name in buttons) if (pad.buttons[buttons[name]]?.pressed) active.add(name)
  const x = axis(pad.axes[0]),
    y = axis(pad.axes[1])
  const steer = Number(active.has('right')) - Number(active.has('left')) || x
  if (Math.abs(x) > 0.42) active.add(x < 0 ? 'left' : 'right')
  if (Math.abs(y) > 0.42) active.add(y < 0 ? 'up' : 'down')
  return {
    index: pad.index,
    gas: trigger(pad.buttons[buttons.gas]),
    brake: trigger(pad.buttons[buttons.brake]),
    steer,
    active,
  }
}

export class Controller {
  previous = new Set()
  pressed = new Set()
  gas = 0
  brake = 0
  steer = 0
  ready = true
  // A held trigger must not start a new round when a menu closes.
  release() {
    this.ready = false
    this.gas = this.brake = this.steer = 0
  }
  // Returns true only on losing the selected pad, not when another
  // controller is connected or on a machine without the Gamepad API.
  read(available) {
    const was = this.index
    const list = Array.from(available).filter((p) => p?.connected && p.mapping === 'standard')
    const pad = list.find((p) => p.index === was) ?? list[0]
    this.pressed.clear()
    this.index = pad?.index
    if (!pad) {
      if (was !== undefined) this.release()
      this.previous.clear()
      return was !== undefined
    }
    const next = sample(pad)
    const lost = was !== undefined && was !== next.index
    if (lost) this.release()
    else for (const name of next.active) if (!this.previous.has(name)) this.pressed.add(name)
    this.previous = next.active
    if (!next.gas && !next.brake) this.ready = true
    if (this.ready) {
      this.gas = next.gas
      this.brake = next.brake
      this.steer = next.steer
    }
    return lost
  }
  held(name) {
    return this.ready && this.previous.has(name)
  }
  tap(name) {
    return this.pressed.has(name)
  }
}

export function navigate(dialog, pad) {
  const targets = Array.from(dialog.querySelectorAll('summary,button,input,select')).filter(
    (x) => !x.disabled && x.getClientRects().length,
  )
  const move = Number(pad.tap('down')) - Number(pad.tap('up'))
  const index = targets.indexOf(document.activeElement)
  if (move) {
    const dest = index < 0 ? 0 : (index + move + targets.length) % targets.length
    targets[dest]?.focus()
    return
  }
  const element = targets[index] ?? targets[0]
  if (!element) return
  const direction = Number(pad.tap('right')) - Number(pad.tap('left'))
  if (direction && element.tagName === 'SELECT') {
    const n = element.options.length
    element.selectedIndex = (element.selectedIndex + direction + n) % n
    element.dispatchEvent(new Event('change'))
  } else if (direction && element.type === 'range') {
    element.valueAsNumber += 5 * direction
    element.dispatchEvent(new Event('input'))
  } else if (pad.tap('ok')) element.click()
}
