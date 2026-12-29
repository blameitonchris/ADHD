import { describe, it, expect } from 'vitest'
import { initial } from '../src/core/schedule'
import { organize, applyPlan } from '../src/core/talk'
import { change, library, reconcile, request, type Lists } from '../src/core/shopping'
import { importTrips, project } from '../src/core/localShopping'
import { schema } from '../src/core/model'
import { run, type Repo } from '../service/api'
import type { Account } from '../service/skill'
import { chapters } from '../src/ui/chapters'
const sample = 'I need dog food and paper towels from Walmart, and milk and eggs from Big Y.'
function data() {
  const d = initial(false)
  return { ...d, ...applyPlan(d, organize(sample), sample) }
}
function lists() {
  const d = data()
  return project(
    d,
    d.journey.outings.map((t) => t.id),
  )
}
describe('Voice shopping', () => {
  it('groups spoken lists in one reviewed trip and keeps the transcript', () => {
    const d = data()
    expect(d.thoughts[0].text).toBe(sample)
    expect(d.journey.outings).toHaveLength(1)
    expect(d.journey.errands.map((e) => e.name)).toEqual(['Walmart', 'Big Y'])
    expect(d.journey.outings[0].items?.map((i) => i.name)).toEqual([
      'dog food',
      'paper towels',
      'milk',
      'eggs',
    ])
    expect(schema.parse(JSON.parse(JSON.stringify(d))).journey).toEqual(d.journey)
  })
  it('handles quantities, missing stores and reminders without guessing a time', () => {
    expect(organize('Add two gallons of milk to Big Y.')[0]).toMatchObject({
      title: 'milk',
      quantity: 'two gallons',
      store: 'Big Y',
    })
    expect(organize("Don't forget laundry detergent when I go to Walmart.")[0]).toMatchObject({
      title: 'laundry detergent',
      store: 'Walmart',
    })
    const rows = organize('I need eggs, bread, vegetables, and dog food.')
    expect(rows.map((r) => r.title)).toEqual(['eggs', 'bread', 'vegetables', 'dog food'])
    expect(() => applyPlan(initial(), rows)).toThrow('Which store')
    expect(organize('Remind me to get paper towels on Saturday.', '2026-12-25')[0]).toMatchObject({
      kind: 'Reminder',
      day: '2026-12-26',
      time: '',
    })
  })
  it('moves only the chosen item and retains its identity', () => {
    const d = data(),
      row = organize('Move dog food to my next Big Y trip.')[0]
    expect(row.store).toBe('Big Y')
    expect(() => applyPlan(d, [row])).toThrow('Select')
    row.from = d.journey.outings[0].items![0].id
    expect(applyPlan(d, [row]).journey!.outings[0].items![0]).toMatchObject({
      id: row.from,
      stop: d.journey.errands[1].id,
    })
  })
  it('uses the same checkboxes and preserves private fields', () => {
    const d = data(),
      t = d.journey.outings[0]
    d.journey.errands[0].address = 'private'
    const list = project(d, [t.id])
    expect(JSON.stringify(list)).not.toContain('private')
    expect(library.safeParse([{ ...list[0], notes: 'private' }]).success).toBe(false)
    const next = change(list, { action: 'check', trip: t.id, item: t.items![0].id })
    const j = importTrips(d, next)
    expect(j.errands[0].address).toBe('private')
    expect(j.outings[0].items![0].done).toBe(true)
    expect(change(next, { action: 'undo', trip: t.id, item: t.items![0].id })).toEqual(list)
  })
  it('detects collisions and conflicting deletions, merges independent trips', () => {
    const b = lists(),
      id = b[0].id
    const l = change(b, { action: 'rename', trip: id, name: 'Tuesday' })
    expect(reconcile(b, l, []).conflicts).toEqual([id])
    const r = change(b, { action: 'create', name: 'Friday' })
    expect(reconcile(b, l, r).merged.map((t) => t.name)).toEqual(['Tuesday', 'Friday'])
    expect(() =>
      change(b, { action: 'add', name: 'DOG FOOD', trip: id, stop: b[0].stops[0].id }),
    ).toThrow('already')
    expect(() => change(b, { action: 'delete', trip: id })).toThrow('confirm')
    expect(request.safeParse({ action: 'erase', value: 'x' }).success).toBe(false)
    expect(request.safeParse({ action: 'add', value: 'a'.repeat(161) }).success).toBe(false)
  })
  it('keeps both lessons available', () => {
    expect(chapters.filter(c=>['voice','kitchen'].includes(c.id)).map((c) => c.steps.length)).toEqual([16, 9])
  })
})
function fixture(input: Lists) {
  const accounts = new Map<string, Account>()
  const repo: Repo = {
    async load(id) {
      return (
        accounts.get(id) ?? { lists: input, version: 0, voice: false, details: false, recent: [] }
      )
    },
    async put(id, next) {
      if ((accounts.get(id)?.version || 0) !== next.version - 1) throw Error()
      accounts.set(id, next)
    },
  }
  const app = async (
    id: string,
    version: number,
    lists: Lists,
    details = false,
    key = crypto.randomUUID(),
  ) =>
    run(
      repo,
      id,
      {
        requestContext: { http: { method: 'PUT' } },
        body: JSON.stringify({ version, lists, id: key, voice: true, details }),
      },
      false,
    ) as Promise<{ statusCode: number }>
  const say = async (
    name: string,
    slots: Record<string, string> = {},
    attributes?: unknown,
    id = 'a',
    key = crypto.randomUUID(),
  ) =>
    run(
      repo,
      id,
      {
        session: { attributes },
        request: {
          requestId: key,
          type: 'IntentRequest',
          intent: {
            name,
            slots: Object.fromEntries(Object.entries(slots).map(([k, value]) => [k, { value }])),
          },
        },
      },
      true,
    ) as Promise<{ sessionAttributes: unknown; response: { outputSpeech: { text: string } } }>
  return { repo, app, say }
}
describe('isolated shopping API + Alexa envelopes', () => {
  it('requires opt in, scopes by subject, rejects stale writes and replays', async () => {
    const { repo, app, say } = fixture([])
    const b = lists(),
      id = crypto.randomUUID()
    expect((await app('a', 0, b, false, id)).statusCode).toBe(200)
    expect((await app('a', 0, [], false, id)).statusCode).toBe(200)
    expect((await app('a', 0, [])).statusCode).toBe(409)
    expect((await repo.load('b')).lists).toEqual([])
    expect((await say('ReadList', {}, undefined, 'b')).response.outputSpeech.text).toContain(
      'Enable',
    )
    expect((await say('ReadList')).response.outputSpeech.text).toBe('4 remaining. ')
    const key = crypto.randomUUID()
    const q = await say('AddItem', { Item: 'bread', Quantity: '2' })
    for (let i = 0; i < 2; i++)
      await say('ChooseStore', { Store: 'Big Y' }, q.sessionAttributes, 'a', key)
    const now = await repo.load('a')
    expect(now.version).toBe(2)
    expect(now.lists[0].items.at(-1)).toMatchObject({ quantity: '2', name: 'bread' })
  })
  it('supports purchase, undo, move, confirmation, cancellation and paging', async () => {
    const { repo, app, say } = fixture([])
    await app('a', 0, lists(), true)
    const milk = async () => (await repo.load('a')).lists[0].items.find((i) => i.name === 'milk')
    await say('Purchased', { Item: 'milk' })
    expect((await milk())?.done).toBe(true)
    await say('UndoPurchase', { Item: 'milk' })
    expect((await milk())?.done).toBe(false)
    await say('MoveItem', { Item: 'milk', Value: 'Walmart' })
    expect((await milk())?.stop).toBe((await repo.load('a')).lists[0].stops[0].id)
    const q = await say('RemoveItem', { Item: 'milk' })
    await say('AMAZON.NoIntent', {}, q.sessionAttributes)
    expect(await milk()).toBeDefined()
    await say('AddItem', { Item: 'bread', Store: 'Big Y' })
    const page = await say('ReadList')
    expect(page.response.outputSpeech.text).toContain('More?')
    expect(
      (await say('AMAZON.YesIntent', {}, page.sessionAttributes)).response.outputSpeech.text,
    ).toContain('bread')
    await say('AMAZON.YesIntent', {}, q.sessionAttributes)
    expect(await milk()).toBeDefined()
    await say('AMAZON.YesIntent', {}, (await say('RemoveItem', { Item: 'milk' })).sessionAttributes)
    expect(await milk()).toBeUndefined()
  })
  it('manages trips, ambiguity, unavailable storage and deletion', async () => {
    const { repo, app, say } = fixture([])
    await app('a', 0, [])
    const yes = async (action: string, slots: Record<string, string>) =>
      say('AMAZON.YesIntent', {}, (await say(action, slots)).sessionAttributes)
    await say('CreateTrip', { Trip: 'Weekend' })
    await say('AddStore', { Trip: 'Weekend', Store: 'Big Y' })
    await yes('RenameTrip', { Trip: 'Weekend', Value: 'Home' })
    await yes('FinishTrip', { Trip: 'Home' })
    expect((await repo.load('a')).lists[0].status).toBe('Finished')
    await say('ReopenTrip', { Trip: 'Home' })
    await yes('RemoveStore', { Trip: 'Home', Store: 'Big Y' })
    expect((await repo.load('a')).lists[0].stops.length).toBe(1)
    await say('CreateTrip', { Day: '2027-01-01' })
    expect(
      (await say('AddItem', { Item: 'bread', Store: 'Unsorted' })).response.outputSpeech.text,
    ).toContain('Which trip')
    await yes('DeleteTrip', { Trip: 'Home' })
    expect((await repo.load('a')).lists).toHaveLength(1)
    repo.put = async () => {
      throw Error()
    }
    expect(
      (await say('AddItem', { Item: 'milk', Store: 'Unsorted' })).response.outputSpeech.text,
    ).toContain('No confirmation')
  })
})

