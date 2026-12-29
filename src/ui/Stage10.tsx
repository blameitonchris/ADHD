import {
  Leaf,
  NotebookPen,
  Heart,
  CalendarDays,
  Smile,
  Mic,
  SlidersHorizontal,
  LayoutGrid,
  PanelsTopLeft,
} from 'lucide-react'
import { FoodJournal, Nourish, MealOptions, ScheduleMeal } from './Nourish'
import { Yours } from './Yours'
import { visible } from '../core/nourish'
import { type Data } from '../core/model'
export const stage10 = [
  [
    'Nourish',
    Leaf,
    'Plan meals, record food, and build supportive eating routines.',
    'Choose Quick Add Food to record oatmeal.',
    '',
  ],
  [
    'Food Journal',
    NotebookPen,
    'Keep a simple history of meals and snacks.',
    'Duplicate yesterday’s breakfast and change the fruit.',
    'Food Journal',
  ],
  [
    'Mindful Eating',
    Heart,
    'Reflect on hunger, mood, and eating experiences when you choose.',
    'Enable a fullness question and answer it after lunch.',
    'Mindful Eating',
  ],
  [
    'Meal Scheduling',
    CalendarDays,
    'Make space for meals and snacks in your daily plan.',
    'Choose Lunch and plan a weekly break at noon.',
    'Meal Schedule',
  ],
  [
    'Food & Mood',
    Smile,
    'Explore your own eating and mood observations over time.',
    'Enable prompts, then add a feeling to breakfast.',
    'Food & Mood',
  ],
  [
    'Voice Food Logging',
    Mic,
    'Turn a spoken meal description into a reviewed Nourish entry.',
    'Enable Voice food suggestions. In Talk It Out dictate or type “I had toast for breakfast.” Review before saving.',
    'Nourish settings',
  ],
  [
    'Make ADHD Yours',
    SlidersHorizontal,
    'Choose the tools that matter to you.',
    'Expand a group and turn off a tool. Switch it back on to see your history.',
    '',
  ],
  [
    'Customize Today',
    LayoutGrid,
    'Hide and rearrange optional dashboard sections.',
    'Move Quick focus above My Favorites with the up arrow.',
    'Today Dashboard',
  ],
  [
    'Suggested Layouts',
    PanelsTopLeft,
    'Start with a simpler setup or explore everything.',
    'Preview Simple & Focused before applying it.',
    'Suggested layouts',
  ],
] as const
export function destination10(d: Data, title: string, personal: boolean) {
  if (personal)
    return (
      <Yours
        group={
          title === 'Suggested Layouts'
            ? 'Suggested layouts'
            : title === 'Customize Today'
              ? 'Today Dashboard'
              : ''
        }
      />
    )
  if (!visible(d, 'nourish')) return <Yours group="Wellness & Nourish" />
  switch (title) {
    case 'Food Journal':
      return <FoodJournal />
    case 'Mindful Eating':
      return <MealOptions focus="hunger" />
    case 'Food & Mood':
      return <MealOptions focus="mood" />
    case 'Voice Food Logging':
      return <MealOptions focus="voiceFood" />
    case 'Shopping ingredients':
      return <MealOptions focus="ingredients" />
    case 'Meal Scheduling':
      return <ScheduleMeal />
    default:
      return <Nourish />
  }
}
