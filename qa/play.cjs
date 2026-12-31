// Exercise the actual offline build, including compressed GLB assets and audio.
// The test has no network connection and no knowledge of the simulation internals.
const fs = require('node:fs'),
  { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1180, height: 706 }, offline: true })
    p.setDefaultTimeout(150000)
    const errors = [],
      requests = []
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 320))
    })
    p.on('pageerror', (e) => {
      errors.push(String(e).slice(0, 380))
    })
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) requests.push(req.url().slice(0, 300))
    })
    await p.setContent(fs.readFileSync('Alpenrush.html', 'utf8'), { timeout: 150000 })
    const shot = async (n) => {
      if (process.env.QA_DIR)
        await p.screenshot({ path: process.env.QA_DIR + '/' + n + '.jpg', quality: 94 })
    }
    await p.waitForSelector('#lineup button[aria-pressed=true]')
    assert.equal(await p.textContent('#modelName h2'), 'Challenger')
    assert.equal(await p.locator('#lineup button').count(), 12)
    assert.equal(await p.locator('video,#cinema,#podium,#movie').count(), 0)
    await p.waitForFunction(() => !document.body.classList.contains('loading'))
    await shot('garage')
    await p.keyboard.press('Enter')
    await p.waitForFunction(() => document.querySelector('#map circle').hasAttribute('cx'))
    assert.equal(await p.isVisible('#touchHint'), false)
    assert.equal(await p.isVisible('#touch'), false)
    assert.equal(await p.isVisible('#help'), true)
    console.log('Garage, 12 cars, default Challenger, grid')
    async function venue(number, name) {
      await p.keyboard.press(String(number))
      await p.waitForFunction(
        (name) =>
          document.getElementById('venue').textContent.includes(name) &&
          !document.body.classList.contains('loading'),
        name,
      )
      assert.match(await p.getAttribute('#openGarage', 'aria-label'), /Challenger/)
      await shot('start-' + number)
      console.log('Grid', name)
    }
    await venue(2, 'Neonhafen')
    await p.keyboard.press('p')
    await p.waitForSelector('dialog[open]')
    assert.equal(await p.isVisible('#touchSettings'), false)
    await p.selectOption('#difficulty', '2')
    assert.equal(await p.inputValue('#difficulty'), '2')
    await p.selectOption('#station', '4')
    assert.equal(await p.textContent('#listen'), 'Stopp')
    await p.keyboard.press('n')
    assert.equal(await p.inputValue('#station'), '5')
    await p.locator('#prev').click()
    assert.equal(await p.inputValue('#station'), '4')
    await p.locator('#autoplay').check()
    assert.equal(await p.inputValue('#station'), '1')
    await p.locator('#listen').click()
    await p.locator('#resume').click()
    await p.keyboard.down('w')
    await p.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 32)
    await p.keyboard.up('w')
    await p.keyboard.press('p')
    await p.waitForSelector('dialog[open]')
    console.log('Radio, speed', await p.innerText('#speed'))
    await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForSelector('#touchGuide')
    await shot('pause-mobile')
    await p.keyboard.press('r')
    await venue(3, 'Kupfercanyon')
    await p.setViewportSize({ width: 1180, height: 706 })
    await venue(4, 'Eisfjord')
    assert.equal(await p.inputValue('#station'), '3')
    await venue(1, 'Alpenpass')
    await p.keyboard.press('g')
    await p.waitForSelector('#garage')
    await p.keyboard.press('ArrowLeft')
    assert.equal(await p.textContent('#modelName h2'), 'Eclipse V')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#openGarage')
    assert.match(await p.getAttribute('#openGarage', 'aria-label'), /Eclipse V/)
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
    console.log('Replayable build. All four tracks loaded offline without errors.')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