import { vi } from 'vitest'
it('binds PKCE to the redirect, rejects wrong state, refreshes and only uploads on explicit review', async () => {
  const store = new Map<string, string>()
  const assign = vi.fn()
  const auth = 'https://auth.example.invalid'
  const api = 'https://shop.example.invalid/shop'
  const location = {
    origin: 'https://app.example.invalid',
    pathname: '/ADHD/',
    protocol: 'https:',
    search: '',
    assign,
  }
  const fetch = vi.fn(async (url: string, options: RequestInit) => {
    if (url === api)
      return Response.json({ subject: 'demo', version: 1, voice: false, details: false, lists: [] })
    if (url === auth + '/oauth2/token') {
      expect(String(options.body)).toMatch(/code_verifier|refresh_token/)
      return Response.json({ access_token: 'fixture', refresh_token: 'fixture', expires_in: 20 })
    }
    throw Error()
  })
  try {
    vi.stubGlobal('location', location)
    vi.stubGlobal('history', { replaceState: vi.fn() })
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k),
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    })
    vi.stubGlobal('fetch', fetch)
    vi.stubEnv('VITE_SHOPPING_AUTH', auth)
    vi.stubEnv('VITE_SHOPPING_API', api)
    vi.stubEnv('VITE_SHOPPING_CLIENT', 'fixture')
    const client = await import('../src/core/connection')
    await client.login()
    location.search = '?code=x&state=wrong'
    await expect(client.callback()).rejects.toThrow()
    expect(fetch).not.toHaveBeenCalled()
    await client.login()
    const params = new URL(assign.mock.calls[1][0]).searchParams
    expect(params.get('code_challenge_method')).toBe('S256')
    expect(params.get('redirect_uri')).toBe(location.origin + location.pathname)
    location.search = '?code=x&state=' + params.get('state')
    expect(await client.callback()).toBe(true)
    const copy = await client.exchange()
    expect(fetch.mock.calls.some(([, opts]) => opts.method === 'PUT')).toBe(false)
    await client.exchange(copy)
    expect(fetch.mock.calls.at(-1)![1].method).toBe('PUT')
    expect(String(fetch.mock.calls.at(-1)![1].body)).not.toContain('subject')
    expect([...store]).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  }
})
