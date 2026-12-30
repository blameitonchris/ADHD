import { useEffect, useState } from 'react'

// Only fixed names belong here. Never persist a task, project or other personal title.
const tips: Record<string, string> = {
  Today:
    'Start here to see what’s next. Choose Add task to put something on your day. For a guided example, open Show Me Around and choose Quick Tour.',
  Planner:
    'Plan ahead here. Pick a date, then choose Add task. Use Week to see nearby days or Day to see one day in detail. Tap a task to change it.',
  Focus:
    'Work on one thing at a time. Choose Quick focus, set a few minutes and start. Pause when interrupted or choose Finish to record your time.',
  Journal:
    'Keep notes alongside completed focus sessions. Choose New entry, write a thought and save it. Use the filters to find it again.',
  Insights:
    'See how your recorded time compares with your plans. Choose a date range to start. Finish a focus session to see time logged here.',
  Settings:
    'Start with Personalize to adjust text and colors. Open Make ADHD Yours to choose your tools. Scroll to Privacy & backups to keep a copy of your data.',
  'At a Glance':
    'See what’s happening now and what’s next. Use the gear to choose which details appear. Back to Today returns to your full day.',
  'Always in View':
    'Choose which details At a Glance shows. If others can see your screen, turn off names before leaving it open.',
  'Quick actions':
    'Choose a shortcut for what you need now. Try At a Glance to see what’s next, then Back to Today to return to your day.',
  'Add task':
    'Name one thing to do and pick a day. Leave the start time blank for a flexible task, or choose Fixed for an appointment. Choose Add to plan to save.',
  'Activity details':
    'Check the time and steps here. Choose Edit to change the plan or start a focus session when you’re ready.',
  'Help Me Decide':
    'Compare tasks that fit your available time. Pick a suggestion to start. If the list is empty, add a flexible task on Today.',
  'I Have a Few Minutes':
    'Enter the time you have before your next commitment to find a small activity that fits.',
  'Reset my day':
    'When plans change, review what’s left. Check the proposed times before you apply changes.',
  'Simplify My Day':
    'Choose what matters most today. Review which tasks will move to tomorrow before accepting the lighter plan.',
  'Check your energy':
    'Choose the level that fits right now to help match suggestions to your energy.',
  'Time budget':
    'Set your wake and sleep times to see how much time is still free. Open a category to see what uses that time.',
  'Talk It Out':
    'Type or speak a thought like “Buy milk at the grocery store.” Choose Organize My Thoughts, check the suggestions and save only what you want.',
  'Brain Dump':
    'Write down an idea without planning it yet. If you see the inbox, choose Capture thought first. Write your idea and select Save thought.',
  'New journal entry':
    'Write a note about your day. You can link an activity or leave it separate. Choose Save note when ready.',
  'Weekly reflection':
    'Review the past week, write down one thing that helped and choose something to try next week.',
  'My Life':
    'Choose a tool for everyday routines and relationships. Try Life Compass to decide which area needs attention.',
  'My Journey':
    'Look back at your progress. Try Little Wins Vault to save something that went well or Adventure Map to explore projects.',
  'Make it yours':
    'Choose how the app looks and the categories you use. To change these later, open Settings and find Personalize.',
  'Life area':
    'Name a part of your life you want to track, then choose how much attention you would like to give it.',
  Experiment:
    'Pick one change small enough to try today. Give it a name so you can find it again to check in.',
  'Design routine':
    'Name the routine, then put the things you do in the order you want to do them.',
  'Shopping review':
    'Check the action, store and item from your request. Correct any mistakes before confirming.',
  'Explain my schedule':
    'Check the day and activity count before asking for an explanation of the plan.',
  'New category':
    'Give related activities a shared label, such as School. Pick it when planning a task to group your time in Insights.',
  'New errand':
    'Enter a stop you need to make and what you need there. You can group nearby errands into one trip.',
  'New strategy':
    'Describe one thing that helps, such as putting your book by the door. Include when you want to try it.',
  'New chapter':
    'Name a period you want to remember. Choose which entries belong together and save the chapter.',
  'Life Compass':
    'Choose a part of your life, like home or relationships. Check in on how it feels and pick one small next step.',
  'Life Balance Garden':
    'Save a focus session to grow your garden. Look below the picture to see how your time is divided across areas.',
  'Little Wins Vault':
    'Save a moment you’re proud of, however small. Come back here when you want a reminder of your progress.',
  'Future Me':
    'Write a letter to yourself and choose when to revisit it. Try a reminder of something that helped today.',
  'Connection Keeper': 'Add someone you want to stay in touch with. Choose when to check in again.',
  'Habit Laboratory':
    'Try a small change, such as setting out keys tonight. Create an experiment and check in to see what helped.',
  'Routine Builder':
    'Create a repeatable sequence. Name a routine, add its steps in order and save it to use again.',
  'My Personal Playbook':
    'Add a strategy that helps you start or finish tasks. Record when it works so you can try it again.',
  'My Personal Operating Manual':
    'Keep notes on what works for you. Pick a section and add one useful observation.',
  'Your Life in Chapters':
    'Group memories you want to revisit. Choose New chapter, give it a name and select what to include.',
  Projects:
    'Choose New project for a goal that takes several steps. Name it, save it and open it to plan the next action.',
  'New project':
    'Give the goal a name, like “Organize the kitchen.” Start with one small step you can finish today.',
  'Adventure Map': 'Choose a project to see its progress and decide which step to take next.',
  'Memory Bridge':
    'Review your last notes and unfinished steps. Pick one to continue where you left off.',
  'Smart Errand Bundling':
    'Group stops into one trip. Choose New shopping trip, add a store and list the items you want there.',
  'Plan outing':
    'Name the outing and enter your first destination. Add items under each store, then save the outing to reopen it while shopping.',
  'Friction Detective':
    'Choose what’s blocking you. If something is missing, name it so you can plan how to get it.',
  'What-If Machine':
    'Try a different time for a plan. Check the preview for conflicts before accepting any change.',
  'Mission Ready':
    'Check what you need before leaving or starting. Tick off each item as you prepare it.',
  'Quick focus': 'Pick a duration and start the timer. Try five minutes for a small first step.',
  'Focus Rescue':
    'If you’ve lost your place, choose what interrupted you and try one of the suggested ways back.',
  'Just Two Minutes':
    'Choose a tiny first action and start the short timer. When it ends, decide whether to keep going.',
  'Body Double':
    'Work alongside a virtual companion. Choose a task or an open session, set the minutes and start.',
  'Partner check-in':
    'Decide what you’ll work on, then prepare a check-in to share with someone you trust.',
  'Focus environments':
    'Choose a scene for your focus screen. Use Play sound on Focus if you’d like background audio.',
  'How did it go?':
    'Choose how much you finished, check the time and save your progress to Journal and Insights.',
  'Make ADHD Yours':
    'Open Suggested layouts to preview a starting point, or expand a section to choose individual tools. Hiding a tool keeps its records.',
  'My Favorites': 'Pin frequently used tools so you can reach them faster from Today.',
  'The Safety Net':
    'Check your save status and export a backup. Keep the file private because it includes your personal records.',
  Reminders:
    'Review alerts here. To manage which reminders you receive, open Settings and find Reminders.',
  'Report a Problem':
    'Describe what you tried and what happened. Leave out private notes and personal details.',
  "What's New":
    'Search for a feature or filter by stage. Expand How it works for instructions or choose Try it to open the tool.',
  Nourish:
    'Choose Quick Add Food to record something you ate, or Meal Schedule to plan a future meal. Find saved entries in Food Journal.',
  'Nourish settings':
    'Choose which optional food details to track. Return to Nourish to record a meal.',
  'Quick Add Food':
    'Choose a meal, enter at least one food and check the date and time. Save to add it to Food Journal.',
  'Voice Food Logging':
    'Say or type “I ate eggs and toast for breakfast.” Check the foods, amounts and time before saving to Food Journal.',
  'Food Journal':
    'Find meals you recorded. Open an entry to correct it or use it again for a similar meal.',
  'Meal Schedule':
    'Choose a day and time to plan a meal. After you eat, record what you had in Food Journal.',
  'Food & Mood':
    'Choose a meal and note how you felt before or after eating. You can skip any detail.',
  'Mindful Eating':
    'Select a meal and check in with your hunger or fullness. Record only what feels useful.',
  'Optional nutrition':
    'Choose a meal to add nutrition details you know. Leave unknown values blank.',
  'Nourish Insights':
    'Review patterns in your recorded meals. Log a meal first if there’s nothing here yet.',
  'Review ingredients':
    'Choose the ingredients you need and check each store before adding items to your shopping list.',
  'Voice Assistants & Connections':
    'Choose a voice tool to check availability and see example commands. You can always type in Talk It Out.',
  'Voice-Powered Errands':
    'Describe the items and stores in Talk It Out. Review the list for each stop before saving.',
  'Connected Shopping':
    'Check the connection status before trying to share a list. You can keep planning trips locally.',
  'Siri Shopping Assistant':
    'Check iPhone requirements here before setting up a shopping shortcut.',
  'Alexa Shopping Assistant':
    'Review availability and setup requirements here before trying a voice command.',
  'Apple Calendar':
    'Check whether this device supports calendar access and review permissions before connecting.',
  'Sync & Devices':
    'Check which information stays on this device before switching devices. Export a private backup first.',
}

const seen = new Set<string>()
export function FirstUse({ name }: { name: string }) {
  if (!Object.hasOwn(tips, name)) return null
  return <Tip key={name} name={name} />
}

function Tip({ name }: { name: string }) {
  const key = 'adhd.tip.' + name
  const [open, setOpen] = useState(() => {
    if (seen.has(name)) return false
    try {
      return !localStorage.getItem(key)
    } catch {
      return true
    }
  })
  useEffect(() => {
    seen.add(name)
    try {
      localStorage.setItem(key, '1')
    } catch {
      /* Remember for this session only. */
    }
  }, [key, name])
  return (
    <details className="firstUse" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>How to use this</summary>
      <p>{tips[name]}</p>
    </details>
  )
}
