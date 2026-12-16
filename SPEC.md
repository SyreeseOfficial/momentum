# Momentum: spec

Momentum is an Android todo app for one person (me). Adding a todo should be as fast as possible.

## The one rule

**Speed of entry beats everything.** If a feature slows down adding a todo, the feature changes.

## Main screen

- Pages in this order: **All**, **Inbox**, then my categories.
- The app opens on Inbox.
- Swipe left/right to change page. It loops around at both ends.
- Scrolling category tabs at the top. Current one highlighted, tap to jump.
- Page indicator dots appear while swiping and fade out shortly after, like an Android home screen.
- Floating **+** button to add a todo.
- Hamburger menu on every screen.
- Select button (checklist icon) at the top right.
- No bottom nav bar.
- Back button: on any page other than Inbox it goes back to Inbox. On Inbox it exits the app.

## Create screen

Opened by the **+** button. The same screen is used to edit a todo.

Controls:

- Text
- Category chips, **Inbox** selected by default, whichever page I came from
- Date: Today, Tomorrow, Next week (first day of the week), Weekend (coming Saturday), calendar (optional). Past dates are allowed and show as overdue.
- Time (optional, only with a date): Morning, Afternoon, Evening presets (9:00, 14:00, 19:00, editable in Settings), or pick one.
- Date words at the end of the text ("fri", "tomorrow 3pm") set the date and time and are removed when the todo is added. They beat the chips. A hint shows while typing.
- Important flag icon (optional)

Creating:

- Keyboard is up when the screen opens.
- Press enter: the todo is added, the field clears, the screen stays open.
- Show "Added to Inbox" (or the category name).
- Category, date, time and flag all reset after each todo.
- Enter on an empty field does nothing.
- A light haptic tick confirms each add.
- Pasting several lines makes one todo per line. They all get the chosen category, date, time and flag.
- Swipe down or press Back to return to the list, on the page you came from.
- If there is unsent text, ask: **Discard todo** or **Keep typing**.
- A half-typed todo survives leaving the app only while Android keeps the app alive.

Editing:

- Edit screen also has a Notes field (not on the create screen, not shown on the list).
- Tap a todo to open it.
- Changes save when the screen closes (swipe down, Back or enter). No popup.
- Clearing all the text keeps the old text.

The create screen only opens when you tap **+** (or a todo, to edit it), never on launch.

## Each todo

- Text
- Category (exactly one)
- Date (optional)
- Time (optional, used for the label and sorting only)
- Important flag
- Completed or not

## The list

Category pages (including Inbox) are one scrolling list with these headings, in this order:

1. **Important**: every important todo, sorted by date, undated last. Hidden when empty.
2. **Today**: includes overdue
3. **Tomorrow**
4. **Upcoming**: after tomorrow
5. **No date**: newest first
6. **Completed (n)**: one collapsed row, tap to open

Tap any heading to fold it; the fold is remembered.

Headings 2 to 5 always show, even when empty. There are no filter buttons. Each todo is listed once: important todos appear only under **Important**, not under their date heading.

Sorting inside a date heading: soonest date, then time. Todos without a time come after timed ones.

**All page:** grouped by category. Inside each category, important first, then by date. Empty categories are hidden. One **Completed (n)** row at the bottom.

**Rows:** one line of text, cut off with "..." if too long (the full text shows when you tap to edit), with the date and time on the right. Dates read "3 days overdue" and "in 2 days" (up to 6 days out). Overdue todos have a red date. A todo due today whose time has passed shows a red time. Category colors: none.

## Actions

| Action | How |
|---|---|
| Add | + button |
| Complete | Tap the checkbox. Greys out and strikes through, moves to Completed after 1 second. Tap it again to restore. |
| Edit | Tap the todo |
| Delete | Swipe the todo left. Undo button for 3 seconds. |
| Reorder | Hold and move. Only undated todos, and important todos that share a date. New undated todos still go on top. |
| Select | Select button, then tap todos |

Select mode works on the current page only: select all, delete, move to category, mark complete, set date, toggle important. Delete shows Undo.

Completed todos: **Clear completed** button deletes them. It first asks: **Clear this page**, **Clear all pages** or **Cancel** (on the All page: **Clear all pages** or **Cancel**). Optional auto-delete in Settings.

## Swipes

- Swipe **left on a todo**: delete.
- Swipe **left on empty space**: next page.
- Swipe **right on the list or empty space**: previous page.
- Swipe **on the tab strip**: scrolls the tabs, never changes page.
- **Hold and move** a todo: reorder.
- Swipe **down on the create screen**: close it.

