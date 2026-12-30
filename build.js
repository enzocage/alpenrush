import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { zlibSync } from 'three/addons/libs/fflate.module.js'

async function inline(entry) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    write: false,
    plugins: [
      {
        name: 'pack-static-models',
        setup(builder) {
          builder.onLoad({ filter: /\.glb$/ }, async ({ path }) => ({
            contents: zlibSync(await readFile(path), { level: 9 }),
            loader: 'binary',
          }))
        },
      },
    ],
    loader: {
      '.jpg': 'dataurl',
      '.webp': 'dataurl',
      '.glb': 'binary',
      '.mp3': 'dataurl',
      '.woff2': 'dataurl',
      '.wasm': 'binary',
    },
  })
  return result.outputFiles[0].text
}
const html = await readFile('template.html', 'utf8')
const js = await inline('main.js'),
  css = await inline('style.css')
const licenses = await Promise.all(
  ['three', '@fontsource/barlow-condensed', '@fontsource/exo-2'].map((name) =>
    readFile('node_modules/' + name + '/LICENSE', 'utf8'),
  ),
)
await writeFile(
  'Alpenrush.html',
  html
    .replace('<!-- inline styles -->', () => '<style>' + css + '</style>')
    .replace('<!-- inline game -->', () => '<script>' + js + '</script>') +
    '\n<!--\n' +
    licenses.join('\n') +
    '\n-->',
)
