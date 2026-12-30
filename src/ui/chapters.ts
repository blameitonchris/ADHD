import { buildCourse } from './course'
import {iphone} from '../core/device'
export const talkSearch =
  'i want to talk instead of typing. help me organize my thoughts. make a shopping list from what i say. turn this into a schedule. voice dictation microphone transcript'
export const glanceSearch =
  "what's next? what’s next? how much time do i have left? show my next appointment. i want a simple view of my day. can i put this on my home screen? always in view compact focus widget"

import type { Page } from './context'
export type Panel =
  | 'inbox'
  | 'note'
  | 'appleStop'
  | 'talk7'
  | 'review7'
  | 'view7'
  | 'privacy7'
  | 'dinner'
  | 'actions'
  | 'editor'
  | 'shops'
  | 'tripForm'
  | 'list'
  | 'timer'
  | 'projects'
  | 'projectForm'
  | 'life'
  | 'journey'
function step(
  page: Page,
  target: string,
  title: string,
  copy: string,
  panel?: Panel,
  more?: string,
) {
  return { page, target, title, copy, panel, more }
}
export type Step = Omit<ReturnType<typeof step>, 'more'> & { more?: string; example?: boolean; id?: string; practice?: boolean; transition?: string }
const today = step.bind(null, 'Today'),
  plan = step.bind(null, 'Planner'),
  focus = step.bind(null, 'Focus'),
  journal = step.bind(null, 'Journal'),
  insight = step.bind(null, 'Insights'),
  settings = step.bind(null, 'Settings')
