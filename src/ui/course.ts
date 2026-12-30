import type { Step } from './chapters'
import type { Page } from './context'

// Individual chapters remain the full catalogue. Only explicit selections enter this course.
export function buildCourse(catalog: { id: string; steps: Step[] }[], native: boolean) {
  function lesson(
    id: string,
    target: string,
    title: string,
    copy: string,
    panel?: Step['panel'],
    practice = false,
  ) {
    return { id, target, title, copy, panel, practice }
  }
  function reuse(chapter: string, target: string, title?: string, copy?: string) {
    const step = catalog.find((c) => c.id === chapter)?.steps.find((s) => s.target === target)
    if (!step) throw Error('Missing lesson ' + chapter + '/' + target)
    return lesson(
      chapter + '.' + target,
      target,
      title ?? step.title,
      copy ?? step.copy,
      step.panel,
      !['export', 'backup', 'reminders', 'phone'].includes(target),
    )
  }
  function section(page: Page, lessons: ReturnType<typeof lesson>[], transition?: string) {
    return {
      page,
      steps: lessons.map((s, i) => ({
        ...s,
        page,
        transition: i === lessons.length - 1 ? transition : undefined,
      })),
    }
  }
  const planning = (target: string) => reuse('planning', target)
  const growth = (target: string) => reuse('growth', target)
  const journal = (target: string) => reuse('journal', target)
  const settings = (target: string) => reuse('settings', target)
  const layout = (title: string) => {
    const s = catalog.find((c) => c.id === 'nourish')!.steps.find((s) => s.title === title)!
    return lesson('layout.' + title, s.target, title, s.copy, undefined, true)
  }
  return [
    section(
      'Today',
      [
        lesson(
          'today',
          'overview',
          'Welcome to Today',
          'The gold outline in the menu shows where to go after the tour. Today brings your plan and shortcuts together. Follow along with Next. All examples are separate from your library.',
        ),
        lesson(
          'current',
          'currentActivity',
          'What’s happening now?',
          'Read the activity name and time on the main card. Start focus begins its timer. If nothing is planned, use Add task instead.',
        ),
        reuse('welcome', 'timeline'),
        lesson(
          'todayAdd',
          'add',
          'Add an activity',
          'Choose Add task. Try “Return a library book”, pick today and enter 20 minutes. Add to plan puts it on your timeline and in Planner.',
          undefined,
          true,
        ),
        reuse(
          'welcome',
          'quick',
          'Find Quick actions',
          'Choose Quick actions for shortcuts like Talk It Out and At a Glance. In practice, Back returns to the last tool and Return to tour brings you here.',
        ),
        reuse('welcome', 'decide'),
        planning('reset'),
        planning('simplify'),
        lesson(
          'fast',
          'fast',
          'Start small',
          'Under Quick focus, choose 5, 15 or 25 minutes. Use the arrow for a different length. Review the timer before starting.',
          undefined,
          true,
        ),
        lesson(
          'favorites',
          'favorites',
          'Keep shortcuts handy',
          'Choose My Favorites to pin tools you use often. Try adding Talk It Out, then save. We’ll practice organizing the shortcuts in Settings.',
          undefined,
          true,
        ),
        reuse(
          'everyday',
          'glance',
          'At a Glance',
          'Open Quick actions → At a Glance to see your current timer and what’s next. Use the gear to limit visible details. Back to Today restores your dashboard.',
        ),
        growth('energy'),
        lesson(
          'comeback',
          'overview',
          'Coming back after time away',
          'If Gentle Comeback appears above your day, review missed activities. Keep, move or dismiss them individually. You can also open it from Settings → Help & Support.',
        ),
        reuse('focus', 'rescue'),
        reuse('focus', 'momentum'),
        reuse('focus', 'waiting'),
        reuse('proactive', 'stuck'),
        growth('life'),
        growth('compass'),
        growth('lab'),
        growth('routines'),
        reuse('people', 'people'),
        journal('letters'),
      ],
      'Now that you know how to manage today, let’s plan the days ahead.',
    ),
    section(
      'Planner',
      [
        lesson(
          'planner',
          'planViews',
          'Meet your planner',
          'Tasks you add on Today appear here too. The calendar shows the selected date. Use the arrows to move through your plan.',
        ),
        reuse(
          'planning',
          'Week',
          'Day or Week?',
          'Choose Day for a single timeline or Week to compare days. Tap a date to look closer.',
        ),
        lesson(
          'date',
          'chooseDate',
          'Find a date',
          'Choose a date in the date field. The Today button beside it brings the calendar back to today without leaving Planner.',
        ),
        planning('add'),
        planning('task'),
        lesson(
          'edit',
          'planViews',
          'Change an activity',
          'Select its date, open the activity and choose Edit. For a repeating task, check whether you’re changing one occurrence or the series before saving.',
        ),
        planning('Fixed'),
        lesson(
          'repeat',
          'repeat',
          'Repeat a regular task',
          'Turn on Repeat weekly and select the weekdays you need. For a weekly library trip, choose just one day.',
          'editor',
          true,
        ),
        planning('minutes'),
        planning('priority'),
        planning('steps'),
        planning('submitTask'),
        reuse('planning', 'budget', 'Leave room in your day'),
        reuse('projects', 'projects'),
        reuse('projects', 'project'),
        reuse('projects', 'projectName'),
        lesson(
          'milestones',
          'milestones',
          'Mark progress with milestones',
          'Choose Add milestone and describe a result like “Walls ready”. Save the project. Open it again to mark milestones complete or link tasks.',
          'projectForm',
          true,
        ),
        reuse('projects', 'archive'),
        lesson(
          'assistant',
          'planViews',
          'When plans change',
          'Find the day you need to adjust. For today, Reset my day on Today offers Smart schedule assistant suggestions. Review the proposed times before applying changes.',
        ),
        reuse('proactive', 'whatif'),
        reuse('proactive', 'ready'),
        ...[
          'errands',
          'newTrip',
          'Outing name',
          'store',
          'line0',
          'line1',
          'saveTrip',
          'savedTrips',
          'reopen',
          'check-product01',
          'editLists',
        ].map((k) => reuse('shopping', k)),
        lesson(
          'mealPlan',
          'mealPlan',
          'Make time for a meal',
          'Choose Meal Schedule to plan lunch. Choose the day and time before saving. This reserves time. Record what you ate separately in Food Journal.',
          undefined,
          true,
        ),
      ],
      'Now that your activities are organized, let’s see how Focus helps you get started.',
    ),
    section(
      'Focus',
      [
        lesson(
          'focusIntro',
          'focus',
          'One thing at a time',
          'Focus tracks time spent on one activity. Quick focus is for an independent timer. Starting from an activity credits the time to that activity.',
        ),
        reuse(
          'focus',
          'focus',
          'Set up Quick focus',
          'Choose Quick focus and give the session a name, like “Pack the library book”.',
        ),
        lesson(
          'choose',
          'chooseActivity',
          'Work on a planned activity',
          'Under Choose an activity, select an item and start focus from its details. If the list is empty, add a task or use Quick focus.',
        ),
        reuse('focus', 'focusTime'),
        lesson(
          'begin',
          'beginFocus',
          'Start the countdown',
          'Check the minutes and choose Start focus. You can return to Focus to check the countdown. Practice leaves your real timer alone.',
          'timer',
          true,
        ),
        lesson(
          'pause',
          'pauseFocus',
          'Pause for an interruption',
          'Tap Pause to hold the remaining time while you answer a call.',
        ),
        lesson(
          'resume',
          'resumeFocus',
          'Pick up again',
          'Pause changes to Resume. Choose Resume to continue the same session.',
        ),
        lesson(
          'extend',
          'extendFocus',
          'Need a little longer?',
          'Choose Extend and pick the extra minutes you need. Adding time resumes the countdown.',
        ),
        lesson(
          'finish',
          'finishFocus',
          'Finish or stop?',
          'Choose Finish to review the outcome. Stop records your time and leaves the activity open.',
        ),
        lesson(
          'result',
          'results',
          'Record the outcome',
          'Choose how much you finished, check the minutes and choose Save progress. Partially completed lets you come back to unfinished work.',
        ),
        reuse('focus', 'rooms'),
        reuse('focus', 'body'),
        lesson(
          'assists',
          'focus',
          'If starting feels hard',
          'From Today → Quick actions, Focus Rescue helps you find your place. For momentum, try Just Two Minutes. Start with one small action, then decide whether to continue.',
        ),
        lesson(
          'breaks',
          'focusTime',
          'Check in and take breaks',
          'Use Settings to choose optional interval check-ins. Between tasks, start a short Quick focus named Take a break or use your transition routine.',
          'timer',
          true,
        ),
      ],
      'When a session ends, ADHD can keep a record of your progress. Let’s find those records and your notes.',
    ),
    section(
      'Journal',
      [
        lesson(
          'journal',
          'historyFilters',
          'Your notes and sessions',
          'Journal brings your notes and recorded sessions together. All activities shows the full list. An empty journal is normal when you’re starting.',
        ),
        reuse(
          'journal',
          'add',
          'Create a new entry',
          'Choose New entry. Keep it as a general note or link it to an activity so you can find it later.',
        ),
        lesson(
          'write',
          'noteText',
          'Write and save',
          'Try “Put the library book by the door.” Choose Save note. Practice uses a separate example.',
          'note',
          true,
        ),
        lesson(
          'editNote',
          'editNote',
          'Correct a note',
          'Choose the pencil next to a saved note, change the text and save again.',
        ),
        lesson(
          'media',
          'noteMedia',
          'Keep a photo or voice memo',
          'In New entry, choose Photo or use voice recording when supported. Review attachments before saving. This example won’t request access.',
          'note',
        ),
        journal('dump'),
        lesson(
          'capture',
          'talk',
          'Talk It Out',
          'Open Brain Dump and choose Talk It Out. It’s the same tool available from Today and Planner. Type a thought or choose Speak if available.',
          'inbox',
          true,
        ),
        ...['transcript', 'organize', 'proposal', 'approve'].map((k) => reuse('everyday', k)),
        lesson(
          'find',
          'historyFilters',
          'Find an earlier note',
          'Pick an activity, then choose Notes. Return both filters to All to see everything.',
        ),
        lesson(
          'history',
          'entryType',
          'Find focus history',
          'Choose Sessions to see recorded time and outcomes. If nothing appears, check the activity filter and whether you saved a session.',
        ),
        journal('reflect'),
        lesson(
          'bridge',
          'historyFilters',
          'Reconnect with a project',
          'Filter by activity to reread notes. For a project, Planner → Projects → open the project → Pick Up Where You Left Off opens Memory Bridge with recent context.',
        ),
        journal('journey'),
        reuse('projects', 'maps'),
        journal('wins'),
        journal('chapters'),
        growth('playbook'),
        growth('manual'),
        lesson(
          'food',
          'foodJournal',
          'Record a meal',
          'Choose Food Journal to review and edit your meals. For voice logging, mood and nutrition, try the dedicated Nourish chapter in Show Me Around.',
          undefined,
          true,
        ),
      ],
      'Now that you know where your notes and activities are kept, let’s review your progress.',
    ),
    section(
      'Insights',
      [
        lesson(
          'insights',
          'summaryCards',
          'Read your progress',
          'These are example numbers. Your own totals come from your schedule and saved sessions. A zero can simply mean nothing has been recorded yet.',
        ),
        reuse('insights', 'range'),
        reuse('insights', 'logged'),
        lesson(
          'completed',
          'completedCount',
          'What counts as complete?',
          'Activities completed compares finished activities with the number planned. Logging part of a task does not make it complete.',
        ),
        reuse(
          'insights',
          'category',
          'Time by category',
          'Find a category and compare the recorded minutes. Use the same category on related tasks to group their time.',
        ),
        lesson(
          'rhythm',
          'dailyRhythm',
          'Read Daily rhythm',
          'Compare days with more or less recorded time. Consider when routines felt manageable. These patterns are not a medical assessment.',
        ),
        lesson(
          'projectTime',
          'projectTime',
          'Project time',
          'Linked sessions contribute to project totals. A shared task can appear in two projects while counting only once overall.',
        ),
        lesson(
          'compare',
          'compareWeek',
          'Compare two weeks',
          'With 7 days selected, open Compare with the previous seven days. Check how many days have records before comparing totals.',
        ),
        growth('garden'),
        lesson(
          'mealSummary',
          'mealSummary',
          'Optional Nourish Insights',
          'Open Nourish Insights to compare planned meals with entries. Switch between Daily and Weekly. A missing entry doesn’t mean a missed meal.',
          undefined,
          true,
        ),
      ],
      'You’ve explored the main tools. Now let’s customize ADHD and protect your information.',
    ),
    section('Settings', [
      lesson(
        'settings',
        'personalize',
        'Make the app comfortable',
        'Start with Personalize. You can adjust the way ADHD looks, choose tools and protect your data. Practice never changes your preferences.',
      ),
      settings('Auto'),
      lesson(
        'access',
        'largeText',
        'Adjust text and motion',
        'Turn on Larger text for easier reading. Reduce motion limits animations. These preferences can be changed at any time.',
      ),
      settings('reminders'),
      settings('categories'),
      layout('Make ADHD Yours'),
      layout('Hide Energy Check-in'),
      layout('Restore hidden tools'),
      layout('Customize Today'),
      layout('Move cards'),
      reuse('polished', 'pins8'),
      layout('Suggested Layouts'),
      layout('Choose your privacy'),
      reuse('proactive', 'safety'),
      settings('export'),
      settings('backup'),
      settings('phone'),
      reuse(
        'voice',
        'voice9',
        'Voice and connections',
        'Open Voice command guide for supported commands. Practice with typed words first. Review any proposed items and stores.',
      ),
      reuse(
        'voice',
        'connected9',
        'Connected Shopping',
        'Check whether a service is configured before linking an account. Local lists work without a connection. Review access before sharing.',
      ),
      reuse(
        'voice',
        'alexa9',
        'Alexa availability',
        'The Alexa skill is not publicly active. Read the setup requirements here. Use Talk It Out to prepare a shopping list now.',
      ),
      reuse(
        'voice',
        'siri9',
        'Siri and Shortcuts',
        'Shopping shortcuts need the native iPhone app and supported setup. The website cannot install a native shortcut. Review proposed changes in the app.',
      ),
      reuse('polished', 'calendar8'),
      lesson(
        'device',
        'phone',
        'iPhone features and permissions',
        native
          ? 'Review notification and arrival permissions. Widgets, Live Activities, Private Access and Apple Intelligence depend on device support. Explore the iPhone chapter for setup.'
          : 'A Home Screen web shortcut is still the website. Native reminders, widgets, Live Activities, Face ID and Apple Intelligence require a compatible signed iPhone app. See Show Me Around → iPhone setup.',
      ),
      reuse('polished', 'feedback8'),
      settings('news'),
    ]),
  ]
}

