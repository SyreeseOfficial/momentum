# Momentum: build plan

Companion to `SPEC.md`. The spec says **what** to build. This says **in what order, with what tools, and how we know each piece works.**

## How we work (the rules)

1. **One step at a time.** I build step N, then stop.
2. **You test it on your phone.** Each step ends with a "Done when" checklist. I don't start step N+1 until you say it passes.
3. **One git commit per step**, message `Step 2.3: swipe to delete`. If a step goes bad, we revert one commit.
4. **No stray features.** If I spot something outside the current step, I write it in "Parking lot" at the bottom and move on.
5. **Spec wins.** If the spec and this plan disagree, the spec is right and I fix the plan.
6. **Every step leaves the app runnable.** No half-wired screens.
7. **Labels, empty states, helper text, success messages and icons are built with their screen** (spec rule), not later.
8. **Speed of entry check** at the end of every step that touches the create screen: open, type, enter, repeat 5 times. Nothing may steal keyboard focus or block typing.
9. If I'm unsure about something the spec doesn't answer, I ask you instead of guessing, unless it's tiny and easy to change (then I pick, and list it).

## Tech choices (my defaults, tell me if you object)

| Need | Choice | Why |
|---|---|---|
| Framework | Expo (React Native) + TypeScript | Spec says Expo. TypeScript catches bugs before the phone does. |
| Navigation | `expo-router` (stack only) | Standard with Expo. Main screen, Create (modal-style), Manage categories, Settings. No tab or drawer library. |
| Storage | `@react-native-async-storage/async-storage`, one JSON blob | A single-user todo list is tiny. SQLite is overkill. Upgrade only if it ever gets slow. |
| State | React Context + `useReducer` | No extra library. All changes go through one reducer, so they're easy to test. |
| Swiping pages | `react-native-pager-view` | Native paging, smooth. Looping needs a trick (see Risks). |
| Swipe-to-delete | `react-native-gesture-handler` `Swipeable` | Ships with Expo. |
| Drag to reorder | `react-native-draggable-flatlist` (uses reanimated) | Does hold-and-move. |
| Date / time pickers | `@react-native-community/datetimepicker` | Native Android pickers. Follows the phone's 12/24-hour setting. |
| Icons | `@expo/vector-icons` MaterialCommunityIcons | Spec says so. |
| Splash hold | `expo-splash-screen` | Spec: splash stays until todos are loaded. |
| Light/dark | `useColorScheme` + a theme file | One theme file keeps restyling cheap (spec). |
| Tests | `jest-expo`, **pure-logic tests only** | Grouping, sorting, dates and the reducer are where the bugs hide. Not UI tests. |
| Build | EAS Build (local or cloud) to APK | Spec: installed as an APK. |

## Data model

```ts
type Todo = {
  id: string;            // random string
  text: string;          // one line, never empty
  categoryId: string;    // 'inbox' or a category id
  date: string | null;   // 'YYYY-MM-DD' in the phone's local time
  time: string | null;   // 'HH:mm' 24h internally; only if date is set
  important: boolean;
  completed: boolean;
  completedAt: number | null; // ms; Completed list shows newest first
  createdAt: number;     // ms
  order: number;         // manual order, see Reorder
};

type Category = { id: string; name: string; icon: string | null };
// 'all' and 'inbox' are built in and are NOT stored as categories.
// Stored categories are only mine, in the order I dragged them.

type Settings = {
  theme: 'light' | 'dark' | 'system';        // default system
  showTabCounts: boolean;                    // default false
  autoDeleteDays: null | 7 | 14 | 21 | 30;   // default null (off)
};

type AppData = { version: 1; todos: Todo[]; categories: Category[]; settings: Settings };
```

- Dates are stored as plain `YYYY-MM-DD` text, never as timestamps. This avoids timezone bugs.
- The `version` field means a later app update can change the format without wiping data.
- Saved on every change (short delay so rapid changes batch into one write). Saving also happens when the app goes to background.

## Folder layout

```
app/                 screens (expo-router)
  index.tsx          main screen (tabs + pager + list + FAB)
  create.tsx         create / edit screen
  categories.tsx     Manage categories
  settings.tsx       Settings
src/
  theme.ts           ALL colors, fonts, spacing (spec: one theme file)
  strings.ts         ALL user-facing messages (empty states, helper text, toasts)
  store/             types, reducer, context, storage
  logic/             PURE functions: dates, grouping, sorting, reorder (tested)
  components/        TodoRow, SectionHeader, CategoryTabs, PageDots, etc.
__tests__/           tests for src/logic and the reducer
```