const life = (id: string, title: string, copy: string) => today(id, title, copy, 'life')
const journey = (id: string, title: string, copy: string) => journal(id, title, copy, 'journey')
export const chapters = [
  {
    id: 'welcome',
    name: 'Welcome to ADHD',
    steps: [
      today(
        'quick',
        'Start where you are',
        'The gold tab marks the page to open after the tour. Start on Today. Open Quick actions for shortcuts like Nourish for meals or My Life for routines.',
        undefined,
        'Your companion offers choices. If a plan changes, try a smaller step or take a break.',
      ),
      today(
        'timeline',
        'Read your day',
        'Check the current activity and time left above. Follow the timeline to see what comes next and how much you’ve finished. Tap an activity for details.',
      ),
      today(
        'decide',
        'Help Me Decide',
        'When several tasks compete, open this tool to compare activities that fit before your next appointment. Add a flexible task first.',
      ),
    ],
  },
  {
    id: 'planning',
    name: 'Planning your day',
    steps: [
      plan(
        'Week',
        'See the whole week',
        'Open Planner and choose Week to spot busy days. Choose Day to read a single timeline. Tap an activity to edit it. Use Meal Schedule to plan lunch.',
      ),
      plan(
        'add',
        'Plan one activity',
        'Choose Add task for something like returning a library book. Give it a name, a day and a length.',
      ),
      plan(
        'task',
        'Name the next action',
        'Enter a short name like “Return books”. In a real editor, leaving before saving may offer a draft next time.',
        'editor',
      ),
      plan(
        'Fixed',
        'Protect appointments',
        'Choose Fixed for a 9 am appointment. Use Flexible for errands and leave Start time blank to keep them on your anytime list.',
        'editor',
      ),
      plan(
        'minutes',
        'Estimate the time',
        'Enter minutes, including setup. When past sessions are available, compare the time estimation coach’s suggestion with your guess.',
        'editor',
      ),
      plan(
        'priority',
        'Plan for your energy',
        'Choose priority and energy separately. A short phone call can be urgent and tiring. For recurring activities, use Repeat weekly and choose days.',
        'editor',
      ),
      plan(
        'steps',
        'Break it down',
        'Tap Add a step for each small action, like “Find books” then “Pack bag”. You can focus on one step at a time.',
        'editor',
      ),
      plan(
        'submitTask',
        'Know when it’s saved',
        'In your own plan, tap Add to plan and wait for confirmation. Find it on the date you chose. If saving fails, keep the window open and retry or export.',
        'editor',
      ),
      plan(
        'budget',
        'Check your time budget before What-If Machine',
        'Compare scheduled hours with the time you have awake. Leave some free time for travel or a late lunch.',
      ),
      today(
        'reset',
        'Reset my day',
        'If lunch runs late, open Reset my day. Review the Smart schedule assistant suggestions before applying changes. Fixed appointments stay in place.',
      ),
      today(
        'simplify',
        'An emergency day',
        'In Quick actions, choose Simplify My Day. Review a lighter schedule and keep essentials before accepting changes.',
        'actions',
      ),
    ],
  },
  {
    id: 'shopping',
    name: 'Shopping trips and errands',
    steps: [
      plan(
        'errands',
        'Plan a shopping trip',
        'Open Smart Errand Bundling in Planner to group stores in one outing. Use Friction Detective to add a missing ingredient to a saved grocery list. You can also review selected ingredients from Food Journal.',
      ),
      plan(
        'newTrip',
        'Start a shopping list',
        'Choose New shopping trip. If you see Resume shopping trip instead, review the unfinished draft and select Resume Draft.',
        'shops',
        'A draft is unfinished work. Wait for a saved confirmation before relying on it as a finished trip.',
      ),
      plan(
        'Outing name',
        'Give it a name',
        'Type Shopping Trip so it’s easy to recognize later. This practice example stays out of your saved outings.',
        'tripForm',
      ),
      plan(
        'store',
        'Add Walmart',
        'Tap Add destination and type Walmart. Add another destination for every store you want to visit.',
        'tripForm',
      ),
      plan(
        'line0',
        'Fill the Walmart list',
        'Use Add item under Walmart for Dog food, Paper towels and Laundry detergent. Add a quantity like 2 bags if helpful.',
        'tripForm',
      ),
      plan(
        'line1',
        'Give Big Y its own list',
        'Choose Add destination again for Big Y. Under that store, use Add item for Milk, Eggs, Bread and Vegetables.',
        'tripForm',
      ),
      plan(
        'saveTrip',
        'Save both stores together',
        'In a real trip, tap Save outing once. Wait for “Shopping Trip saved”. Saving keeps the lists together without adding anything to your calendar.',
        'tripForm',
        'If you see a warning, keep this window open. Retry if offered or export a copy before reloading.',
      ),
      plan(
        'savedTrips',
        'Find Saved outings',
        'Return to Planner → Smart Errand Bundling. Use View saved outings or scroll to Saved outings. No date is required.',
        'shops',
      ),
      plan(
        'reopen',
        'Reopen the trip',
        'Tap the saved name to see both lists. If it seems missing, check the same browser and the original Home Screen icon separately.',
        'shops',
      ),
      plan(
        'check-product01',
        'Check off purchases',
        'In your own list, tap Paper towels when it’s in the cart. Checkmarks save automatically. Wait for saving to finish before leaving.',
        'list',
      ),
      plan(
        'editLists',
        'Change a shopping list',
        'Use Edit shopping lists to change Milk to Whole milk. Tap Save outing again. Schedule only if you want a time on the calendar.',
        'list',
      ),
    ],
  },
  {
    id: 'focus',
    name: 'Focus and time awareness',
    steps: [
      focus(
        'focus',
        'Make a little space',
        'Stuck? Try Today → Quick actions → Help Me Get Unstuck. Choose Quick focus for a short timer, or open a planned activity and start focus there to credit its time.',
      ),
      focus(
        'focusTime',
        'Choose a length',
        'Try 10 minutes and tap Start focus in your own session. Return through Focus to pause, resume or extend when time runs out.',
        'timer',
        'Set interval check-ins and transition rituals in Settings. A sleeping phone or closed browser can delay reminders.',
      ),
      focus(
        'rooms',
        'Choose your environment',
        'Open Scenes for a calmer background. Sound is optional. Try a quiet room for reading and stop sound when you’re done.',
      ),
      focus(
        'body',
        'Work alongside someone',
        'With no timer running, choose Body Double for a guided session. Pick an activity or project and choose your minutes.',
      ),
      today(
        'rescue',
        'Focus Rescue',
        'Open Quick actions → Focus Rescue when you lose your place. Find your recent work or choose one small action.',
        'actions',
      ),
      today(
        'momentum',
        'Build momentum',
        'Try Just Two Minutes in Quick actions to begin a small job. When the timer ends, decide whether to keep going.',
        'actions',
      ),
      today(
        'waiting',
        'Waiting for an appointment',
        'Open I Have a Few Minutes and enter your available time. Leave a buffer and pick a short activity that fits.',
        'actions',
      ),
    ],
  },
  {
    id: 'projects',
    name: 'Projects and long-term goals',
    steps: [
      plan(
        'projects',
        'Give a goal a home',
        'Open Projects for work that spans several days, like painting a room. A task is one action, like buying brushes.',
      ),
      plan(
        'project',
        'Start a project',
        'Choose New project. Give your goal a name and add a milestone you can recognize, like “Walls ready”.',
        'projects',
      ),
      plan(
        'projectName',
        'Keep the next step clear',
        'Name the project and save it. Open it to manage milestones and link daily activities. Break a linked task into smaller steps.',
        'projectForm',
      ),
      plan(
        'projects',
        'Pick up where you left off',
        'Open a project to find Friction Detective and Mission Ready. Use Memory Bridge to revisit notes and the next unfinished step.',
        undefined,
        'Add project notes, photos or a voice note to remember the paint color. Recording needs microphone permission.',
      ),
      journey(
        'maps',
        'Adventure Map',
        'Open Journal → My Journey → Adventure Map. Choose or create a project. Its milestones become stops along a trail.',
      ),
      plan(
        'archive',
        'Keep completed projects',
        'Archive finished work from its project. Use Archive in Projects to find it later and revisit its history.',
        'projects',
      ),
    ],
  },
  {
    id: 'journal',
    name: 'Journaling, memories and reflection',
    steps: [
      journal(
        'dump',
        'Capture a thought',
        'Open Brain Dump to catch a thought like “Ask about the keys”. Use Review text in Talk It Out for groceries or an opt-in food entry. Journal also has Food Journal.',
      ),
      journal(
        'add',
        'Keep a memory',
        'Choose New entry. Write a note, attach a photo or record your voice, then save. Entries stay in this browser. Back them up privately.',
      ),
      journal(
        'reflect',
        'Look back gently',
        'Open Weekly reflection to review the week and write about something that helped. Enable Insights in Settings if hidden.',
      ),
      journal(
        'journey',
        'Open My Journey',
        'Choose My Journey to collect memories and keep small accomplishments close.',
      ),
      journey(
        'wins',
        'Little Wins Vault',
        'Save a small victory like making a difficult call. Add a photo when you want to remember the moment.',
      ),
      life(
        'letters',
        'Future Me',
        'From Today → Quick actions → My Life, choose Future Me. Write a letter and choose when to open it.',
      ),
      journey(
        'chapters',
        'Your Life in Chapters',
        'In My Journey, create a chapter for a move or a new job. Select memories to bring together and review them before sharing.',
      ),
    ],
  },
  {
    id: 'growth',
    name: 'Personal growth and life balance',
    steps: [
      today(
        'energy',
        'Check in with yourself',
        'Choose how much energy you have today to see fitting activities. Hide this card in Settings → Make ADHD Yours → Today Dashboard.',
      ),
      today(
        'life',
        'Open My Life',
        'From Quick actions, choose My Life to explore intentions, experiments, routines and people.',
        'actions',
      ),
      life(
        'compass',
        'Life Compass',
        'Create an area like Health and Fitness. Set an intention and connect relevant activities to see where your time goes.',
      ),
      insight(
        'garden',
        'Life Balance Garden',
        'Open the garden in Insights. Recorded time helps it grow. A planned walk alone won’t count, and missed days carry no penalty.',
      ),
      life(
        'lab',
        'Habit Laboratory',
        'Try a small experiment like a flexible lunch break. Record observations, then decide whether to keep it.',
      ),
      life(
        'routines',
        'Routine Builder',
        'Turn a helpful experiment into a routine like packing lunch by adding its steps. Choose a short version on busy days or follow the full routine.',
      ),
      journal(
        'playbook',
        'My Personal Playbook',
        'Save a strategy that helped, like laying out walking shoes. Return to reflect on what worked.',
      ),
      journey(
        'manual',
        'My Personal Operating Manual',
        'Open My Journey and add a section about how you work best. Use a saved strategy to describe the support you prefer.',
      ),
    ],
  },
  {
    id: 'people',
    name: 'Relationships and everyday life',
    steps: [
      life(
        'people',
        'Connection Keeper',
        'Open My Life → Connection Keeper. Add someone yourself and record a birthday or an important date. No contacts or messages are read.',
      ),
      life(
        'people',
        'Keep in touch privately',
        'Choose a follow-up date and optional reminders. You decide when to reach out. The app never contacts another person for you.',
      ),
      life(
        'compass',
        'Make time for people',
        'Add Family and Relationships in Life Compass. Plan a shared lunch in Planner and connect it to that area.',
      ),
    ],
  },
  {
    id: 'insights',
    name: 'Insights and progress',
    steps: [
      insight(
        'range',
        'Look back at your week',
        'Choose 7 days and an ending date. Compare daily rhythms and completed activities. Try a longer range to see changes.',
      ),
      insight(
        'logged',
        'Planned time and logged time',
        'Compare your schedule with recorded sessions. A planned hour with 20 minutes tracked contributes 20 minutes of logged time.',
      ),
      insight(
        'category',
        'Notice patterns',
        'Review time by category and project time for linked work. Open My Life → Life Compass to revisit personal goals alongside these patterns.',
      ),
    ],
  },
  {
    id: 'settings',
    name: 'Personalization, privacy and backups',
    steps: [
      settings(
        'Auto',
        'Make it yours',
        'Choose Light or Dark, or set Auto to switch at your chosen morning and evening times. Try larger text and reduced motion for comfort.',
      ),
      settings(
        'categories',
        'Choose your categories',
        'Add a category such as Study. Pick it on activities to group related time in Insights.',
      ),
      settings(
        'reminders',
        'Choose when to be reminded',
        'Review permissions, quiet times and privacy options. A closed browser or locked phone may delay reminders. Check the bell when you return.',
      ),
      settings(
        'export',
        'Protect your information',
        'Choose Export backup and keep the file private. It can include unencrypted meals, photos and moods. Local storage does not sync across devices.',
        undefined,
        'Safari and a Home Screen app can have separate libraries. Check both and back up each before making changes.',
      ),
      settings(
        'backup',
        'Restore with care',
        'Check The Safety Net before switching devices. Use Import backup and review the summary. Replace my data replaces this library. Export it first and only proceed if you mean to replace it.',
      ),
      settings(
        'phone',
        'Take your day offline',
        'Load the app online first so it can cache its files. Reopen it in the same place offline. Keep backups in case the browser removes local data.',
      ),
      settings(
        'news',
        'Come back anytime',
        'Open What’s New to try a feature. Show Me Around stays in the main menu, so you can repeat a chapter whenever you like.',
      ),
    ],
  },
  {
    id: 'proactive',
    name: 'The Proactive Companion',
    steps: [
      today(
        'stuck',
        'Friction Detective',
        'In Quick actions, choose Help Me Get Unstuck. Pick a task and a reason. Try a suggestion or save it for your obstacle history.',
        'actions',
        'Choose supplies to add pasta sauce to a list started in Talk It Out. Return to history to edit, resolve or delete a saved obstacle.',
      ),
      plan(
        'whatif',
        'What-If Machine',
        'In Planner, choose an activity or outing. Adjust the earliest start and compare times and free minutes. Open Protected time to see conflicts.',
        undefined,
        'Review one time. Apply schedule moves only your selection. Keep original schedule cancels. Undo is available immediately after applying.',
      ),
      plan(
        'ready',
        'Mission Ready',
        'Pick a timed activity. Add an appointment template. Edit steps to set minutes, enter travel and a buffer, then save. Check each item and save again.',
        undefined,
        'Ready to go shows when to begin. Turn on a preparation reminder if you use app reminders. Check your outing for supplies.',
      ),
      settings(
        'safety',
        'The Safety Net',
        'Open Privacy & backups. Check for pending saves or errors. Export a complete backup and verify it in Files. Import only after reviewing the replacement warning.',
        undefined,
        'Connected Shopping reports separately from local saves. Check the original app and drafts before clearing anything. Practice cannot download private files.',
      ),
    ],
  },
  {
    id: 'connected',
    name: 'From Obstacle to Progress',
    steps: [
      plan(
        'stuck',
        '1 · What’s missing for dinner?',
        'Tap Help Me Get Unstuck. Select “I need supplies or materials” and type “Pasta sauce” under Missing item.',
        'dinner',
        'For your own plans, choose your project instead of Make spaghetti. You can also open Today → Quick actions → Help Me Get Unstuck and choose a project there.',
      ),
      plan(
        'supply',
        '2 · Add sauce to your grocery list',
        'Below Missing item, choose Grocery trip and Grocery store. Tap Add to Shopping List, then Save item. Sauce also goes on your dinner checklist.',
        'dinner',
        'No trip yet? Choose Create a new outing. Save your grocery store, then come back to add the sauce.',
      ),
      plan(
        'whatif',
        '3 · When can you shop?',
        'Tap What-If Machine. Pick a time before dinner at 6 pm, tap Review, then Apply schedule.',
        'dinner',
        'Saving a list doesn’t put it on your calendar. Choose Keep original schedule to leave your plans alone.',
      ),
      plan(
        'checkReady',
        '4 · Back in the kitchen',
        'Now that you’re home, check off Pasta sauce and Get out a pot. Scroll down and tap Save checklist.',
        'dinner',
        'Buying the sauce and having it ready in the kitchen are separate checks. Tick the dinner list when you have it in hand.',
      ),
      plan(
        'resumeDinner',
        '5 · Start cooking',
        'Tap Pick Up Where You Left Off. Memory Bridge shows you already measured the pasta. Under Remaining steps, you’ll see Boil the water.',
        'dinner',
        'Memory Bridge uses saved milestones, notes and linked activity history. Open attached media when available.',
      ),
    ],
  },

  {
    id: 'everyday',
    name: 'The Everyday Companion',
    steps: [
      today(
        'talk',
        'Talk It Out',
        'Open Quick actions and choose Talk It Out. For meal ideas enable Voice food suggestions in Nourish settings. Practice uses a sample, with no microphone.',
        'actions',
      ),
      today(
        'transcript',
        'Start with a thought',
        'Type or use keyboard dictation. For speech, tap Speak, check the processing notice and allow or deny microphone access. Keep the screen on. If interrupted, check the draft status and tap Speak to continue.',
        'talk7',
        'If speech is unavailable, typing still works offline. Voice notes save audio only. Reopen Talk It Out to recover your draft.',
      ),
      today(
        'organize',
        'Find the separate actions',
        'Tap Organize My Thoughts. Look for a call in Planner and apples on a shopping list. Nothing enters your plan until you approve it.',
        'talk7',
      ),
      today(
        'proposal',
        'Check the suggestions',
        'Change Save as or edit the details. Confirm missing times and choose a store. Preparation adds a Mission Ready step. Obstacle goes to Friction Detective.',
        'review7',
      ),
      today(
        'approve',
        'Choose what to save',
        'Save one item or confirm the plan. Find calls in Planner and groceries in Smart Errand Bundling → Saved outings. Practice saves nothing to your library.',
        'review7',
      ),
      today(
        'glance',
        'Always in View',
        'In Quick actions choose At a Glance to return to your day. Talk It Out keeps your timer in place.',
        'actions',
      ),
      today(
        'current7',
        'Read your countdown',
        'Here the reading timer is paused. Tap Resume focus to continue. When you return, running timers use elapsed time.',
        'view7',
      ),
      today(
        'next7',
        'What comes next?',
        'Call Sam appears under Up next. The appointment below shows just its time. Quick actions let you capture another thought.',
        'view7',
      ),
      today(
        'view-startup',
        'Choose your opening screen',
        'Enable this to start here. Today is the default. Bookmark #glance or try a long press on supported installed app icons. Web apps lack native Lock Screen widgets.',
        'privacy7',
      ),
      today(
        'view-names',
        'Keep details private',
        'Names and notes start hidden. Choose which details to reveal and switch to Compact focus for a smaller display.',
        'privacy7',
      ),
      today(
        'back7',
        'Back to your schedule',
        'Return to Today for the full timeline. The same timer follows you.',
        'view7',
      ),
    ],
  },
]
if(iphone)chapters.push({id:'iphone',name:'Using ADHD on Your iPhone',steps:[
 settings('permissions','Your own iPhone library','This app works offline with its own data. Your Safari library stays separate. The gold outline opens safe practice.'),
 settings('nativeAlerts','Enable iPhone reminders','Tap Enable and review the iOS prompt in Settings. Generic previews hide names. Lock Screen alerts depend on iOS. Reopen regularly to refresh the schedule.'),
 plan('newTrip','Plan a shopping trip','In Planner open Smart Errand Bundling and start a trip. Practice uses a sample list.','shops'),
 plan('store','Add the destination','Add a store and your shopping list. A name alone cannot identify a location.','tripForm'),
 plan('saveTrip','Save the trip first','Save the outing. Open it in Saved outings to choose a specific stop.','tripForm'),
 plan('location-demo0','Find the right stop','Open Use My Location at the saved stop. Permission is requested only when you ask for a reading.','list'),
 plan('locate','Verify your location','While at the store tap Use My Location. Check the coordinates and accuracy. This example never requests a fix.','appleStop'),
 plan('radius','Check the radius','Choose an area large enough for your location accuracy. Alerts may be late or missed.','appleStop'),
 plan('arrival','Remind Me When I Arrive','Enable this for the stop. Allow Precise Location and notifications first. Leave it off to keep a written list.','appleStop'),
 plan('savePoint','Confirm the destination','Save only after checking the point. Tap a delivered arrival notification to open its shopping list. Re-entry can alert again.','appleStop'),
 settings('arrivalSwitch','Pause arrivals','Disable this switch to pause all regions. Quiet hours also pause them. Review saved locations here to remove one.'),
 settings('openSettings','Review permission','Check notification and location access in iPhone Settings. Microphone access is optional for recordings.'),
 today('talk','Talk It Out','Type or use keyboard dictation. Review suggestions before saving. Name each store after the items you need.','actions'),
 today('glance','Always in View','At a Glance uses your saved timer and catches up when you reopen.','actions'),
 settings('export','Protect your plans','Export a private backup to Files and check it is there. Restore replaces this app’s library. There is no automatic sync.')
]})
export const appleSearch: Record<string,string> = {
 homeWidget:'how do i add a widget? how can i see my next appointment without opening the app? home screen lock screen',
 liveFocus:'can i see my timer on my lock screen? dynamic island live activities',
 shortcuts:'how do i use siri with adhd? shortcuts',
 onDevice:"why isn't apple intelligence available? ai offline help me break this down explain my schedule",
 appLock:'how do i turn on face id? private access passcode',
 nativeAlerts:'where are my notifications? reminders',
}
if(iphone)chapters.push({id:'premium',name:'Make the Most of Your iPhone',steps:[
 settings('homeWidget','Add Direction','In iPhone Features & Permissions, check shared storage first. If available, turn on sharing. Hold the Home Screen, choose Edit → Add Widget and search for Direction.'),
 settings('homeWidget','Choose a size','Small shows what comes next. Medium adds your appointment. Large includes links. Tap a widget to open At a Glance. Reopen the app if a summary gets old.'),
 settings('homeWidget','Keep your Lock Screen private','Hold the Lock Screen, choose Customize and add a Direction widget if offered. Choose times only to hide the task count. Updates follow iOS refresh limits.'),
 settings('liveFocus','Follow a focus session','If Live Activities are available, enable them here. Start focus in the app. Look for the countdown when you lock your iPhone.'),
 settings('liveFocus','Dynamic Island','Compatible phones also show the timer at the top. Touch and hold to expand it. Other phones can use the Lock Screen or At a Glance.'),
 settings('shortcuts','Try Siri','Find All Days Have Direction in Shortcuts. Choose Add a task, Start focus or Add Shopping Item in the native preview. Check the details in the app and confirm.'),
 settings('onDevice','Get help organizing','If Apple Intelligence is available, type a note in Talk It Out and choose Suggest steps on device. Review as tasks, edit and approve only what you want.'),
 settings('onDevice','Keep control of suggestions','Support depends on hardware, language, model download and Apple Intelligence settings. Only the selected input goes to the on-device model. Organize My Thoughts also works without it.'),
 settings('appLock','Private Access','Choose Enable planner lock. Confirm with Face ID, Touch ID or passcode if available. Return from another app to unlock. Hide widget and notification details separately.'),
 settings('openSettings','Review permissions','Open iPhone Settings to change access. You can continue using your planner if you decline.'),
 settings('nativeAlerts','Remember your plans','Enable iPhone reminders if you want alerts while the app is closed. Check iOS notification settings if alerts are missing.'),
 settings('arrivalSwitch','Remember a shopping list','Save an outing first. At the right store, verify one reading with Use My Location. Confirm your radius and choose Remind Me When I Arrive. Precise access is required.'),
 settings('export','Keep a private copy','Export a backup and select Save to Files. Confirm it is there. Keep your file safe, especially if it contains private media or locations.'),
 settings('permissions','Use your library offline','Your iPhone has its own local records. Safari is separate. Review save status in The Safety Net before switching devices.')
]}, {id:'siri',name:'From Siri to Your Lock Screen',steps:[
 settings('shortcuts','Practice with a shortcut','This is a guided example. In Shortcuts, choose Start focus in All Days Have Direction and enter 25 minutes. No real session starts in practice.'),
 focus('focusTime','Review the length','The shortcut opens Quick focus. Confirm 25 minutes and tap Start focus. If a session is already running, review it first.','timer'),
 settings('liveFocus','Follow your timer','With Live Activities enabled before starting, lock the phone. Check the timer on the Lock Screen. If unsupported, use At a Glance.'),
 settings('liveFocus','Check the countdown','On phones with Dynamic Island, hold the timer to expand it. Elsewhere use the Lock Screen. Time comes from your saved session.'),
 today('glance','Come back','Tap the Live Activity to return to Focus, or open Today → Quick actions → At a Glance to check progress.','actions'),
 focus('focus','Finish your session','In your own session choose Finish in Focus and save your check-in. Quick focus here opens a safe example.'),
 settings('liveFocus','Check that it ended','After saving, verify the Live Activity is gone. Reopen the app to refresh if needed. Leave this switch on for your next session.')
]})
const connections: Record<string, string> = {
  welcome: 'Quick actions also opens Talk It Out and At a Glance.',
  planning: 'Use Talk It Out in Planner to review several tasks together.',
  shopping: 'Talk It Out can group groceries by store before you save.',
  journal: 'Open Talk It Out from Brain Dump to organize your thoughts.',
  focus: 'At a Glance shares this timer, including pauses.',
  proactive: 'Choose Preparation or Obstacle in Talk It Out to link a checklist or difficulty.',
  settings:
    'Backups include private Talk It Out drafts. Settings → Always in View controls visible details.',
}
for (const c of chapters)
  if (connections[c.id])
    c.steps[0].more = [c.steps[0].more, connections[c.id]].filter(Boolean).join(' ')
