import { change, match, operation, type Op, type Lists } from '../src/core/shopping'
import { z } from 'zod'
export type Account = {
  version: number
  lists: Lists
  voice: boolean
  details: boolean
  recent: string[]
}
const memory = z.object({
  version: z.number(),
  pending: operation.optional(),
  resume: z.record(z.string(), z.string()).optional(),
  offset: z.number().optional(),
})
type Memory = z.infer<typeof memory>
export function reply(text: string, state?: Memory, link = false) {
  return {
    version: '1.0',
    sessionAttributes: state ?? {},
    response: {
      outputSpeech: { type: 'PlainText', text },
      shouldEndSession: !state,
      ...(state
        ? {
            reprompt: {
              outputSpeech: { type: 'PlainText', text: 'Say help for options, or cancel.' },
            },
          }
        : {}),
      ...(link ? { card: { type: 'LinkAccount' } } : {}),
    },
  }
}
export function skill(account: Account, event: any): ReturnType<typeof reply> & { next?: Lists } {
  const { version, lists, details } = account
  const req = event.request
  const intent = req.intent?.name || ''
  const attrs = memory.safeParse(event.session?.attributes).data
  const ask = (text: string, extra: Partial<Memory> = {}) => reply(text, { version, ...extra })
  const help = () =>
    ask('Try add milk to Walmart, read my shopping list, or list trips. Say cancel to stop.')
  if (!account.voice) return reply('Enable Alexa access in Connected Shopping first.')
  if (req.type === 'LaunchRequest' || intent === 'AMAZON.HelpIntent') return help()
  if (['AMAZON.NoIntent', 'AMAZON.CancelIntent', 'AMAZON.StopIntent'].includes(intent))
    return reply('Canceled.')
  if (account.recent.includes(req.requestId)) return reply('Already saved.')
  if (attrs && attrs.version !== version) return ask('Your lists changed. Please ask again.')
  const write = (op: Op) => {
    const next = change(lists, op)
    return { ...reply('Saved.'), next }
  }
  if (intent === 'AMAZON.YesIntent' && attrs?.pending)
    return write({ ...attrs.pending, confirm: true })
  const slot = (k: string) => String(req.intent?.slots?.[k]?.value || '').trim()
  const more = intent === 'AMAZON.NextIntent' || intent === 'AMAZON.YesIntent'
  const follow = intent === 'ChooseStore' || intent === 'ChooseTrip'
  const q =
    more || follow
      ? { ...attrs?.resume }
      : {
          action: intent,
          store: slot('Store'),
          item: slot('Item'),
          trip: slot('Trip'),
          value: slot('Value'),
          quantity: slot('Quantity'),
        }
  if (!q.action) return help()
  if (intent === 'ChooseStore') q.store = slot('Store')
  if (intent === 'ChooseTrip') q.trip = slot('Trip')
  const { action, store = '', item = '', trip = '', value = '', quantity = '' } = q
  const clarify = (msg: string) => ask(msg, { resume: q })
  const say = (rows: string[], label: string) => {
    const offset = more ? attrs?.offset || 0 : 0
    const prefix = rows.length + ' ' + label + '. '
    if (!details || !rows.length) return reply(prefix)
    const text = prefix + rows.slice(offset, offset + 4).join(', ') + '.'
    return offset + 4 < rows.length
      ? ask(text + ' More?', { resume: q, offset: offset + 4 })
      : reply(text)
  }
  const confirm = (op: Op, what: string) =>
    ask(what + ' Say yes or cancel.', { pending: operation.parse(op) })
  if (action === 'CreateTrip') {
    const date = slot('Day')
    if (date && !z.iso.date().safeParse(date).success)
      return ask('Try create trip for a specific day.')
    if (!date && !trip) return ask('Say create trip followed by a name.')
    return write({
      action: 'create',
      name: date ? 'Shopping · ' + date : trip,
      store: store || 'Unsorted',
    })
  }
  const selected = lists.filter((t) => (trip ? match(t.name, trip) : t.status !== 'Finished'))
  if (action === 'ListTrips')
    return say(
      selected.map((t) => t.name),
      'open trips',
    )
  const targets = selected.filter((t) => !store || t.stops.some((s) => match(s.name, store)))
  if (action === 'ReadList') {
    if (!targets.length) return reply('No matching open list.')
    return say(
      targets.flatMap((t) =>
        t.items
          .filter(
            (i) =>
              !i.done && (!store || t.stops.some((s) => i.stop === s.id && match(s.name, store))),
          )
          .map((i) => [i.quantity, i.name].filter(Boolean).join(' ')),
      ),
      'remaining',
    )
  }
  if (action === 'TripStores')
    return say(
      selected.flatMap((t) => t.stops.map((s) => s.name)),
      'stores',
    )
  if (['Purchased', 'UndoPurchase', 'RemoveItem', 'MoveItem'].includes(action)) {
    const hits = targets.flatMap((t) =>
      t.items
        .filter(
          (i) =>
            match(i.name, item) &&
            (!store || t.stops.some((s) => s.id === i.stop && match(s.name, store))) &&
            (action === 'UndoPurchase' ? i.done : action === 'Purchased' ? !i.done : true),
        )
        .map((i) => ({ t, i })),
    )
    if (!hits.length) return reply('No matching item. Check the list in the app.')
    if (hits.length > 1)
      return !trip
        ? clarify('Which trip? Say trip and its name.')
        : !store
          ? clarify('Which store? Say store and its name.')
          : reply('Several matches. Select the item in the app.')
    const { t, i } = hits[0],
      ids = { trip: t.id, item: i.id }
    if (action === 'RemoveItem') return confirm({ ...ids, action: 'remove' }, 'Remove this item?')
    if (action === 'MoveItem') {
      if (!value) return help()
      const dest = t.stops.filter((s) => match(s.name, value))
      if (dest.length > 1) return reply('Select a destination in the app.')
      return dest.length
        ? write({ ...ids, action: 'move', stop: dest[0].id })
        : confirm({ ...ids, action: 'move', store: value }, 'Create this store and move the item?')
    }
    return write({ ...ids, action: action === 'Purchased' ? 'check' : 'undo' })
  }
  if (action === 'AddItem' && quantity && !/^[1-9]\d{0,3}$/.test(quantity))
    return ask(
      'Please repeat with a whole quantity between one and nine thousand nine hundred ninety-nine.',
    )
  if (action === 'AddItem' && !store)
    return clarify('Which store? Say store followed by its name, or store Unsorted.')
  const choices = action === 'AddItem' && targets.length ? targets : selected
  if (!choices.length) return ask('No matching trip. Say create trip followed by a name.')
  if (choices.length !== 1) return clarify('Which trip? Say trip and its name.')
  const t = choices[0],
    id = t.id,
    stops = t.stops.filter((s) => match(s.name, store))
  if (stops.length > 1) return reply('Choose the store in the app.')
  if (action === 'AddItem') {
    const op: Op = { action: 'add', name: item, quantity, trip: id }
    return stops.length
      ? write({ ...op, stop: stops[0].id })
      : confirm({ ...op, store }, 'Create this store and add the item?')
  }
  if (!trip) return help()
  if (action === 'AddStore') return write({ action: 'store', trip: id, store })
  if (action === 'RemoveStore' && stops.length)
    return confirm({ action: 'drop', trip: id, stop: stops[0].id }, 'Remove the empty store?')
  if (action === 'RenameTrip')
    return confirm({ action: 'rename', trip: id, name: value }, 'Rename this trip?')
  if (action === 'FinishTrip') return confirm({ action: 'finish', trip: id }, 'Finish this trip?')
  if (action === 'ReopenTrip') return write({ action: 'reopen', trip: id })
  if (action === 'DeleteTrip')
    return confirm(
      { action: 'delete', trip: id },
      'Delete this entire trip and its shopping items?',
    )
  return help()
}
