// Optional geometry test. The browser only supplies Canvas for texture generation.
const { chromium } = require('playwright')
const { build } = require('esbuild')
const assert = require('node:assert/strict')
;(async () => {
  const result = await build({
    entryPoints: ['qa/clearance.js'],
    bundle: true,
    write: false,
    loader: { '.jpg': 'empty', '.glb': 'binary' },
  })
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ content: result.outputFiles[0].text })
    const subset = process.argv.slice(2).map(Number)
    for (const i of subset.length ? subset : [0, 1, 2, 3]) {
      assert.ok(Number.isInteger(i) && i >= 0 && i < 4)
      const report = await page.evaluate((i) => window.testClearance(i), i)
      if (!report) continue
      console.log(report)
      assert.deepEqual(report.blocked, [], report.course + ' has an obstructed road')
    }
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
