import type { Errand, Outing } from '../core/model'
export const stores: Errand[] = ['Walmart', 'Big Y'].map((name, i) => ({
  id: 'demo' + i,
  key: null,
  name,
  place: name,
  description: '',
  address: '',
  priority: 'Normal',
  deadline: null,
  minutes: 15,
  travel: 0,
  notes: '',
  shopping: '',
  category: 'general',
  done: false,
}))
export const example: Outing = {
  name: 'Shopping Trip',
  id: 'example',
  status: 'Saved',
  series: null,
  completed: [],
  stops: stores.map((s) => s.id),
  items: [
    ['Dog food', 'Paper towels', 'Laundry detergent'],
    ['Milk', 'Eggs', 'Bread', 'Vegetables'],
  ].flatMap((list, i) =>
    list.map((name, j) => ({
      name,
      id: 'product' + i + j,
      stop: stores[i].id,
      quantity: '',
      done: false,
    })),
  ),
}

import { initial } from '../core/schedule'
import { dayOf } from '../core/time'
import { proactive } from '../core/proactive'
export function dinnerData(ready = false, shopping = false) {
  const d = initial(false)
  if (shopping) d.prefs.sleep = '18:00'
  d.projects = [
    {
      id: 'dinner',
      title: 'Make spaghetti',
      description: 'Practice project',
      category: 'general',
      status: 'Active',
      start: dayOf(),
      target: null,
      groups: [],
      milestones: [
        { id: 'pasta', title: 'Measure the spaghetti', done: true },
        { id: 'water', title: 'Boil the water', done: false },
      ],
      history: [{ at: Date.now(), text: 'The pasta is measured and ready to cook.' }],
    },
  ]
  d.entries = [
    {
      id: 'memo',
      group: 'dinner',
      at: Date.now(),
      title: 'Next time',
      text: 'I measured the spaghetti. Next, boil the water and warm the sauce.',
      media: [],
    },
  ]
  d.journey.errands = [{ ...stores[0], place: 'Grocery store', name: 'Grocery store' }]
  d.journey.outings = [
    {
      ...example,
      name: 'Grocery trip',
      stops: ['demo0'],
      items:
        ready || shopping
          ? [{ name: 'Pasta sauce', id: 'sauce', stop: 'demo0', quantity: '', done: ready }]
          : [],
    },
  ]
  if (ready)
    d.proactive = proactive.parse({
      lists: [
        {
          id: 'check',
          ref: 'dinner',
          name: 'Make spaghetti',
          travel: 0,
          buffer: 0,
          notify: false,
          steps: [
            { name: 'Pasta sauce', done: false, product: 'sauce', minutes: 0 },
            { name: 'Get out a pot', minutes: 5, done: false },
          ],
        },
      ],
    })
  return d
}
