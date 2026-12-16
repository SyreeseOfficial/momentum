# Momentum: 100 ideas

Rule from SPEC.md: **speed of entry beats everything.** Any idea that slows down adding a todo is marked ⚠️ and should change or die.

Effort: **S** = under an hour, **M** = an evening, **L** = a weekend+.
Top picks are starred ⭐ (best value for effort, fit the spec).

---

## A. Faster entry (the core)

12. **Paste a bulleted/numbered list** and strip the `-`, `•`, `1.` prefixes. (S)
15. **Recently used texts autocomplete** for repeat todos ("buy milk"). (M)

## B. Reminders and notifications

21. ⭐ **Real reminder notification at the todo's time.** Right now time is label/sort only. (M)
22. ⭐ **Notification actions**: Done, Snooze 1h, Tomorrow. (M)
23. **Daily morning digest**: "5 today, 2 overdue" at a time you pick. (M)
24. **Overdue nudge** once a day, not a stream. (S)
25. **Per-todo "remind me before"** (10 min, 1 hour, 1 day). (M)
26. **Snooze presets** in settings. (S)
27. **Quiet hours** with no reminders. (S)
28. **Date-only todos remind at a default time** (e.g. 9:00). (S)
29. **Lock-screen visible/hidden text** toggle for privacy. (S)
30. **Evening "plan tomorrow" prompt** that opens the list on Tomorrow. (S)

## C. The list and organizing

34. **Sort within section** option: manual, time, created. (S)
35. **Subtasks / checklist inside a todo.** ⚠️ keep optional, hidden at creation. (L)
38. **Move several selected todos to a category** (select mode already exists, add the action). (S)
39. **Bulk set date / flag** from select mode. (S)
40. **Pin a category** to always be the first tab. (S)
43. **Completed section** per page, collapsible, with "Clear all". (S)

## D. Dates and time

55. **Reschedule overdue in one tap**: "Move all overdue to today". (S)
56. **Weekend section** instead of lumping into Upcoming. (S)
58. **Date range / deadline vs. start date.** (L)
59. **Midnight rollover refresh**: sections update when the day changes while the app is open. (S)
60. **Time zone safe dates** when traveling. (S)

## E. Widgets and Android integration

## F. Data safety and sync

73. **Android Auto Backup** opt-in via app.json (free restore on a new phone). (S)
74. **Schema versioning + migration tests** (`version: 1` exists, make migrations real before v2). (S)
75. **Export as Markdown** (an Obsidian-friendly checklist). (S)
76. **Import from plain text / CSV.** (S)
77. **Optional sync** through a user-owned file (Syncthing/Drive folder), no server. (L)
78. **Corruption recovery**: keep last-good copy of data, restore if parse fails. (S)
79. **Trash** with 30-day restore for deleted todos. (M)
80. **Data size / count readout** in settings. (S)

## G. Polish, feel, accessibility

81. ⭐ **Completion animation** (check fills, row collapses, small haptic). (S)
82. **Satisfying empty "all done" state** for Today. (S)
83. **Streak / done-today counter** in the header. ⚠️ keep quiet, no guilt. (S)
84. **Undo for every destructive action** (delete, clear completed, category delete). (M)
85. **Font size setting** and respect for system font scale. (S)
86. **TalkBack labels audit** on all icon buttons and rows. (M)
87. **Reduce-motion respect** for page swipe and dots. (S)
88. **Large tap targets audit** (48dp minimum). (S)
89. **High-contrast theme** option. (S)
90. **AMOLED black dark theme.** (S)
91. **Tablet / landscape layout.** (M)
92. **Haptics toggle** in settings. (S)
93. **Onboarding-free first run** with one sample todo that teaches swipe + select. (S)
94. **Keyboard shortcuts** for hardware keyboards (Enter, Ctrl+Enter). (S)
95. **Text selection in todo text** (copy a todo). (S)
96. **Linkify URLs, phones** in todo text; tap to open. (S)

## H. Insight, lightweight

97. **Weekly review screen**: done this week, still overdue, one-tap reschedule. (M)
98. **Completion history** list (what did I finish last Tuesday?). (S)
99. **Stale todo hint**: flag items sitting 30+ days untouched, offer delete/someday. (M)
100. **Simple stats** (done per week bar chart). ⚠️ low value for a solo app, do last. (M)

---

## Done

Built. Numbers kept so old references still work.