// Frozen destinations for each pre-course index, including the optional native block.
// Repeated or multi-page examples resume at the corresponding tool in the course.
const legacy = [
  'welcome.quick welcome.timeline welcome.decide',
  'planning.Week planning.add planning.task planning.Fixed planning.minutes planning.priority planning.steps planning.submitTask planning.budget planning.reset planning.simplify',
  'shopping.errands shopping.newTrip shopping.Outing_name shopping.store shopping.line0 shopping.line1 shopping.saveTrip shopping.savedTrips shopping.reopen shopping.check-product01 shopping.editLists',
  'focus.focus focus.focusTime focus.rooms focus.body focus.rescue focus.momentum focus.waiting',
  'projects.projects projects.project projects.projectName bridge projects.maps projects.archive',
  'journal.dump journal.add journal.reflect journal.journey journal.wins journal.letters journal.chapters',
  'growth.energy growth.life growth.compass growth.garden growth.lab growth.routines growth.playbook growth.manual',
  'people.people people.people growth.compass',
  'insights.range insights.logged insights.category',
  'settings.Auto settings.categories settings.reminders settings.export settings.backup settings.phone settings.news',
  'proactive.stuck proactive.whatif proactive.ready proactive.safety',
  'proactive.stuck shopping.line0 proactive.whatif proactive.ready bridge',
  'capture everyday.transcript everyday.organize everyday.proposal everyday.approve everyday.glance current everyday.glance settings settings everyday.glance',
]
const apple = [
  'device settings.reminders shopping.newTrip shopping.store shopping.saveTrip device device device device device device device capture everyday.glance settings.export',
  'device device device device device voice.siri9 device device device device settings.reminders device settings.export device',
  'voice.siri9 focus.focusTime device device everyday.glance finish device',
]
const later = [
  'shopping.reopen shopping.check-product01 polished.pins8 comeback polished.feedback8 polished.calendar8 settings.phone proactive.safety device',
  'polished.pins8 shopping.check-product01 planning.Week comeback proactive.whatif proactive.safety',
  'voice.voice9 capture everyday.organize everyday.proposal everyday.approve voice.siri9 voice.siri9 voice.alexa9 voice.alexa9 voice.alexa9 voice.alexa9 shopping.errands voice.connected9 voice.connected9 voice.connected9 voice.voice9',
  'capture everyday.organize everyday.proposal everyday.approve voice.siri9 shopping.errands shopping.check-product01 voice.connected9 shopping.reopen',
  'layout.Make_ADHD_Yours food food food food food food mealPlan settings.reminders food food mealSummary food shopping.errands layout.Make_ADHD_Yours layout.Hide_Energy_Check-in layout.Restore_hidden_tools layout.Customize_Today layout.Move_cards polished.pins8 layout.Suggested_Layouts layout.Customize_Today layout.Choose_your_privacy layout.Make_ADHD_Yours',
  'layout.Hide_Energy_Check-in layout.Customize_Today layout.Move_cards food food mealPlan food shopping.errands polished.pins8 polished.pins8 today today',
]
export function legacyLesson(index: number, native: boolean) {
  return [...legacy, ...(native ? apple : []), ...later]
    .join(' ')
    .split(' ')
    [index]?.replaceAll('_', ' ')
}
