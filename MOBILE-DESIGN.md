# Momentum design system

APP READ: single-user speed-first todo utility, calm minimal language, Expo Router + plain StyleSheet + MaterialCommunityIcons.
platforms: Android first-class, iOS/web none. posture: unified-brand. offline: N/A (local-first).
dials: EXPRESSION 5 / MOTION 4 / DENSITY 4 (target; motion lands in Phase 4).

NAV READ (unchanged, spec-mandated, no restructure proposed)
tabs: none. Pager of pages (All, Inbox, categories) with a scrolling TabStrip, loops at both ends.
app/ index (pager) · review · history · trash · create (modal-style, also edit via ?id, or ?date= from the calendar) · calendar · categories · category-edit · settings
entry points: create <- FAB + row tap + calendar add bar · calendar/categories/settings <- hamburger sheet (header)
sheets: menu, move-to-category, set-date
android back: non-Inbox page -> Inbox; create confirms discard when text is unsent

## Tokens (src/theme.ts, the only place for color/type/space)
- Color: warm neutral ramp (bg, surface, text, muted, border, danger) + accent set. accent = fills, onAccent = content on fills, accentText = accent as text/icon.
- Accent chosen in Settings (amber default, blue, green, rose, graphite). Saved as settings.accent; unknown value falls back to amber.
- Type: `type.title/input/body/strong/caption/label`, system font. Use `[type.body, { color }]`.
- Space: 4/8/12/16/20/24/32. `space.screen` (20) is the page padding everywhere.
- Radius: sm 8 inputs and icon cells, md 12 buttons and toast, lg 20 sheets, pill chips and FAB.
- Elevation: `lift.low/high` (Android elevation only).
- Rule: no inline hex in screens, no raw fontSize, no radius literals.

## Feature round 2 (reminders, trash, review)
- Menu sheet: Calendar, Review, History, Manage categories, Trash, Settings. History = per-week bars (single accent, current week full strength) + done-by-day list.
- One global Undo bar (`UndoHost`) for delete, clear completed, category remove. Deleted todos go to Trash for 30 days.
- Header subtitle is the only place for done-today and the soft streak (2+ days, vanishes when broken, no loss message).
- Notifications are asked for at moment of intent only (first todo with a time, turning the nudge on). Nudge defaults off.
- Settings: Haptics switch gates every haptic via `src/haptics.ts`. AMOLED black only affects dark mode.

## Feature round 3 (hold menu, timeline, quick words)
- Hold a row (300ms, light haptic) opens a menu sheet: Duplicate, Move, Flag, Date, Delete. Delete is hold-to-confirm: a ring fills clockwise over 700ms (two clipped half-rings, no SVG lib), firm haptic at the end, a tap only toasts "Hold to delete". With a screen reader on, one activation deletes. Calendar rows have no hold.
- Next up: the soonest open dated todo that is not late gets a 3px accent bar on its row (one in the whole app).
- Notes preview (setting, off): first line of notes, caption, 70% opacity. Auto-capitalize (setting, off): new todos only, plain lowercase first word only.
- Empty page: category icon + one accent button ("Add to X"), which opens Create on that category.
- Create: "In 1h" / "In 3h" chips lead the time row (hidden if past midnight); trailing "30m" / "1h30m" words set the reminder; a pasted multi-line asks "Add N todos?" (Add N, Add as one, Cancel); 100+ chars shows a count and a Notes hint.
- Calendar day: List / Timeline switch. Timeline = 64px per hour, a todo is drawn as a 45 min block, overlapping blocks share the width, untimed todos list on top, red line for now. Blocks sharing a column slot hide the tick (open the todo or use List).
- Pull down on a list re-reads the clock (sections, midnight). Tapping the open tab scrolls to top.
