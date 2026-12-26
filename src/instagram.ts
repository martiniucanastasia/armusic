// Pulls the latest posts and reels of our own Instagram account into site/instagram.json.
// Cover images are copied into site/assets/instagram because Instagram's image links expire.
import { execFileSync } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'

const API = 'https://graph.instagram.com'
const LIMIT = 12

interface Media {
  id: string
  caption?: string
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
  media_url?: string
  thumbnail_url?: string
  permalink: string
  timestamp: string
}

// Errors carry only Instagram's own message, never the URL, which contains the token.
async function call<T>(path: string, params: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`)
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } }
  if (!res.ok) throw new Error(`Instagram ${path} failed (${res.status}): ${body.error?.message ?? 'no details'}`)
  return body
}

/** A token lasts 60 days. Renew it on every run and store the new one for the next run. */
async function renew(token: string): Promise<string> {
  let fresh: string
  try {
    const res = await call<{ access_token: string }>('/refresh_access_token', { grant_type: 'ig_refresh_token', access_token: token })
    fresh = res.access_token
  } catch (err) {
    // Instagram refuses to renew a token younger than 24 hours, so carry on with the current one.
    console.log(`::warning::Instagram token not renewed: ${(err as Error).message}`)
    return token
  }
  if (!fresh || fresh === token) return token
  if (!process.env.CI) return fresh
  console.log(`::add-mask::${fresh}`)
  if (!process.env.GH_TOKEN) {
    console.log('::warning::GH_SECRETS_TOKEN is missing, so the renewed Instagram token cannot be saved. The current one expires within 60 days.')
    return fresh
  }
  try {
    execFileSync('gh', ['secret', 'set', 'INSTAGRAM_ACCESS_TOKEN'], { input: fresh, stdio: ['pipe', 'ignore', 'inherit'] })
    console.log('Renewed Instagram token saved.')
  } catch {
    console.log('::warning::Could not save the renewed Instagram token. Check that GH_SECRETS_TOKEN is still valid.')
  }
  return fresh
}

async function main() {
  const current = process.env.INSTAGRAM_ACCESS_TOKEN
  if (!current) {
    console.log('INSTAGRAM_ACCESS_TOKEN is not set: skipping the Instagram feed.')
    return
  }
  const token = await renew(current)
  const { data } = await call<{ data: Media[] }>('/me/media', {
    fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp',
    limit: String(LIMIT),
    access_token: token,
  })

  await rm('site/assets/instagram', { recursive: true, force: true })
  await mkdir('site/assets/instagram', { recursive: true })
  const posts = []
  for (const m of data) {
    const source = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url
    if (!source) continue
    const res = await fetch(source)
    if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) continue
    const image = `assets/instagram/${m.id}.jpg`
    await writeFile(`site/${image}`, Buffer.from(await res.arrayBuffer()))
    posts.push({ image, url: m.permalink, type: m.media_type, caption: (m.caption ?? '').slice(0, 140), date: m.timestamp })
  }
  if (!posts.length) throw new Error('Instagram returned no posts with a usable image.')
  await writeFile('site/instagram.json', JSON.stringify({ generatedAt: new Date().toISOString(), posts }))
  console.log(`Published ${posts.length} Instagram posts.`)
}

main().catch((err: Error) => {
  console.log(`::error::${err.message}`)
  process.exit(1)
})
