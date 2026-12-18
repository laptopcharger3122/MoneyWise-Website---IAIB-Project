# MoneyWise — Demo Video Script (2–3 Minutes)

**Target Duration:** ~2 minutes 40 seconds  
**Format:** Screen recording with voiceover (desktop + mobile responsive check)

---

### [0:00 – 0:25] Hook, Problem & Target Users

**[Visual]:** Open MoneyWise in a fresh browser tab so the **Intro Screen** plays (`MONEYWISE — Make Every Rupee Count`). Let the SVG trajectory curve draw, then click **Enter Your Dashboard** (or let the 3.5-second auto-advance finish).

**[Voiceover]:**
> "Most school students in India—especially in classes 9 through 12—manage pocket money, festival gifts, canteen snacks, and metro fares in their heads. Small ₹40 or ₹80 daily spends disappear unnoticed, and saving for something meaningful like a cycle, sports kit, or study desk feels like guesswork.
>
> That's why we built **MoneyWise — Make Every Rupee Count**: a fast, privacy-first financial control room that runs completely in the browser—no backend, no login, and no real bank data required."

---

### [0:25 – 1:10] Overview, Summary (F3), Charts (F4) & Dynamic Alerts (F6)

**[Visual]:** Point out the **DEMO DATA – fictional** banner at the top. Hover over the **Net Pocket Balance** hero, **Spending by Category** SVG donut slices, and **Weekly Spending** SVG bars. Scroll slightly to show the two **Dynamic Alerts** and the **Money Coach (Rule-based insights)** panel.

**[Voiceover]:**
> "On first load, MoneyWise seeds 5 weeks of clearly labelled fictional student transactions relative to today.
>
> On the Overview screen, **Feature F3** puts the student's current balance front and center alongside Total Money In and Total Money Out. Below it, **Feature F6** displays two live computed alerts: your exact daily savings pace and your top spending category share—for example, showing the exact percentage going to Food & Snacks.
>
> Next, **Feature F4** renders two hand-built SVG charts with zero external chart libraries: a category breakdown donut whose percentages are rounded to total exactly 100%, and a 5-week spending bar chart paired with a week-over-week insight. Right below that, **Money Coach** provides deterministic, rule-based insights calculated strictly from the user's stored transactions."

---

### [1:10 – 1:50] Logging, Validation (F1), Persistence & Filters (F2)

**[Visual]:** Click **+ Add Transaction** (or switch to the **Transactions** tab). First test invalid input—type `-50` or `12.345` or leave amount blank and click submit to show inline coral validation errors. Then log a valid entry (e.g., `Money Out · Food & Snacks · ₹120 · Canteen dosa with friends`). Show the balance, donut, and Money Coach update immediately. Refresh the browser page (`F5`) to prove persistence. Then filter by search text and date range, edit the note, and delete a test entry using the custom confirmation modal.

**[Voiceover]:**
> "Moving to **Features F1 and F2**, students can log Money In or Money Out from anywhere using the Quick-Add modal or the Transactions tab. Every field is strictly validated inline—blocking blank inputs, zero or negative amounts, more than two decimals, impossible dates like 31 February, future dates, and mismatched categories without ever using jarring browser alerts.
>
> Every valid entry saves straight to `localStorage`, updates every chart, alert, and goal figure immediately, and survives a full page refresh. Students can also search plain-text notes, filter by category or date window, edit entries, and safely delete via a keyboard-accessible confirmation dialog."

---

### [1:50 – 2:15] Savings Goals (F5) & Money School

**[Visual]:** Switch to **Savings Goals**. Show selecting a preset category like **Sport** or **Other** for a custom goal, target amount, target date, animated progress ring, daily `₹/day` requirement, and milestone badges (`25% / 50% / 75% / 100%`). Then click **Money School**, drag the **₹500 Budget-Split Slider**, and answer one question in the **5-Question Quiz** to show instant feedback.

**[Voiceover]:**
> "In **Savings Goals (Feature F5)**, students choose from broad categories like Vehicle, Sport, Clothing, Travel, Stationery, Tech & Study—or enter any custom goal under Other. MoneyWise computes remaining rupees, whole local calendar days left, exact required rupees per day, and handles every edge case including completed, due today, and expired goals with a one-click Extend action.
>
> Finally, **Money School** turns concepts like Needs vs Wants and the 50/30/20 rule into 7 hands-on ₹ mini-activities and a 5-question quiz."

---

### [2:15 – 2:40] Implementation & One Real Challenge Solved

**[Visual]:** Briefly resize the browser down to **320px mobile width** showing the bottom navigation bar and clean stacked cards with zero horizontal overflow, then show **Settings** (`Start with empty tracker` / `Reload demo data`).

**[Voiceover]:**
> "Under the hood, MoneyWise is built with React, TypeScript, Tailwind CSS, and pure functions for calculations and validation.
>
> One real engineering challenge we solved was keeping financial math and category percentages 100% exact across edge cases. Standard JavaScript floating-point numbers introduce paise rounding errors, and naive percentage rounding makes pie charts sum to 99% or 101%. By storing every rupee amount as integer paise, calculating local calendar day differences cleanly without timezone drift, and applying the largest-remainder method for category shares, every rupee and every chart totals cleanly—from a 320-pixel phone screen up to desktop. Thank you!"
