// Near the bezel, shorten only the outward stroke. Reserve 8 CSS pixels
// for the edge and keep a minimum travel so resting fingers stay steady.
function displacement(start, current, size, reach) {
  const room = current < start ? start : size - start
  return (current - start) / Math.min(reach, Math.max(24, room - 8))
}

// Each thumb owns the side where it landed, even after crossing the centre.
export class TouchDrive {
  buttons = new Map()
  left = null
  right = null

  clear() {
    this.buttons.clear()
    this.left = this.right = null
  }

  start(id, x, y, width, height) {
    const side = x < width / 2 ? 'left' : 'right'
    if (this[side]) return false
    const reach = Math.min(72, Math.max(46, Math.min(width, height) * 0.145))
    this[side] = { id, x, y, width, height, reach, steer: 0, up: false, down: false, used: false }
    return true
  }

  // Return true once per intentional inward swipe, never on a stationary hold.
  move(id, x, y) {
    const thumb = this.left?.id === id ? this.left : this.right?.id === id ? this.right : null
    if (!thumb) return false
    const dx = displacement(thumb.x, x, thumb.width, thumb.reach)
    const dy = displacement(thumb.y, y, thumb.height, thumb.reach)
    thumb.up = dy < (thumb.up ? -0.43 : -0.72)
    if (thumb === this.left) {
      // Dead zone for a resting thumb, fine control near centre, full lock at reach.
      const turn = Math.min(1, Math.max(0, (Math.abs(dx) - 0.1) / 0.9))
      thumb.steer = turn === 0 ? 0 : Math.sign(dx) * turn * (0.65 + 0.35 * turn)
      return false
    }
    thumb.down = dy > (thumb.down ? 0.43 : 0.72)
    if (dx > -0.42) thumb.used = false
    if (dx <= -1.1 && !thumb.used) {
      thumb.used = true
      return Math.abs(dy) < 0.5 && !thumb.up && !thumb.down
    }
    return false
  }

  end(id) {
    this.buttons.delete(id)
    if (this.left?.id === id) this.left = null
    if (this.right?.id === id) this.right = null
  }

  get steer() {
    return this.left?.steer ?? 0
  }

  held(key) {
    for (const code of this.buttons.values()) if (code === key) return true
    if (key === 'KeyW') return !!this.right && !this.right.down
    if (key === 'KeyS') return !!this.right?.down
    if (key === 'ShiftLeft') return !!this.right?.up
    if (key === 'Space') return !!this.left?.up
    return false
  }
}