export const search8:Record<string,string>={
 'check-product01':'How do I check off groceries? shopping checklist',
 pins8:'Where are my favorite tools? My Favorites',
 return8:"I haven't used the app in a while. Help me restart my day.",
 feedback8:'How do I report a bug? Report a Problem',
 calendar8:'Connect Apple Calendar.',
 sync8:'Why are my tasks not syncing? How do I use ADHD on multiple devices?',
 safety:'Did my changes save? Safety Net'
}
const polished=[
 plan('reopen','Open your store lists','In Planner → Smart Errand Bundling, choose a saved trip. Find Walmart and its checklist. Each practice step uses a fresh example.','shops'),
 plan('check-product01','Check off groceries','Tap Paper towels. The checkmark and line through the name show it’s collected. Tap again to undo. Voice edits use this same list. In a real trip, wait for Saved successfully, then reopen it in Saved outings.','list'),
 settings('pins8','Choose My Favorites','In Settings → Help & Support, open My Favorites. Remove a tool with ×, pin Nourish or another tool and use the arrows to reorder. Save, then tap a shortcut on Today. Show Me Around still lists all tools.'),
 settings('return8','Come back gently','After three days away, review what still matters. Open an earlier task to reschedule it, or choose a lighter plan and pick two priorities. Dismiss or continue normally to leave the plan alone.'),
 settings('feedback8','Report a Problem','Choose a category, describe what happened and check the preview. Technical details are optional. Copy, save or share only when ready. Practice stays private.'),
 settings('calendar8','Read-only Apple Calendar',iphone?'Choose Connect Apple Calendar and allow full access to read events. Select calendars. Busy times appear in Planner. Disconnect here or deny access to keep planning locally.':'The native iPhone build can request full calendar access to read selected calendars. Busy times appear in Planner. Deny access or disconnect to plan locally. On the web use calendar export.'),
 settings('sync8','Understand Sync & Devices','Saves stay on this device. Voice Assistants & Connections explains optional shopping sync. Service setup is pending. Back up both libraries before importing. Import replaces the destination, so keep both copies if changes differ.'),
 settings('safety','Check the last save','In Settings → Privacy & backups, open The Safety Net. Wait for pending writes. If a warning appears, keep the page open and export a copy before reloading.'),
 settings('phone','Check your iPhone setup',iphone?'Use iPhone Features & Permissions to review access. Verify delivery on your own device. Simulator checks cannot confirm arrivals or Lock Screen behavior.':'Safari and the native iPhone app have separate libraries. Reopen the same browser or Home Screen icon. Export a backup before switching. Physical iPhone checks are pending.')
]
chapters.push({id:'polished',name:'Stage 8 — The Polished Companion',steps:polished},
{id:'own',name:'Make ADHD Your Own',steps:[
 settings('pins8','Pin your shopping shortcut','In My Favorites, keep Smart Errand Bundling and move it up. Save favorites. In your own library, open it from Today and choose a saved trip.'),
 plan('check-product01','Pick up the groceries','Check Paper towels at Walmart. In your real trip, wait for the save confirmation before leaving for the next stop.','list'),
 plan('Week','Check the time you have','Choose Week in Planner. Review the next fixed commitment before planning another stop. On connected iPhones, selected Apple appointments can also block time.'),
 settings('return8','Return to a lighter day','After time away, open Gentle Comeback. Review the earlier example task. Choose Make a lighter plan to see options for today.'),
 plan('whatif','Find time for one stop','Use What-If Machine to compare openings for a 20-minute stop. Review the result before changing your own day.'),
 settings('safety','Leave with a saved plan','In The Safety Net, check for local save warnings. For a move to another device, verify the backup in Files. Practice leaves your plans unchanged.')
]})

