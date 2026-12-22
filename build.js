import { copyFile, mkdir } from 'node:fs/promises'
import { assets } from './assets.js'

const output = new URL('./dist/', import.meta.url)
await mkdir(output, { recursive: true })
for (const [name, source] of assets) {
  await copyFile(new URL(source, import.meta.url), new URL(name, output))
}
