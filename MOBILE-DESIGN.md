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