export const search9:Record<string,string>={
 voice9:'voice command guide. voice assistants & connections. shopping help',
 siri9:'use siri with my shopping list. tell my phone to add milk. remove an item by voice. mark groceries purchased by voice.',
 alexa9:"connect alexa. add groceries using alexa. read my grocery list aloud. why didn't my alexa item appear?",
 connected9:'connect my shopping lists. account linking. waiting to sync. disconnect alexa',
 groceries9:'how do i organize my grocery list? smarter talk it out. groceries. voice dictation.',
 errands9:'move groceries to another store. create a shopping trip by voice. voice-powered errands. from kitchen to shopping trip.'
}
chapters.push({id:'voice',name:'Stage 9 — Voice Everywhere',steps:[
 settings('voice9','One shopping list','In Settings → Voice Assistants & Connections, check what works here. Talk It Out works with text. The shortcuts and Alexa guides explain separate setup.'),
 settings('groceries9','Capture groceries','In Planner → Talk It Out, type groceries or use keyboard dictation. Locking the screen may interrupt speech. Check the last words before continuing. Practice uses text only.'),
 settings('groceries9','Separate the items','Choose Organize My Thoughts. Check the four names against Original text. You can fix a quantity or remove a suggestion.'),
 settings('groceries9','Choose a store','Organize the example. Type Walmart for dog food and paper towels, then Big Y for milk and eggs. Use Unsorted if you are unsure.'),
 settings('groceries9','Review before saving','Check the preview by store. Pick a saved trip or use the same date and new trip name. Confirm only once. Practice changes are discarded.'),
 settings('siri9','Find Siri shortcuts','Native iPhone preview only. In Shortcuts, search for All Days Have Direction and choose Add Shopping Item. Give your shortcut a name.'),
 settings('siri9','Review a shortcut','On a supported native build, run Mark Item Purchased. Unlock, select the exact trip and item, then confirm. Use Undo Purchased Item to reverse it.'),
 settings('alexa9','Check Alexa availability','Setup preview. The skill is not public. When invited, enable it in Alexa. The website alone cannot connect a speaker.'),
 settings('alexa9','Link one account','When available, sign in through the official linking screen. Use the account you chose in Connected Shopping. Share only approved trips.'),
 settings('alexa9','Ask for milk','Future skill example: “Alexa, ask All Days to add milk to my Big Y list.” Give a trip name if asked. Wait for confirmation.'),
 settings('alexa9','Read and check items','Skill preview: ask what is left, then say “mark milk as purchased”. Names stay quiet unless enabled. Use the list here to check items manually.'),
 settings('errands9','Plan a trip','Open Review shopping list. Choose Create shopping trip, name the trip and add a store. Add another store or move an item using Action.'),
 settings('connected9','Understand sync','Account setup is pending. Once configured, refresh and compare the two copies. Review the result before syncing. Conflicts need your attention.'),
 settings('connected9','Shop offline','Check items locally. Wait for the save message. A local save only covers this device. After reconnecting, refresh the account and review pending changes.'),
 settings('connected9','Disconnect safely','When connected, turn off Alexa access and sync first. Disconnect this device and disable the skill in Alexa. Keep a backup.'),
 settings('voice9','Protect your list','Others near a speaker may hear or change the list. Leave detailed reading off. Use typed input when shopping for something private.')
]}, {id:'kitchen',name:'From Kitchen to Shopping Trip',steps:[
 settings('groceries9','1 · In the kitchen','Try “I need dog food, paper towels, milk, and eggs.” Each practice screen starts fresh. No microphone or real account is used.'),
 settings('groceries9','2 · Find four items','Choose Organize My Thoughts. Compare the four suggestions with what you said.'),
 settings('groceries9','3 · Pair the stores','Give Walmart the dog food and paper towels. Assign milk and eggs to Big Y. Check the shopping preview.'),
 settings('groceries9','4 · Save one outing','Organize, verify the four items and two stores and give the outing a shared name. Confirm the practice plan. Your own lists stay unchanged.'),
 settings('siri9','5 · Remember bread','Shortcut preview. With the native iPhone build you could ask Siri to add bread, then review it. On the web use Talk It Out again.'),
 settings('errands9','6 · Put the stops together','Open Smart Errand Bundling. Review the sample trip with Walmart and Big Y. Edit the order before scheduling.'),
 plan('check-product01','7 · Pick up paper towels','Tap Paper towels at Walmart. The count changes. Tap again to undo.','list'),
 settings('connected9','8 · Check the save','Only a remote confirmation means other authorized devices can retrieve the update. This demo stays local.'),
 plan('reopen','9 · What is left?','Open the saved example. Check the remaining items under both stores. In your library, finish when you are ready.','shops')
]})

