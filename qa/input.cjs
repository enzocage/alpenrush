// Feed a standard-mapped pad through the browser API, then simulate two
// concurrent fingers. The bundle under test is the standalone release.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ offline: true, viewport: { width: 360, height: 800 }, hasTouch: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 240)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 240))
    })
    p.setDefaultTimeout(180000)
    const shot = async (n) => {
      if (process.env.QA_DIR)
        await p.screenshot({ path: process.env.QA_DIR + '/' + n + '.jpg', quality: 94 })
    }
    await p.setContent(fs.readFileSync('Alpenrush.html', 'utf8'), { timeout: 180000 })
    await p.waitForFunction(
      () =>
        document.querySelector('#lineup button[aria-pressed=true]') &&
        !document.body.classList.contains('loading'),
    )
    await shot('garage-touch')
    await p.evaluate(() => {
      window.mock = {
        index: 0,
        connected: true,
        mapping: 'standard',
        axes: [0, 0],
        buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
      }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.mock] })
    })
    async function press(button) {
      await p.evaluate(async (button) => {
        const step = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const control = window.mock.buttons[button]
        control.pressed = true
        control.value = 1
        await step()
        await step()
        control.pressed = false
        control.value = 0
        await step()
      }, button)
    }
    await press(15)
    assert.equal(await p.textContent('#modelName h2'), 'Apex GT')
    await press(14)
    assert.equal(await p.textContent('#modelName h2'), 'Challenger')
    await press(0)
    await p.waitForSelector('#picker')
    await press(2)
    assert.equal(await p.getAttribute('#cup', 'aria-pressed'), 'true')
    await press(2)
    assert.equal(await p.getAttribute('#cup', 'aria-pressed'), 'false')
    await shot('grid-touch')
    await press(9)
    assert.equal(await p.isVisible('dialog'), true)
    await p.selectOption('#quality', 'low')
    await press(1)
    await p.evaluate(() => {
      window.mock.buttons[7] = { pressed: true, value: 0.66 }
      window.mock.axes[0] = -0.35
    })
    await p.waitForFunction(() => Number(document.getElementById('speed').textContent) > 9)
    await p.evaluate(() => {
      window.mock.connected = false
    })
    await p.waitForSelector('dialog[open]')
    console.log('Gamepad, cup, partial throttle, disconnect pause')
    await p.locator('#reset').tap()
    await p.setViewportSize({ width: 800, height: 360 })
    await p.waitForSelector('#touch')
    await shot('landscape')
    const session = await p.context().newCDPSession(p)
    const point = async (key) => {
      const { x, y, width, height } = await p
        .locator('#touch button[data-key="' + key + '"]')
        .boundingBox()
      return { x: x + width / 2, y: y + height / 2, id: key === 'KeyW' ? 1 : 2 }
    }
    const go = await point('KeyW'),
      turn = await point('KeyD')
    const lane = await p.getAttribute('#ownDot', 'cx')
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [go, turn] })
    await p.waitForFunction(() => Number(document.getElementById('speed').textContent) > 12)
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await p.locator('#pause').tap()
    await p.waitForSelector('dialog[open]')
    assert.notEqual(await p.getAttribute('#ownDot', 'cx'), lane)
    await p.locator('#reset').tap()
    await p.locator('#openGarage').tap()
    await p.locator('#lineup button').last().tap()
    assert.equal(await p.textContent('#modelName h2'), 'Eclipse V')
    await p.locator('#takeCar').tap()
    await p.waitForFunction(() => document.querySelector('#gear').textContent === 'D')
    assert.deepEqual(errors, [])
    console.log(
      'Two simultaneous touches, pause, restart and touch selection of the electric car passed.',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(String(e).slice(0, 560), e.stack?.split('\n').at(-1))
  process.exit(1)
})
