import { z } from 'zod'
import { library } from '../src/core/shopping'
import { skill, reply, type Account } from './skill'
const update = z.strictObject({
  version: z.int().nonnegative(),
  lists: library,
  voice: z.boolean(),
  details: z.boolean(),
  id: z.uuid(),
})
export interface Repo {
  load(sub: string): Promise<Account>
  put(sub: string, record: Account): Promise<void>
}
export async function run(repo: Repo, subject: string, event: any, assistant: boolean) {
  const current = await repo.load(subject)
  const respond = (a: Account) => {
    const { version, lists, voice, details } = a
    return {
      statusCode: 200,
      headers: { 'cache-control': 'no-store', 'content-type': 'application/json' },
      body: JSON.stringify({ version, lists, voice, details, subject }),
    }
  }
  const commit = async (data: Account, id: string) => {
    if (!id || id.length > 256) throw Error('bad request')
    const next = {
      ...data,
      lists: library.parse(data.lists),
      version: current.version + 1,
      recent: [id, ...current.recent.slice(0, 63)],
    }
    if (Buffer.byteLength(JSON.stringify(next)) > 320000) throw Error('limit')
    await repo.put(subject, next)
    return next
  }
  if (assistant) {
    try {
      const result = skill(current, event)
      if ('next' in result && result.next) {
        await commit({ ...current, lists: result.next }, event.request.requestId)
        return reply('Saved.')
      }
      return result
    } catch (e) {
      return reply(
        e instanceof Error && e.message.includes('already on this list')
          ? 'That item is already on the list.'
          : 'No confirmation. Check your list in the app before retrying.',
      )
    }
  }
  if (event.requestContext.http.method === 'GET') return respond(current)
  if (event.requestContext.http.method !== 'PUT' || event.isBase64Encoded)
    return { statusCode: 405 }
  const input = update.safeParse(JSON.parse(event.body))
  if (!input.success) return { statusCode: 400 }
  const { version, lists, voice, details, id } = input.data
  if (current.recent.includes(id)) return respond(current)
  if (version !== current.version) return { statusCode: 409 }
  return respond(await commit({ ...current, lists, voice, details }, id))
}