export const search10:Record<string,string>={
 Nourish:'track my meals. log breakfast. record a snack. how do i log food?',
 'Optional nutrition':'track calories. hide calories. optional nutrition. protein. carbohydrates. fat.',
 'Food Journal':'edit food entries. duplicate meals. favorite meals.',
 'Mindful Eating':'track hunger. fullness. eating habits.',
 'Meal Scheduling':'plan lunch. set a dinner reminder. repeat meals.',
 'Food & Mood':'track food and mood. record a feeling.',
 'Voice Food Logging':'log food with my voice. talk it out.',
 'Shopping ingredients':'add ingredients to shopping.',
 'Make ADHD Yours':'hide features. restore hidden tools. personalize adhd. show only the tools i use.',
 'Customize Today':'turn off the energy tracker. hide energy check-in. customize today. move dashboard cards.',
 'Suggested Layouts':'change my layout. simple & focused.'
}
const foodLesson=(title:string,copy:string)=>settings('nourish10',title,copy)
const personalLesson=(title:string,copy:string)=>settings('yours10',title,copy)
chapters.push({id:'nourish',name:'Stage 10 — Nourish & Make ADHD Yours',steps:[
 personalLesson('Welcome to Stage 10','Start in Settings. Choose what belongs on Today, or try planning and recording meals. Practice uses a fresh example each time.'),
 foodLesson('Nourish','Open Nourish in Settings. A plan reserves time in Planner. A food entry records what you ate. You can use either one on its own.'),
 foodLesson('Find your meals','Use Quick actions on Today or the Nourish button in Settings. If hidden, choose Restore Nourish and switch it on.'),
 foodLesson('Record breakfast','Choose Quick Add Food, set Breakfast and enter oats. Add another food for fruit, then check the time before saving.'),
 foodLesson('Record a snack','Choose Log a snack. Try an apple. You can leave amounts and personal questions blank.'),
 foodLesson('Food Journal','Open Food Journal. Find a day and choose Edit meal to correct it. Duplicate meal starts a separate entry.'),
 foodLesson('Optional nutrition','Choose Optional nutrition. Turn on only the fields you want. Enter values for the portion you ate. Hide them later without erasing them.'),
 foodLesson('Meal Scheduling','Open Meal Schedule. Pick Lunch and Plan in Planner. Choose a time or leave it flexible. Repeat weekly for regular days.'),
 foodLesson('Gentle reminders','Meal Schedule → Reminder options lets you allow meal or snack alerts. Also enable Reminders in Settings and choose a reminder on a timed meal. Keep the web app open.'),
 foodLesson('Mindful Eating','Choose the questions you want. Select Add check-in on an existing meal or add a new meal. Skip any question.'),
 foodLesson('Food & Mood','Choose before or after prompts. Add an observation to breakfast and save. Use Weekly to review your own words.'),
 foodLesson('Nourish Insights','Choose Weekly Overview. Switch between Daily and Weekly to compare plans with entries. Missing records only mean no entry was saved.'),
 foodLesson('Voice Food Logging','Open Nourish → Voice Food Logging. Type or say “I had oats for breakfast.” Choose Review my words, correct the time and save. Practice uses text only.'),
 foodLesson('Shopping ingredients','Allow ingredient shopping suggestions in Nourish settings. In Food Journal select ingredients, review quantities and choose a trip. Notes and check-ins stay behind.'),
 personalLesson('Make ADHD Yours','Open Settings → Make ADHD Yours. Expand a group to see its switches. Hiding a tool keeps the information you saved.'),
 personalLesson('Hide Energy Check-in','Expand Today Dashboard. Switch off Energy Check-in to make room without deleting your last check-in.'),
 personalLesson('Restore hidden tools','Find the same switch and turn it back on. If its whole group is hidden, restore the group too.'),
 personalLesson('Customize Today','Move Quick focus up, then choose View Today to check the new order. Your current activity stays available.'),
 personalLesson('Move cards','Use Move up or Move down beside a card in Today Dashboard. You can also tab to an arrow and press Enter.'),
 personalLesson('Edit My Favorites','Under Today Dashboard, choose Edit My Favorites. Select your shortcuts, arrange them and save.'),
 personalLesson('Suggested Layouts','Choose Daily Balance to see a preview. Apply layout or Cancel. Undo layout restores your last setup. Choose View Today to see the result.'),
 personalLesson('Restore order','Use Restore recommended order under Today Dashboard for the original arrangement. Visibility stays as you chose it.'),
 personalLesson('Choose your privacy','Expand Wellness & Nourish. Food names on Today are optional. Store exported backups privately because they include meal records.'),
 personalLesson('Finish personalizing','Choose View Today in your own settings to check the result. You can come back whenever your needs change.')
]},{id:'ownDay',name:'Make Your Day Your Own',steps:[
 personalLesson('1 · Clear space','Each step uses a separate practice example. In Today Dashboard, turn off Energy Check-in.'),
 personalLesson('2 · Bring meals into view','In Today Dashboard turn on Nourish on Today.'),
 personalLesson('3 · Move meals up','Press Move up beside Nourish on Today until it is near the top.'),
 foodLesson('4 · Open Nourish','Explore today’s meals. A planned meal and a recorded meal are separate.'),
 foodLesson('5 · Try breakfast','Use Quick Add Food to record toast for Breakfast. Save the example.'),
 foodLesson('6 · Leave room for lunch','Choose Meal Schedule → Lunch → Plan in Planner. Set noon and save.'),
 foodLesson('7 · Note a feeling','Open the example breakfast and add a mood if you like.'),
 foodLesson('8 · Shop for oats','Open Food Journal. Review ingredients for breakfast and choose only oats for your sample trip.'),
 personalLesson('9 · Find shortcuts','Expand Today Dashboard and open Edit My Favorites.'),
 personalLesson('10 · Choose a shortcut','In Edit My Favorites choose Nourish and save. If the list is full remove a shortcut first.'),
 personalLesson('11 · Return to Today','Use View Today to inspect a sample dashboard.'),
 personalLesson('12 · Review your day','Choose View Today. Check where the meal card appears. End practice and use Settings to apply your own choices.')
]})

