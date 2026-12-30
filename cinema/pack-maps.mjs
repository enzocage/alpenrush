import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const [input, output] = process.argv.slice(2)
const size = 1024,
  count = size * size
for (const name of ['wind', 'frost']) {
  const src = join(input, name)
  const n = await readFile(src + '.normal16')
  const cov = await readFile(src + '.coverage8')
  const rough = name === 'frost' ? await readFile(src + '.rough8') : null
  assert.equal(n.length, count * 8)
  assert.equal(cov.length, count * 4)
  if (rough) assert.equal(rough.length, count * 4)
  let min = 255,
    max = 0,
    activity = 0
  const rgba = Buffer.alloc(count * 4)
  for (let i = 0; i < count; i++) {
    const x = n.readUInt16LE(i * 8) / 32767.5 - 1
    const y = n.readUInt16LE(i * 8 + 2) / 32767.5 - 1
    const z = n.readUInt16LE(i * 8 + 4) / 32767.5 - 1
    assert.ok(Math.abs(x * x + y * y + z * z - 1) < 0.00014 && z >= 0)
    min = Math.min(min, cov[i * 4])
    max = Math.max(max, cov[i * 4])
    activity += Math.abs(x) + Math.abs(y)
    rgba[4 * i] = Math.round(127.5 + x * 127.5)
    rgba[4 * i + 1] = Math.round(127.5 + y * 127.5)
    rgba[4 * i + 2] = cov[4 * i]
    rgba[4 * i + 3] = rough ? Math.max(1, rough[i * 4]) : 255
  }
  assert.ok(max - min >= 96 && activity / count > 0.003)
  const out = join(output, name + '.webp')
  const result = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s:v',
      size + 'x' + size,
      '-i',
      'pipe:0',
      '-frames:v',
      '1',
      '-c:v',
      'libwebp',
      '-lossless',
      '1',
      '-compression_level',
      '5',
      out,
    ],
    { input: rgba },
  )
  if (result.error) throw result.error
  assert.equal(result.status, 0, result.stderr.toString())
  const decoded = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-i', out, '-pix_fmt', 'rgba', '-f', 'rawvideo', 'pipe:1'],
    { maxBuffer: count * 4 + 65536 },
  )
  assert.equal(decoded.status, 0, decoded.stderr.toString())
  assert.ok(rgba.equals(decoded.stdout), name + ' WEBP channels changed')
  console.log({ name, min, max, activity: activity / count, bytes: (await stat(out)).size })
}
