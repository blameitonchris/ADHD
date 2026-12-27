import { z } from 'zod'
import { library, type Lists } from './shopping'
import { openDB } from 'idb'
const {
  VITE_SHOPPING_AUTH: issuer,
  VITE_SHOPPING_API: endpoint,
  VITE_SHOPPING_CLIENT: client,
} = import.meta.env
export const configured =
  import.meta.env.MODE !== 'iphone' &&
  !!client &&
  [issuer, endpoint].every((url) => /^https:\/\/[\w.-]+(\/[\w/-]*)?$/.test(url)) &&
  location.protocol === 'https:'
const remote = z.strictObject({
  version: z.int().nonnegative(),
  subject: z.string().min(1),
  lists: library,
  voice: z.boolean(),
  details: z.boolean(),
})
export type Remote = z.infer<typeof remote>
export type Checkpoint = { subject: string; base: Lists; at: number }
export async function checkpoint(value?: Checkpoint | null) {
  const db = await openDB('direction-shopping-v1', 1, {
    upgrade(db) {
      db.createObjectStore('sync')
    },
  })
  try {
    if (value === null) await db.delete('sync', 'last')
    else if (value) await db.put('sync', value, 'last')
    return (await db.get('sync', 'last')) as Checkpoint | undefined
  } finally {
    db.close()
  }
}
let access = '',
  refresh = '',
  expiry = 0
const back = () => location.origin + location.pathname
const b64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
export async function login() {
  if (!configured) throw Error()
  const verifier = b64(crypto.getRandomValues(new Uint8Array(48))),
    state = crypto.randomUUID()
  const code_challenge = b64(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  )
  sessionStorage.setItem(
    'shopping-login',
    JSON.stringify({ state, verifier, url: back(), at: Date.now() }),
  )
  location.assign(
    issuer +
      '/oauth2/authorize?' +
      new URLSearchParams({
        client_id: client,
        response_type: 'code',
        scope: 'shopping/sync',
        state,
        code_challenge,
        code_challenge_method: 'S256',
        redirect_uri: back(),
      }),
  )
}
async function form(path: string, body: Record<string, string>) {
  if (!configured) throw Error()
  const r = await fetch(issuer + '/oauth2/' + path, {
    method: 'POST',
    body: new URLSearchParams({ client_id: client, ...body }),
    redirect: 'error',
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (!r.ok) throw Error()
  return r
}
async function token(body: Record<string, string>) {
  const t = await (await form('token', body)).json()
  if (!t.access_token || !t.expires_in) throw Error()
  access = t.access_token
  refresh = t.refresh_token || refresh
  expiry = Date.now() + t.expires_in * 1000 - 30000
}
export function signedIn() {
  return !!access
}
export async function logout() {
  const old = refresh
  access = refresh = ''
  expiry = 0
  await checkpoint(null)
  if (old) await form('revoke', { token: old })
}
export async function callback() {
  const params = new URLSearchParams(location.search)
  if (!configured || !params.has('state') || !params.has('code')) return false
  history.replaceState(null, '', back())
  const saved = JSON.parse(sessionStorage.getItem('shopping-login') || 'null')
  sessionStorage.removeItem('shopping-login')
  if (
    !saved ||
    saved.state !== params.get('state') ||
    saved.url !== back() ||
    Date.now() - saved.at > 600000
  )
    throw Error()
  await token({
    grant_type: 'authorization_code',
    code: params.get('code')!,
    code_verifier: saved.verifier,
    redirect_uri: back(),
  })
  return true
}
export async function exchange(put?: Remote) {
  if (!configured || !access) throw Error()
  if (expiry < Date.now()) await token({ grant_type: 'refresh_token', refresh_token: refresh })
  const r = await fetch(endpoint, {
    method: put ? 'PUT' : 'GET',
    headers: { authorization: 'Bearer ' + access, 'content-type': 'application/json' },
    redirect: 'error',
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    body: put
      ? JSON.stringify({
          id: crypto.randomUUID(),
          version: put.version,
          lists: library.parse(put.lists),
          voice: put.voice,
          details: put.details,
        })
      : undefined,
  })
  if (!r.ok) throw Error()
  return remote.parse(await r.json())
}
