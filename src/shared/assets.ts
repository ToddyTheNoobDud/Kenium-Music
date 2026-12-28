import { readFile } from 'node:fs/promises'

export async function readAsset(
  name: 'kenium' | 'playlist' | 'playlist-add' | 'playlist-reclining'
) {
  if (process.versions.bun) {
    const assets = await import('./embeddedAssets.ts')

    return readFile(assets[name])
  }

  return readFile(new URL(`../../assets/${name}.png`, import.meta.url))
}
