// Feed the real animation loop a clock and digital inputs in memory. Skip
// intermediate WebGL draws, never simulation ticks, timing or replay frames.
// qa/play.cjs additionally exercises the released file without instrumentation.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')

const driver = `
  audio.enabled=false
  window.driver={
    get status(){return [route.id,race.place,race.elapsed,race.done,selected,cup?.rounds.length??0,replay.duration]},
    frame(){ dirty=true; animate(previous+80) },
    drive(until=240){
      keys.add('KeyW')
      for(let i=0;i<4800 && !race.done && race.elapsed<until;i++){
        const turn=curvature(race.distance)
        const desire=(turn*race.speed**2*.15 + (-.2-race.lane)*2.1)-race.lateral
        keys.delete('KeyA')
        keys.delete('KeyD')
        if(Math.abs(desire)>.47)keys.add(desire<0?'KeyA':'KeyD')
        if(Math.abs(turn)<.012&&race.charge>13)keys.add('ShiftLeft')
        else keys.delete('ShiftLeft')
        if(race.item)useItem()
        animate(previous+50)
      }
      keys.clear()
      return this.status
    }
  }`

const js = fs
  .readFileSync('main.js', 'utf8')
  .replaceAll('requestAnimationFrame(animate)', '')
  .replace('if (dirty || (running && !dialog.open))', 'if (dirty)')
  .replace('animate(previous)', () => driver)
const script = buildSync({
  stdin: { contents: js, resolveDir: process.cwd() },
  bundle: true,
  write: false,
  minify: true,
  loader: {
    '.glb': 'binary',
    '.webp': 'dataurl',
    '.jpg': 'dataurl',
    '.mp3': 'empty',
    '.wasm': 'binary',
  },
}).outputFiles[0].text
const html = fs
  .readFileSync('Alpenrush.html', 'utf8')
  .replace(/<script>[\s\S]*<\/script>/, () => '<script>' + script + '</script>')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1032, height: 680 }, offline: true })
    p.setDefaultTimeout(180000)
    const errors = []
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(String(e).slice(0, 240))
    })
    const shot = async (n) => {
      if (process.env.QA_DIR)
        await p.screenshot({ path: process.env.QA_DIR + '/' + n + '.jpg', quality: 94 })
    }
    await p.setContent(html, { timeout: 180000 })
    const ready = async () =>
      p.waitForFunction(() => window.driver && !document.body.classList.contains('loading'))
    await ready()
    await p.keyboard.press('Enter')
    const render = () => p.evaluate(() => window.driver.frame())
    const state = () => p.evaluate(() => window.driver.status)
    const drive = (to) => p.evaluate((t) => window.driver.drive(t), to)
    await render()
    assert.equal((await state())[4], 2)
    await p.keyboard.press('k')
    assert.equal(await p.getAttribute('#cup', 'aria-pressed'), 'true')
    await p.locator('#cup').click()
    assert.equal(await p.getAttribute('#cup', 'aria-pressed'), 'false')
    await p.locator('#cup').click()
    await shot('cup-grid')
    const progression = ['alps', 'city', 'desert', 'polar']
    for (const [index, track] of progression.entries()) {
      await ready()
      assert.equal((await state())[0], track)
      if (index) {
        assert.equal(await p.isVisible('#picker'), false)
        assert.equal(await p.isVisible('#openGarage'), false)
        assert.equal(await p.isVisible('#nextGrid'), true)
        await p.keyboard.press('g')
        await p.keyboard.press('1')
        assert.equal((await state())[0], track)
        assert.equal(await p.isVisible('#garage'), false)
        if (index === 1) {
          await render()
          await shot('cup-next')
          await drive(1.2)
          await p.keyboard.press('p')
          assert.equal(await p.isEnabled('#difficulty'), false)
          await p.click('#reset')
          assert.equal((await state())[2], 0)
          assert.equal((await state())[5], 1)
        }
      }
      const status = await drive()
      assert.equal(status[3], 1)
      assert.equal(status[5], index + 1)
      assert.ok(status[6] >= 15.94 && status[6] <= 16.01)
      assert.equal(await p.locator('#splits div').count(), 3)
      assert.equal(await p.locator('#podest img').count(), 3)
      assert.equal(await p.locator('#rankings tbody tr').count(), 12)
      assert.equal(await p.locator('#rankings tbody tr.own').count(), 1)
      assert.equal(await p.isVisible('#mixer'), false)
      assert.ok(await p.isVisible('#watch'))
      await p.waitForFunction(() =>
        [...document.querySelectorAll('#podest img')].every((i) => i.naturalWidth > 0),
      )
      const points = await p.locator('#rankings tbody td:last-child').allTextContents()
      assert.equal(
        points.reduce((sum, text) => sum + parseInt(text), 0),
        116 * (index + 1),
      )
      console.log('Round', index + 1, status, await p.textContent('#rankings summary'))
      await shot('finish-' + track)
      if (!index) {
        await p.click('#watch')
        await p.keyboard.press('c')
        await p.keyboard.press('t')
        await p.keyboard.press('Space')
        await render()
        assert.equal(await p.textContent('#rate'), '0,5×')
        assert.equal(await p.textContent('#playback'), '▶')
        assert.notEqual(await p.textContent('#angle'), 'Regie')
        await shot('replay')
        await p.keyboard.press('v')
        assert.equal(await p.isVisible('#replay'), false)
        assert.equal(await p.isVisible('dialog'), true)
        assert.deepEqual(await state(), status)
      }
      if (index === 2) {
        await p.setViewportSize({ width: 390, height: 844 })
        await shot('finish-mobile')
        await p.click('#rankings summary')
        await shot('cup-list')
        assert.ok(
          await p.evaluate(
            () =>
              document.querySelector('dialog').scrollWidth <=
              document.querySelector('dialog').clientWidth,
          ),
        )
        await p.click('#rankings summary')
        await p.setViewportSize({ width: 1032, height: 680 })
      }
      if (index === 3) {
        assert.match(await p.textContent('#heading'), /Cup-/)
        assert.equal(await p.isVisible('#continueCup'), false)
        await p.click('#reset')
      } else {
        assert.ok(await p.isVisible('#continueCup'))
        await p.click('#continueCup')
      }
    }
    assert.equal((await state())[5], 0)
    assert.ok(await p.isVisible('#picker'))
    assert.equal(await p.getAttribute('#cup', 'aria-pressed'), 'false')
    await p.keyboard.press('p')
    assert.ok(await p.isVisible('#previousTime'))
    assert.ok(await p.isEnabled('#difficulty'))
    await p.selectOption('#difficulty', '2')
    await p.click('#resume')
    const status = await drive()
    assert.equal(status[3], 1)
    assert.equal(status[5], 0)
    assert.equal(await p.isVisible('#continueCup'), false)
    assert.equal(await p.isVisible('#totalColumn'), false)
    assert.match(await p.textContent('#personal'), /Erste Bestzeit/)
    await shot('finish-solo')
    await p.keyboard.press('r')
    await drive()
    assert.doesNotMatch(await p.textContent('#personal'), /Erste Bestzeit/)
    await p.keyboard.press('r')
    await p.keyboard.press('k')
    await drive(1)
    await p.keyboard.press('p')
    await p.click('#leaveCup')
    assert.ok(await p.isVisible('#cup'))
    assert.equal((await state())[5], 0)
    assert.deepEqual(errors, [])
    console.log('Cup, restart, scoreboard, solo records, pause and interactive replay passed.')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(String(e).slice(0, 520), e.stack?.split('\n').at(-1))
  process.exit(1)
})
