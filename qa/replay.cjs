// Exercise a real short race and the live recorder in memory without saving
// user media to the repository. No camera, microphone or network is needed.
const fs = require('node:fs')
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 720, height: 414 }, offline: true })
    p.setDefaultTimeout(180000)
    const errors = []
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 220)))
    await p.setContent(fs.readFileSync('Alpenrush.html', 'utf8'), { timeout: 180000 })
    await p.waitForSelector('#takeCar')
    await p.click('#takeCar')
    await p.waitForFunction(() => document.querySelector('#map circle').hasAttribute('cx'))
    await p.keyboard.down('w')
    await p.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 32)
    await p.keyboard.up('w')
    await p.keyboard.press('p')
    await p.waitForSelector('dialog[open]')
    const time = await p.innerText('#time')
    await p.click('#watch')
    await p.waitForSelector('#replay')
    await p.keyboard.press('t')
    await p.keyboard.press('c')
    await p.evaluate(() => {
      const s = document.querySelector('#scrub')
      s.value = 0.23
      s.dispatchEvent(new Event('input'))
    })
    await p.waitForFunction(() => document.querySelector('#playback').textContent === '▶')
    assert.equal(await p.textContent('#rate'), '0,5×')
    assert.notEqual(await p.textContent('#angle'), 'Regie')
    await p.keyboard.press('c')
    await p.keyboard.press('t')
    await p.keyboard.press('t')
    await p.keyboard.press('c')
    await p.waitForFunction(() => document.querySelector('#rate').textContent === '1×')
    if (await p.isVisible('#record')) {
      await p.click('#record')
      await p.waitForFunction(
        () =>
          !document.querySelector('#download').hidden ||
          document.querySelector('#videoStatus').value.includes('verfügbar'),
      )
      assert.equal(await p.textContent('#videoStatus'), 'Aufnahme bereit')
      const data = await p.evaluate(async () => {
        const link = document.querySelector('#download')
        const blob = await (await fetch(link.href)).blob()
        const frame = document.createElement('video')
        frame.muted = true
        await new Promise((ok, fail) => {
          frame.onloadeddata = ok
          frame.onerror = () => fail(Error(frame.error?.message || 'Cannot play recording'))
          frame.src = link.href
        })
        return [blob.type, blob.size, frame.videoWidth, frame.videoHeight, link.download]
      })
      console.log('Replay', data)
      assert.match(data[0], /^video\/(webm|mp4)/)
      assert.ok(data[1] > 1024 && data[2] > 100 && data[3] > 100)
      assert.match(data[4], /^Alpenrush-Alpenpass\.(webm|mp4)$/)
    } else console.log('Browser has no supported MediaRecorder')
    await p.keyboard.press('v')
    await p.waitForSelector('dialog[open]')
    assert.equal(time, await p.innerText('#time'))
    assert.equal(await p.getAttribute('#download', 'href'), null)
    await p.keyboard.press('r')
    await p.waitForFunction(() => document.querySelector('#speed').textContent === '000')
    assert.deepEqual(errors, [])
    console.log('Replay, seek, camera, speed, return and reset passed.')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(String(e).slice(0, 450), e.stack?.split('\n').at(-1))
  process.exit(1)
})
