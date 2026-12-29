# Voice commands

## Stage 10 · Meals

Use Nourish → Voice Food Logging, type or speak, then select Review my words. This uses its own recoverable draft. To use these rules in general Talk It Out too, enable Voice food suggestions under Nourish settings. “I ate a sandwich around noon” proposes a record. “Plan lunch tomorrow at 1 pm” opens a Planner review. Confirm missing or ambiguous information yourself. “Buy eggs at Walmart” follows the shopping flow. No meal command has been added to Alexa or Siri.

## Try now in Talk It Out

Open Planner → Talk It Out. Type, use keyboard dictation, or choose Speak where supported. Review any speech processing notice. Choose Organize My Thoughts. Check each suggestion, then confirm.

| Try saying | Check before saving |
| --- | --- |
| I need dog food and paper towels from Walmart, and milk and eggs from Big Y. | Four items grouped under two stores. |
| Add two gallons of milk to Big Y. | Quantity and destination are editable. |
| Don’t forget laundry detergent when I go to Walmart. | Check the store name. |
| I need eggs, bread, vegetables, and dog food. | Enter stores or use Unsorted. |
| Move dog food to my next Walmart trip. | Choose the original item. This moves it between stores within that saved trip. |
| Remind me to get paper towels on Saturday. | Select a time and duration for a reminder. No shopping item is added automatically. |

For one outing use a common date and new trip name or choose the same saved trip on each row. Travel estimates are entered manually. In Planner → Smart Errand Bundling open the saved outing, review store order and schedule it. Use What-If Machine for time options and Mission Ready for preparation. A suggested store grouping makes no prediction about stock, traffic or fastest route.

## Siri preview

[Shortcuts guide](SIRI_SHOPPING_GUIDE.md). Try “Add a shopping item in All Days Have Direction”, “Review my shopping list in All Days Have Direction” or “Mark a purchase in All Days Have Direction” with a compatible native installation. Confirm changes on screen.

## Alexa development examples

[Setup guide](ALEXA_SETUP_GUIDE.md). Once linked, open the development skill and use short requests. Invocation name and recognition need Amazon validation.

| Goal | Example utterances |
| --- | --- |
| Start and organize | Create trip Weekend. Create a shopping trip for Saturday. List trips. List stores for Weekend. |
| Manage stores | Add store Walmart to Weekend. Remove store Walmart from Weekend. Only empty stops can be removed and one must remain. |
| Add | Add eggs to my Big Y list. Add two of bread to Walmart. Add milk. Store Big Y. Trip Weekend. |
| Read | Read my shopping list. What is on my Walmart list? Read trip Weekend. Next. |
| Check and undo | Mark paper towels as purchased. Put paper towels back on my shopping list. |
| Change | Move milk to Big Y. Remove milk from my Big Y list. |
| Manage | Rename trip Weekend to Groceries. Finish trip Groceries. Reopen trip Groceries. Delete trip Groceries. |
| Stop | Help. Cancel. No. Say Yes only after checking the request. |

The speaker gives counts by default. Detailed reading requires explicit opt-in and reads four entries at a time. If several trips share a name, rename one in the app first. A date creates a labeled unscheduled trip. Schedule it separately in Planner.

**Interrupted on iPhone?** Reopen Talk It Out in the same browser or installation. Check the last words and tap Speak to continue. Wait for draft confirmation before leaving. [Dictation recovery and physical phone checks](docs/stage9/DICTATION_RECOVERY.md).
