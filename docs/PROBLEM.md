# Daily Cut Tracker

## Problem

I want to lose fat while keeping my strength, with no fixed deadline or goal weight. I log meals in fragments and correct them almost daily, so it’s hard to know what I have left to eat while I can still adjust dinner. When eggs and rice or restaurant meals replace chicken, I often finish 40–50 g short of my protein target. Uncertain portions, inflated step counts and noisy daily weigh-ins also make it hard to tell why progress is slower than planned.

## Three user stories

1. **Log and correct meals.** I want to tick off a planned meal or describe what I ate in casual text. “That was boneless” or “forgot an egg” should update my last logged meal by default. “Lunch” or “yesterday dinner” should override that default so I can correct the right meal without entering it again.
2. **Decide what to eat next.** I want to see how many kcal and grams of protein I have left after each entry or correction, including estimated Tamil food portions, so I can spot a protein gap before my last meal.
3. **Understand progress.** I want to compare weekly weight averages with recorded intake, corrected steps and training days so I can judge my maintenance estimate and see how much confidence to place in it.

## How I manage today

- **Logging.** I send Claude short messages throughout the day to update a tracker I built. It takes 5–10 minutes in total. I sometimes correct yesterday’s entries and rarely go further back.
- **Meals.** I tick off planned meals. At home I weigh cooked rice and chicken, count eggs and measure whey by the scoop. Buying chicken bone-in makes the distinction between pack weight and edible weight important.
- **Eating out.** I estimate portions for foods such as idli, dosa, parotta, biryani, mixture and sweets. Generic food entries often miss local dishes or my actual serving size. I have one cheat day a week. Intake usually lands near target or a little over when I eat out.
- **Activity.** I copy Google Fit steps from my Pixel 8 and multiply by 0.97. About 7,220 displayed steps gives me 7,000 corrected steps. I used to average about 5,000. Gym days shift, so I only tick whether I trained.
- **Progress.** I weigh myself fasted each morning and rely on weekly averages because water and creatine affect daily readings. Loss has averaged about 0.3 kg per week, roughly 25–50% slower than planned. I have about seven weeks of intake and weight records. My current working estimate of maintenance is about 2,450 kcal per day.

## What success looks like

| Measure | Target |
| --- | --- |
| Logging time | Under 2 minutes total per day, including corrections |
| Daily intake | See kcal and protein remaining at any time against 1,900 kcal and about 177 g of protein |
| Protein consistency | Finish within 15 g of target on at least 5 days per week |
| Steps | At least 7,000 corrected steps every day |
| Weigh-ins | Log fasted weight at least 6 days per week |
| Maintenance | Use 7-day weight averages and recorded intake over at least 2–3 weeks. Show confidence and aim for the estimate to settle within about 100 kcal per day after 3 weeks. |

## Open questions

- The five planned meals total 2,030 kcal and 178 g of protein. How should the plan account for the extra 130 kcal relative to the daily target?
- Does “within 100 kcal” mean the estimate changes by at most that much between weeks, or that it falls within that range of a separate reference value?

## Non-goals

- Barcode scanning or food recognition from photos
- Social features, sharing or coach accounts
- Workout programming
- Frequent or intrusive notifications
