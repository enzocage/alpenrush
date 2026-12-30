const { chromium } = require('playwright')
const { build } = require('esbuild')
const fs = require('node:fs')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage()
    const errors = []
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.warn(m.text().slice(-800))
      }
    })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.warn(e.message.slice(-510))
    })
    const code = await build({
      entryPoints: ['qa/turntable.js'],
      bundle: true,
      write: false,
      loader: { '.jpg': 'empty' },
    })
    await p.addScriptTag({ content: code.outputFiles[0].text })
    const path = process.env.OUTPUT || 'assets/cars'
    fs.mkdirSync(path, { recursive: true })
    for (const id of process.argv.length > 2
      ? process.argv.slice(2).map(Number)
      : Array.from({ length: 12 }, (_, i) => i)) {
      for (const angle of (process.env.ANGLES || '-56').split(',').map(Number)) {
        const [data, calls, triangles] = await p.evaluate(
          (par) => window.shot(...par),
          [id, angle, !process.env.LEAN, Number(process.env.W || 480)],
        )
        if (!data || errors.length) throw Error('Could not render ' + id)
        fs.writeFileSync(
          path + '/' + id + (angle === -56 ? '' : '-' + angle) + '.webp',
          Buffer.from(data, 'base64'),
        )
        console.log(id, angle, calls, triangles)
      }
    }
  } finally {
    await b.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
