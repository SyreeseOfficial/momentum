# Todo app: spec

An Android todo app for one person (me). Adding a todo should be as fast as possible.

## The one rule

**Speed of entry beats everything.** If a feature slows down adding a todo, the feature changes.

## Main screen

- One page per category. Swipe left/right to change category.
- Category name at the top, so I know where I am.
- Hamburger menu on every screen.
- No bottom nav bar.

## Adding a todo

- Input box always visible at the bottom.
- Type, press enter, done. The keyboard stays open for the next one.
- New todos go to **Inbox** by default, whichever category is on screen.
- To put one elsewhere, pick a category while creating it, or move it later.
- The category pick applies to that one todo, then resets to Inbox.
- If the new todo lands off screen, briefly show "Added to Inbox" (or the category name).
- Category, date and important flag are optional.

## Each todo

- Text
- Category (exactly one)
- Date (optional, picked from a calendar)
- Important flag
- Completed or not

## Actions

| Action | How |
|---|---|
| Complete | Tap the checkbox. Greys out, strikes through, moves to the bottom. Not deleted. |
| Edit | Tap the todo |
| Delete | Swipe the todo left, with an Undo button |
| Bulk select | Long-press a todo, then tap others |
| Bulk delete | Delete button in select mode |
| Bulk move | "Move to category" button in select mode |

## Order and filters

- Important todos at the top, completed at the bottom.
- Date filter: All, Today, Tomorrow, Upcoming.
- Overdue todos show under Today.

## Categories

- Add, rename, remove.
- There is always an "Inbox" category that can't be removed.
- Removing a category moves its todos to Inbox.

## Hamburger menu

- Manage categories
- Settings

## Settings

- Theme: Light, Dark, System

## Swipe conflict

Swipe-to-delete and swipe-between-categories are the same gesture.

- Swipe starting **on a todo**: delete.
- Swipe starting **on the category bar or empty space**: change category.
- Tapping a category name also switches.

Test this on the phone first. If it feels bad, change it.

## Tech

- Expo (React Native), installed on my phone as an APK.
- Data stored on the phone. No accounts, no server, works offline.

## Build order

1. Add, list, complete, and save todos
2. Categories, swiping, and swipe-to-delete
3. Edit, dates, important flag, filters
4. Bulk select
5. Hamburger menu, settings, themes

## Not now

- Reminders and notifications
- Sync
- Widget
- Export/backup (without it, uninstalling the app can lose your todos)