// Quick Tour uses the real page controls with a separate, disposable library.
export const quick = [
  today('overview', 'Welcome to Your Day',
    'Today shows what’s next. The gold tab shows where to go after the tour. For now, choose Next to follow examples. Your own plans stay unchanged.'),
  today('add', 'Adding Something to Your Day',
    'Choose Add task. Try “Return a library book”, tomorrow, 20 minutes. Add to plan saves it to Planner. In this preview, nothing is saved to your library.'),
  today('quick', 'Help When You Need It',
    'Open Quick actions to find shortcuts in one place. Try the menu to see where to capture a thought or get help starting.'),
  today('decide', 'When You Don’t Know What to Do Next',
    'Open Help Me Decide to see what fits before your next commitment. With ten minutes free, you might pack the book. You choose whether to start.'),
  today('reset', 'When Plans Change',
    'Running late? Reset my day lets you move flexible tasks around fixed appointments. Check Preview, then choose Apply new plan or Close to cancel.'),
  plan('planViews', 'Your Daily & Weekly Plan',
    'Tap Planner to find your tasks. Pick a date, then Day or Week. Tap a task to open it.'),
  plan('add', 'Plan an Activity',
    'Choose Add task, name the library trip and set tomorrow’s date and 20 minutes. Leave Start time blank for anytime. Choose Add to plan, then reopen the task to edit it.'),
  plan('taskType', 'Make Your Plan Work for You',
    'Keep the library trip Flexible. Pick Fixed for a timed appointment. Further down, use Repeat weekly for routines or Break it down to add a step like “Pack the book”.', 'editor'),
  plan('planningTools', 'Planning More Than Tasks',
    'Use Projects for bigger jobs, Smart Errand Bundling to combine stops, or Time budget to check what fits. Meal Schedule sits above the calendar. Explore each in Show Me Around.'),
  focus('focus', 'Getting Started with Focus',
    'Ready to go? Choose Quick focus, type “Return a library book” in Activity, set Minutes to 20 and tap Start focus. Practice won’t start a timer.'),
  focus('sessionControls', 'Pause, Resume or Extend',
    'In this example, Pause changes to Resume for a break. Extend adds time. Stop records the time but leaves the task open. Choose Finish to report how it went.'),
  focus('results', 'Save Your Progress',
    'Finish opens this check-in. Packed the book but didn’t return it? Choose Partially completed. Check the minutes and tap Save progress to record the session in Journal and Insights.'),
  journal('add', 'A Place for Your Thoughts',
    'Choose New entry. Write a note, link an activity for its title if you like, then tap Save note. Photos and supported voice memos stay local with your notes and are included in backups.'),
  journal('dump', 'Capture Thoughts Without Organizing Them First',
    'In Brain Dump, choose Capture thought, write an idea and tap Save thought. Or use Talk It Out to type or speak if supported. Review tasks, notes, groceries or meals before saving.'),
  journal('historyFilters', 'Look Back at What You’ve Done',
    'Choose an activity, then filter by Notes or Sessions to find past entries. Weekly reflection helps you record what worked. An empty list just means there’s nothing to show yet.'),
  insight('summaryCards', 'Understanding Your Progress',
    'Compare Planned time with Time logged from recorded sessions. Activities completed counts finished tasks. Zeroes are normal when you’re just starting.'),
  insight('insightRange', 'Find What Works for You',
    'Choose a range and end date. Compare Time by category with Daily rhythm to see when you got things done. Look for project time or optional Nourish Insights when available.'),
  settings('appearance', 'Your Preferences, Your Experience',
    'Choose Light, Dark or Auto. Try Larger text or Reduce motion for comfort. Check Reminders and Privacy & backups here too. Notifications depend on your device and permission.'),
  settings('yours10', 'Choose What Works for You',
    'Open Make ADHD Yours to hide or restore tools without deleting records. Arrange Today, edit My Favorites or preview Simple & Focused, Daily Balance and Everything in Suggested layouts.'),
  settings('export', 'Keep Your Information Safe',
    'Check The Safety Net. Choose Export backup and keep the unencrypted file private. Web and Home Screen libraries may differ and don’t sync across devices. Import backup can replace this library.',
    undefined, 'Open Show Me Around for help, What’s New and the Complete Guided Tour.'),
]
export const allSteps = chapters.flatMap((c) => c.steps)
export const sections = buildCourse(chapters, iphone)
export const completeSteps: Step[] = sections.flatMap(s => s.steps)
export function route(path: string): Step[] {
  const lesson = chapters.find((c) => c.id === 'everyday')!.steps
  if (path === 'thought') return [0, 1, 2, 4, 5, 7, 10].map((i) => lesson[i])
  if (path === 'talk') return lesson.slice(0, 5)
  if (path === 'glance') return lesson.slice(5)
  return path === 'complete' ? completeSteps : (chapters.find((c) => c.id === path)?.steps ?? quick)
}
export const chapterFor: Record<string, string> = {
  decide: 'welcome',
  bridge: 'projects',
  playbook: 'growth',
  simplify: 'planning',
  waiting: 'focus',
  compass: 'growth',
  letters: 'journal',
  lab: 'growth',
  routines: 'growth',
  people: 'people',
  maps: 'projects',
  errands: 'shopping',
  wins: 'journal',
  manual: 'growth',
  chapters: 'journal',
  auto: 'settings',
}
