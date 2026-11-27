import { isPatch, type Patch } from './patch'

/** URL-safe base64 without padding. */
const toB64 = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export const SHARE_PREFIX = '#p='

/** Patch -> compact `#p=...` fragment (deflate + base64url). */
export async function encodeShare(patch: Patch): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(patch))
  return SHARE_PREFIX + toB64(await pipe(json, new CompressionStream('deflate-raw')))
}

export async function decodeShare(hash: string): Promise<Patch | null> {
  if (!hash.startsWith(SHARE_PREFIX)) return null
  try {
    const bytes = await pipe(fromB64(hash.slice(SHARE_PREFIX.length)), new DecompressionStream('deflate-raw'))
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return isPatch(data) ? data : null
  } catch {
    return null
  }
}