Test these on the phone first. If they feel bad, change them.

## Words, icons and feedback

None of this may slow down adding a todo: no popups, nothing that blocks typing or takes focus from the keyboard.

**Labels** say what they act on: **Add todo**, **Discard todo**, **Delete 3 todos**, **Remove category**, never just "Add" or "OK". Icon-only buttons get the same kind of label for screen readers.

**Empty states** are playful and point to the next action.

| When | Message |
|---|---|
| Category or Inbox page has no todos | "Nothing here. Suspicious. Tap + and give yourself a job." |
| All page has no todos | "Zero todos anywhere. Bold. Tap + to ruin that." |
| Today is empty, but the page has other todos | "Today is suspiciously empty. Tap + and fix that." |
| Everything on the page is completed | "All done. Look at you. Tap + if you miss the chaos." |
| No categories of my own yet | "No categories yet. Inbox is doing all the work. Tap **New category**." |

A whole-page message sits at the top of the page and replaces the Today message. The headings still show. Tomorrow, Upcoming and No date stay blank when empty.

**Helper text** is one short line, only where an action isn't obvious:

- Create screen field placeholder: "What needs doing? Enter saves it."
- Time, before a date is picked: "Pick a date first"
- Auto-delete setting: "Deletes completed todos after this many days"

**Success states** are short messages that disappear on their own. Ticking a todo and saving an edit need none.

| After | Message |
|---|---|
| Adding a todo | "Added to Inbox" (or the category name) |
| Deleting | "Deleted 1 todo" with **Undo** |
| Moving todos | "Moved 4 todos to Work" |
| Clearing completed | "Cleared 5 completed todos" |
| Removing a category | "Removed Work. Moved 3 todos to Inbox." |

**Loading states:** none. Everything is on the phone, so there are no spinners or placeholder rows. At launch the splash screen stays up until the todos are read. If something later takes a noticeable time, it gets a loading state then.

**Icons:** all from one set in one outline style (MaterialCommunityIcons, included with Expo).

**Filters:** Overdue, Flagged, No date chips under the tabs. They combine (all must match), apply to the current view only and aren't saved. While any is on, **Clear all filters** is visible, empty headings hide, folds are ignored, Completed is hidden and reordering is off.

## Categories

- Add, rename, remove, drag to reorder.
- Each category can have an icon (optional), picked from a grid from the same icon set.
- Icons show on the create screen chips, All page group headings, Manage categories and the move-to-category list. Tabs show the name only.
- All and Inbox are fixed and can't be removed. A fresh install has only these two.
- Names must be unique, up to 20 characters, and can't be All or Inbox. A short error shows if broken.
- Removing a category asks first (shows how many todos will move), then moves its todos to Inbox.

## Hamburger menu

- Calendar (month grid, dots on days with open todos, tap a day to list it, add bar starts a todo on that day)
- Manage categories
- Settings

## Settings

| Setting | Options | Default |
|---|---|---|
| Theme | Light, Dark, System | System |
| Todo counts on category tabs | On, Off | Off |
| Week starts on | Phone, Sun, Mon, Sat | Phone |
| Time presets | Morning, Afternoon, Evening times | 9:00, 14:00, 19:00 |
| Auto-delete completed | Off, 7, 14, 21, 30 days | Off |

## Tech

- Expo (React Native), installed on my phone as an APK.
- Portrait only. Times follow the phone's 12/24-hour setting (read through expo-localization).
- Data stored on the phone. No accounts, no server, works offline.

## Build order

1. Add (+ button and create screen), list, complete, and save todos
2. Categories, All page, swiping, page dots, swipe-to-delete
3. Edit, dates, time, important flag, list headings, drag to reorder
4. Select mode
5. Hamburger menu, settings, themes

Labels, empty states, helper text, success messages and icons are built with the screen they belong to, not as a later pass. Category icons come in step 2.

## Still to decide

- Visual style. Decided later, when the screens exist. Build with plain defaults and keep colors and fonts in one theme file so restyling is cheap.

## Not now

- Reminders and notifications (wanted in a later version)
- Recurring todos (wanted in a later version)
- Subtasks, search: todos stay one line of text (notes live only on the edit screen)
- Sync
- Widget
- App icon shortcut, sharing text into the app
- Export/backup. Accepted risk: **uninstalling the app loses all todos.**