Keeping all text in `strings.ts` makes the spec's wording easy to check and change.

## Pure logic (written first, tested, then screens use it)

These are the bug-prone parts. Each gets tests before it touches a screen.

- `today()`: today's date as `YYYY-MM-DD` in local time.
- `bucketOf(todo, today)`: `important` | `today` (includes overdue) | `tomorrow` | `upcoming` | `nodate` | `completed`. Important todos go to `important` and nowhere else. Completed always wins.
- `sortInBucket(...)`: soonest date, then timed before untimed, then time. `nodate` sorts by manual `order`, newest on top. `important` sorts by date, undated last.
- `groupForCategoryPage(todos, categoryId)` and `groupForAllPage(todos, categories)`.
- `isOverdue(todo)` (red date) and `isTimePassed(todo, now)` (red time, due today only).
- `formatDateLabel` / `formatTimeLabel` (Today, Tomorrow, weekday or "Mon, Jan 5", time in the phone's 12/24h format).
- `reorder(...)`: see Step 3.6.
- `validateCategoryName(name, existing)`: unique (case-insensitive), 1 to 20 characters after trimming, not All/Inbox.
- `splitPastedLines(text)`: split on newlines, trim, drop empty lines.

---

## STEP 0: Project setup and safety net

**Goal:** an empty Expo app that runs on your phone, with tests and the theme file in place.

**0.1 Create the project**
- Create the Expo app (TypeScript template) in this repo, next to `SPEC.md`.
- Add `.gitignore` entries (node_modules, build output, `.expo`).
- Lock the app to **portrait** in `app.json`. Set app name **Momentum**.
- Install the libraries in the table above.

**0.2 Run it on your phone**
- Use a development build or Expo Go, whichever works with all the libraries (the date picker and reanimated may need a dev build; I'll tell you which and give you the exact commands).

**0.3 Foundations**
- `src/theme.ts` with plain defaults, light and dark sets, no styling opinions.
- `src/strings.ts` with every message from the spec's tables, word for word.
- Jest set up, one passing example test.

**Done when:**
- [ ] The app opens on your phone and shows a blank screen titled Momentum.
- [ ] Rotating the phone does not rotate the app.
- [ ] `npm test` passes.
- [ ] Committed.

---

## STEP 1: Add, list, complete, save

*(Spec build order 1.)* **Goal:** the speed loop works: tap +, type, enter, repeat. Todos survive closing the app. Only Inbox exists, no tabs yet.

**1.1 Store and saving**
- Types, reducer (`add`, `toggleComplete`, `delete`, `restore`), context, AsyncStorage load/save.
- Splash screen stays up until data is loaded (spec: no loading states).
- Tests for the reducer.

**1.2 Plain list**
- Main screen shows Inbox todos in one simple list (newest first). Headings come in Step 3.
- `TodoRow`: checkbox, one line of text with "..." cut-off.
- Empty state: "Nothing here. Suspicious. Tap + and give yourself a job."

**1.3 + button and create screen (the most important screen)**
- Floating **+** button, labeled **Add todo** for screen readers.
- Create screen opens with the keyboard already up.
- Placeholder: "What needs doing? Enter saves it."
- Enter adds the todo, clears the field, **keeps the keyboard and the screen open**.
- Empty field + enter does nothing.
- "Added to Inbox" confirmation that **does not take focus or block typing** (Android `ToastAndroid`).
- Pasting multiple lines makes one todo per line (empty lines skipped). Toast: "Added to Inbox" (I'll treat a multi-todo paste as a single toast).
- Swipe down or Back returns to the list. If there is unsent text: dialog with **Discard todo** / **Keep typing**.
- Unsent text is kept only while Android keeps the app alive (just keep it in component or context state, no extra saving).

**1.4 Complete**
- Tap the checkbox: row greys out and is struck through, and after 1 second moves to the Completed row. Tap again within that second or later to restore.
- **Completed (n)** collapsed row at the bottom, tap to open/close.
- Everything-completed message: "All done. Look at you. Tap + if you miss the chaos."

**1.5 Delete with undo (basic version)**
- Swipe a todo left to delete. Snackbar "Deleted 1 todo" with **Undo**, 3 seconds. (Undo bar appears on the list screen only, so it never competes with the keyboard.)

**Done when:**
- [ ] Tap +, keyboard is already up. Type "a", enter, "b", enter, "c", enter. Three todos, screen still open, keyboard never dropped.
- [ ] Back with nothing typed returns to the list with no popup.
- [ ] Back with text typed shows **Discard todo** / **Keep typing**, and both work.
- [ ] Pasting 3 lines creates 3 todos.
- [ ] Enter on an empty field does nothing.
- [ ] Check, wait 1 second, the todo moves to Completed. Uncheck restores it.
- [ ] Swipe left deletes, Undo within 3 seconds brings it back.
- [ ] Force-close the app, reopen, everything is still there.
- [ ] Long text shows "..." on one line.
- [ ] Reducer tests pass. Committed.

---

## STEP 2: Categories, All page, swiping, dots, swipe-to-delete

*(Spec build order 2.)* **Goal:** the full main-screen shell: tabs, pages, swiping, category management.

**2.1 Category data**
- Reducer: `addCategory`, `renameCategory`, `removeCategory` (moves its todos to Inbox), `reorderCategories`, `moveTodos`.
- `validateCategoryName` with tests. Error is a short line under the field.
- A fresh install has only All and Inbox. Nothing is pre-made.

**2.2 Manage categories screen** (temporary entry: a plain button on the main screen until the hamburger exists in Step 5)
- List with icon, name, drag handle to reorder.
- **New category**: name field + optional icon grid from MaterialCommunityIcons (a curated grid of ~60 icons, not all 7000).
- Rename, change icon.
- **Remove category**: asks first and states how many todos will move. Message: "Removed Work. Moved 3 todos to Inbox."
- Name rules: unique, max 20, not All/Inbox. Short error shown.

**2.3 Tabs strip**
- Scrolling tab strip: All, Inbox, my categories. Current one highlighted. Tap to jump.
- Tapping a tab far away scrolls the strip to keep the current tab visible.
- Swiping on the strip scrolls tabs only, never changes page.
- Tab todo counts built but hidden until the Setting exists (Step 5). Count = open (not completed) todos.

**2.4 Pager with looping and dots**
- Pages: All (0), Inbox (1), categories... The app opens on **Inbox**.
- Swipe left/right changes page. **Loops** at both ends.
- Page dots appear while swiping, fade out about 1 second after, like an Android home screen.
- Tab strip and pager stay in sync both ways.
- Back button: on any page other than Inbox, go to Inbox. On Inbox, exit.

**2.5 Category pages and All page**
- Each category page shows its own todos (still a simple list; headings arrive in Step 3).
- **All page**: grouped by category, empty categories hidden, group headings show the category icon, one **Completed (n)** row at the bottom.
- Create screen gets **category chips** (Inbox default; spec: Inbox always default, whichever page I came from). Chips show icons. After each add the chip resets to Inbox. Toast uses the category name ("Added to Work").
- Inbox is always the default chip, whichever page you came from (spec), so no page-based default is needed.
- "Swipe down or Back returns to the list, **on the page you came from**." Opening the create screen must not reset the page.
- Empty states: category/Inbox page, All page, "No categories yet. Inbox is doing all the work. Tap **New category**."

**2.6 Swipe rules**
- Swipe **left on a todo** deletes it (with Undo).
- Swipe **left on empty space**: next page. **Right anywhere on the list or empty space**: previous page.
- Swipe on the tab strip scrolls only.
- This is the riskiest step for feel (see Risks). I build it so the rules live in one place, and you try it on the phone before we move on. The spec says to change them if they feel bad.

**Done when:**
- [ ] Fresh install: tabs are All, Inbox. App opens on Inbox.
- [ ] Add category "Work", it appears as a tab. Add a todo to Work from the create screen chips.
- [ ] Swipe through every page, it loops both directions.
- [ ] Dots appear when swiping and fade out.
- [ ] Back from Work goes to Inbox. Back from Inbox exits.
- [ ] All page groups by category, hides empty ones.
- [ ] Removing Work with 3 todos asks first, says 3, moves them to Inbox, shows the message.
- [ ] Category name rules: duplicate, "inbox", "ALL", 21 chars, empty all show a short error.
- [ ] Swipe left on a todo deletes, swipe left on empty space changes page, tab strip swipe never changes page.
- [ ] Committed. You tell me if the swipes feel okay.

---

## STEP 3: Edit, dates, time, important, headings, reorder

*(Spec build order 3.)* **Goal:** the full list structure and the full create/edit screen.

**3.1 Dates and logic**
- Build and test all the pure logic from the section above (bucketing, sorting, labels, overdue). This is the biggest test file.
- Test cases must include: yesterday (overdue), today, tomorrow, +2 days, no date, important+dated, important+undated, completed, time passed today, timed vs untimed on the same day, and the day changing at midnight.
- The app re-computes "today" when it returns to the foreground and at midnight (so a todo doesn't stay under Tomorrow after midnight).

**3.2 Create screen: date and time**
- Date: **Today**, **Tomorrow**, calendar button (optional, tap again to clear). Past dates allowed, shown as overdue.
- Time: disabled until a date is picked, with helper text "Pick a date first". Time follows the phone's 12/24-hour setting.
- All controls must stay one tap away and never hide the keyboard while typing. (If the native picker closes the keyboard, that's expected; the keyboard must come back when the picker closes. I'll test this.)
- Date, time, flag, category all reset after each add.
- Pasting several lines applies the chosen category, date, time and flag to all of them.

**3.3 Important flag**
- Flag icon on the create screen, labeled **Mark important**.

**3.4 List headings**
- Category pages: **Important** (hidden when empty), **Today** (includes overdue), **Tomorrow**, **Upcoming**, **No date**, **Completed (n)**.
- Today/Tomorrow/Upcoming/No date always show, even when empty.
- Each todo appears once (important only under Important).
- Row shows date + time on the right. Overdue date is red. Time passed today is red.
- Whole-page empty messages sit at the top of the page and replace the Today message. The headings still show. "Today is suspiciously empty" shows when only Today is empty but the page has other todos.
- All page: inside each category, important first, then by date.

**3.5 Edit**
- Tap a todo to open the same screen, filled in.
- Changes save when the screen closes (swipe down, Back, or enter). No popup. Enter closes the screen in edit mode.
- Clearing all the text keeps the old text.
- Editing a completed todo works too (from the Completed list).
- The edit screen does not have the multi-add behavior: no "stay open".

**3.6 Reorder (hold and move)**
- Only these can be dragged: **undated todos**, and **important todos that share the same date**.
- Everything else doesn't drag (no handle behavior, no accidental drag).
- New undated todos go on top of No date.
- Order is stored in `order` and tested in `reorder()`.
- Hold-to-drag must not fight with swipe-to-delete or page swipe. Another test-on-phone item.

**Done when:**
- [ ] Add a todo for yesterday: it's under Today with a red date.
- [ ] Add one for today with a past time: red time. With a future time: normal.
- [ ] Add for Tomorrow, +5 days, and no date: each lands under the right heading.
- [ ] Important + dated and important + undated: both under Important, dated first, never duplicated lower.
- [ ] Empty page shows the top message and all five headings. A page with only completed todos shows the "All done" message.
- [ ] Time field is disabled with helper text until a date is picked.
- [ ] Time shows 12h or 24h matching the phone setting (flip the phone setting and check).
- [ ] Edit: change text, close with Back, change saved, no popup. Clear all text, close, old text kept.
- [ ] Drag reorders in No date. A dated todo can't be dragged. Two important todos on the same day can.
- [ ] Set the phone clock past midnight (or I simulate it): todos move headings.
- [ ] All tests pass. Committed.

---

## STEP 4: Select mode

*(Spec build order 4.)* **Goal:** act on many todos at once, on the current page only.

**4.1 Enter and exit**
- Checklist icon at top right (**Select todos**). Enters select mode. Back or a **Cancel** exits.
- Rows show checkboxes for selection (distinct from the complete checkbox). Tap a todo to select it. Normal tap-to-edit, swipe-to-delete, and drag are off in select mode.
- Page swiping: stays on, but select mode applies only to the current page. Changing page leaves select mode. (My default; say if you want otherwise.)

**4.2 Actions bar** (labels state the count: **Delete 3 todos**)
- **Select all** (current page only)
- **Delete N todos** with Undo ("Deleted 3 todos")
- **Move to category** (list with icons). Message: "Moved 4 todos to Work".
- **Mark N complete**
- **Set date** (Today, Tomorrow, calendar, or clear)
- **Toggle important**: if any selected are not important, mark all important; else clear all.
- Buttons are disabled when nothing is selected.

**4.3 Clear completed**
- **Clear completed** button inside the open Completed section.
- Asks: **Clear this page** / **Clear all pages** / **Cancel**. On the All page: **Clear all pages** / **Cancel**.
- Message: "Cleared 5 completed todos".

**Done when:**
- [ ] Select 3 todos, delete, Undo restores all 3, in the same places.
- [ ] Move 4 todos to Work, message correct, they leave the current page.
- [ ] Set date on 2 todos, they move to the right headings.
- [ ] Toggle important works both directions.
- [ ] Select all only selects what's on the current page.
- [ ] Clear completed asks the right options on a category page and on All.
- [ ] Select mode exits cleanly and normal gestures come back.
- [ ] Committed.

---

## STEP 5: Hamburger menu, settings, themes

*(Spec build order 5.)* **Goal:** finish the app.

**5.1 Hamburger menu**
- Menu button on the main screen, Manage categories screen and Settings screen. Entries: **Manage categories**, **Settings**. (Replaces the temporary button from Step 2.2.)
- Not on the create screen, to keep it fast and distraction-free. (Spec says "every screen"; see Questions.)

**5.2 Settings screen**
- **Theme**: Light / Dark / System (default System). Applies instantly.
- **Todo counts on category tabs**: On / Off (default Off). Turns on the counts built in Step 2.3.
- **Auto-delete completed**: Off, 7, 14, 21, 30 days (default Off). Helper text: "Deletes completed todos after this many days".
- Auto-delete runs at app launch and when returning to the foreground, based on `completedAt`.
- Settings persist.

**5.3 Themes**
- Wire light and dark through `theme.ts`. Check every screen in both: text contrast, red overdue color readable in both, status bar style.

**5.4 Polish pass for the spec checklist**
- Walk the spec top to bottom and tick every line (I produce a checklist, you confirm).
- Screen reader labels on every icon-only button.
- Confirm no loading spinners anywhere.

**Done when:**
- [ ] Theme switches live. System follows the phone.
- [ ] Counts toggle shows and hides numbers on tabs.
- [ ] Set auto-delete to 7 days: a todo completed 8 days ago (I add a test hook or you change the date) is gone after relaunch; one completed 3 days ago stays.
- [ ] Menu on every listed screen.
- [ ] Committed.

---

## STEP 6: Real-world hardening and APK

**6.1 Bug sweep**
- Throw odd cases at it: 500 todos, 200-character text, emoji, 20 categories, removing the category you're viewing, deleting the last todo on a page, rapid tapping, rotating, the app killed mid-typing.
- Corrupt or missing saved data must not crash the app: fall back to empty rather than crash (and never overwrite data on a failed read).
- Performance check: open to the list and add a todo with 500 todos, still instant.

**6.2 Release build**
- Set app icon and splash (plain placeholder is fine until the visual style is decided).
- Build the release **APK** and install it on your phone.
- Reminder from the spec: **uninstalling loses all todos.** Installing a new APK over the old one keeps them (same signing key, so I'll keep the key safe and tell you where it is).

**Done when:**
- [ ] The APK is installed and runs without Expo Go or a dev server.
- [ ] A week of real use turns up nothing blocking.
- [ ] Updating the APK over the old one keeps your todos.

---

## Risks (things most likely to go wrong)

| Risk | Plan |
|---|---|
| **Looping pager.** `pager-view` doesn't loop. | Render the pages with a copy of the last page before the first and the first after the last, then silently jump when the swipe settles. I build this alone first (Step 2.4) with dummy pages, before it holds real content. Fallback: no loop (needs your OK). |
| **Gesture conflicts.** A todo swipe-to-delete, page swipe, drag-reorder and tab-strip swipe all compete. | Rules live in one place. Row swipe wins on a row, pager wins on empty space. Delete reveal needs a minimum drag distance. You test on the phone at the end of Step 2 and Step 3. |
| **Keyboard flicker on the create screen.** Toast, pickers or re-renders can drop the keyboard. | Use `ToastAndroid` (no focus). Only the Date/Time pickers may cover the keyboard, and the keyboard returns after. Speed check at every create-screen change. |
| **Midnight / date bugs.** | Plain `YYYY-MM-DD` strings, one `today()` function, heavy tests, re-check on foreground. |
| **Losing data.** | Versioned format, save on change and on background, never overwrite on failed read. Reminder: no backup in v1 (spec decision). |
| **Reanimated / dev build setup.** | Settled in Step 0 so it doesn't surprise us later. |

## Decisions (all 8 confirmed by you)

1. **Hamburger "on every screen":** I put it on the main, Manage categories and Settings screens, **not** on the create screen (speed). OK?
2. **Select mode and page changes:** changing page exits select mode.
3. **Completed list order:** newest completed first. Completed todos keep their category, and show in the page of their category.
4. **Tab counts** (when On) count open todos only, not completed. The All tab counts all open todos.
5. **Multi-line paste:** blank lines are skipped, each line is trimmed, one toast ("Added to Inbox").
6. **Editing a todo:** category chips show its current category, and the change moves it. Pressing enter closes the screen.
7. **Dates in the row:** "Today" / "Tomorrow" / "Mon, Jan 5" style, year only if not this year.
8. **Storage:** AsyncStorage JSON, not SQLite.

## Parking lot (ideas that came up, not in scope)

*(empty. I add things here instead of building them.)*