3. ⭐ **Inline date words**: type "tomorrow", "fri", "3pm" at the end of text and it sets date/time, then strips the words. (M) _Parsed on add, hinted live under the controls; chips lose to typed words._
14. **Haptic tick on add** so you know it worked without looking. (S) _Light tick via expo-haptics._
16. **Date presets row**: Today, Tomorrow, Next week, Weekend. (S)
17. **Time presets**: Morning, Afternoon, Evening (9:00, 14:00, 19:00, editable). (S)
33. **Collapsible sections** (remember collapsed state). (S) _Fold state saved in settings; folds are ignored while a filter is on._
36. **Notes field** on a todo, edit screen only. (S) _Edit screen only. No icon on the row._
44. **Filter chips**: Overdue, Flagged, No date. (S) _Combine (AND). Visible Clear all filters per SPEC. Current view only, not saved._
52. **Week start day** setting. (S) _Phone / Sun / Mon / Sat. Drives the calendar grid and the Next week preset._
53. **12h/24h follows system** for time labels. (S) _Reads the phone's real clock setting via expo-localization._
54. **Relative labels** ("in 2 days", "3 days overdue"). (S) _Rows show '3 days overdue' and 'in 2 days'; the edit screen keeps the plain date._
57. **Calendar month view** with dots on days that have todos. (L) _Hamburger menu, Calendar. Tap a day to list it; add bar pre-fills that day._

---

## Skipped for now

Marked skip by you. Numbers kept so old references still work. Revisit later.

1. ⭐ **Home-screen quick-add widget** (S/M): tap, keyboard is up, type, enter. Skips opening the app.
2. ⭐ **Android share target**: share text from any app into Inbox. (S)
4. **Inline category tag**: `#work` at the end of text picks the category. (S)
5. **Inline flag**: `!` at the end marks important. (S)
6. **Launcher long-press shortcut**: "New todo" opens the create screen directly. (S)
7. **Quick Settings tile**: pull down the shade, tap, create screen opens. (M)
8. **Persistent notification with an "Add" action** (optional, off by default). (M)
9. **Voice entry button** on the keyboard row using Android speech-to-text. (M)
10. **Remember last-used category as a one-tap "same again" chip.** ⚠️ only if it doesn't change the default (Inbox). (S)
11. **Duplicate todo**: long-press, "Duplicate". (S)
13. **Undo toast after Enter** ("Added to Inbox. Undo"). (S)
18. **Camera/OCR add**: photograph a handwritten list, one todo per line. (L)
19. **Clipboard chip**: "Add copied text?" appears when the clipboard changed. (S)
20. **Open on create screen** as an optional setting (spec says never on launch, so keep off by default). (S)
31. ⭐ **Search** across all todos (title bar icon, filters live). (M)
32. ⭐ **Swipe row to complete / delete** with undo. (M)
37. **Recurring todos** (daily, weekly, monthly, custom). (L)
41. **Hide a category** from the tab strip without deleting. (S)
42. **Archive instead of delete** for completed. (M)
45. **"No date" section** so undated todos are findable. (S)
46. **Someday / maybe** page that stays out of Today and Upcoming. (S)
47. **Priority levels** beyond one flag (low/med/high). ⚠️ adds a control, keep it hidden. (M)
48. **Colors per category** (the accent exists, categories only have icons). (S)
49. **Tags** across categories. ⚠️ probably too much, check if you ever want it. (L)
50. **Drag a todo onto a tab** to move category. (M)
51. **Natural date picker**: "in 3 days", "next monday". (M)
61. ⭐ **Today list widget** with checkable rows. (L)
62. **Count widget** (1x1): number due today. (M)
63. **Per-category widget.** (M)
64. **Lock-screen widget** (Android 14+ allows). (L)
65. **Wear OS glance** or notification mirroring. (L)
66. **Google Assistant / voice intent**: "add to Momentum". (L)
67. **Calendar sync** (read-only export of dated todos). (L)
68. **App shortcut per category** (long-press icon). (M)
69. **Themed (Material You) app icon** for Android 13+. (S)
70. **Dynamic color** option using the wallpaper. (M)
71. ⭐ **Export / import JSON backup** to Files. (S/M) Data is local only; a lost phone loses everything.
72. ⭐ **Auto-backup to a folder** on a schedule. (M)

---

## Suggested first five (skips removed)

1. **Inline date words** (#3): faster entry, on-spec.
2. **Real reminder notifications** (#21, #22): time is currently only a label.
3. **Completion animation + haptic** (#81): daily-use feel.
4. **Undo for destructive actions** (#84).
5. **Schema migrations + tests** (#74) or **corruption recovery** (#78): cheap data safety now that backup (#71) is skipped.

## Probably skip

#35 subtasks, #57 month view, #100 stats. They add controls or screens and fight the "speed of entry" rule.
