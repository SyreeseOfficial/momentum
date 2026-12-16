# Momentum: 100 ideas

Rule from SPEC.md: **speed of entry beats everything.** Any idea that slows down adding a todo is marked ⚠️ and should change or die.

Effort: **S** = under an hour, **M** = an evening, **L** = a weekend+.
Top picks are starred ⭐ (best value for effort, fit the spec).

---

## A. Faster entry (the core)

15. **Recently used texts autocomplete** for repeat todos ("buy milk"). (M)

## B. Reminders and notifications

22. ⭐ **Notification actions**: Done, Snooze 1h, Tomorrow. (M)
23. **Daily morning digest**: "5 today, 2 overdue" at a time you pick. (M)
25. **Per-todo "remind me before"** (10 min, 1 hour, 1 day). (M)
26. **Snooze presets** in settings. (S)
27. **Quiet hours** with no reminders. (S)
28. **Date-only todos remind at a default time** (e.g. 9:00). (S)
29. **Lock-screen visible/hidden text** toggle for privacy. (S)
30. **Evening "plan tomorrow" prompt** that opens the list on Tomorrow. (S)

## C. The list and organizing

34. **Sort within section** option: manual, time, created. (S)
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
76. **Import from plain text / CSV.** (S)
77. **Optional sync** through a user-owned file (Syncthing/Drive folder), no server. (L)
78. **Corruption recovery**: keep last-good copy of data, restore if parse fails. (S)
80. **Data size / count readout** in settings. (S)

## G. Polish, feel, accessibility

85. **Font size setting** and respect for system font scale. (S)
86. **TalkBack labels audit** on all icon buttons and rows. (M)
88. **Large tap targets audit** (48dp minimum). (S)
89. **High-contrast theme** option. (S)
91. **Tablet / landscape layout.** (M)
94. **Keyboard shortcuts** for hardware keyboards (Enter, Ctrl+Enter). (S)
95. **Text selection in todo text** (copy a todo). (S)

## H. Insight, lightweight

All built (see Done).

---

## I. Round 2 (numbers 101-200)

New batch, kept separate from A-H. Same rules: ⚠️ = could slow entry, change or drop.

### I1. Entry and capture

101. **Keep the draft** if you leave the create screen mid-typing; restore it next time. (S)
102. **Add another** toggle: after Enter, stay on the create screen with an empty field for batch entry. (S)
103. **Multi-line paste preview**: "Add 5 todos?" with a count before splitting. (S)
104. **Auto-capitalize first letter** option. (S)
105. **Trim and collapse whitespace** on save, reject empty/whitespace-only. (S)
106. **Duplicate warning**: "Already have 'buy milk'" with Add anyway. ⚠️ must never block. (S)
107. **Smart quotes / emoji picker shortcut** on the keyboard row. (S)
108. **Inline time words with duration**: "call mom 30m" sets a reminder 30 minutes out. (M)
109. **Inline "every" words** that set a repeat ("every mon"). Pairs with recurring (#37). (M)
110. **Text templates**: saved todo blueprints ("Pack for trip" with subtasks). (M)
111. **Quick-add from notification shade** via inline reply text box. (M)
112. **Ctrl+V on a URL** fetches the page title as the todo text. ⚠️ needs network, must be async and optional. (M)
113. **Last-add memory of date chip**: optional "keep my last date chip" for batch planning. (S)
114. **Character count / soft length hint** when a todo gets very long, suggest moving to notes. (S)
115. **Swipe down on create screen to dismiss** without losing the draft. (S)

### I2. Reminders and notifications

116. **Repeat reminder until done** ("nag" every N minutes, capped at 3). (M)
117. **Smart snooze**: "later today" picks the next sensible hour, not a fixed 1h. (S)
118. **Custom snooze picker** via a bottom sheet from the notification. (M)
119. **Notification grouping** when 3+ fire at once (one summary, expand for each). (M)
120. **Reminder sound choice** per app, plus silent option. (S)
121. **Vibration pattern** setting for reminders. (S)
122. **Per-category notification channel** so Android lets you mute Work separately. (M)
123. **Reminder on exact alarm permission check**: warn if Android blocks exact alarms (Android 12+). (S)
124. **Reschedule all reminders after reboot / app update** health check; show "N reminders scheduled" in settings. (S)
125. **Test notification button** in settings. (S)
126. **Location reminder** ("when I get home"). ⚠️ needs permissions, heavy, maybe never. (L)
127. **Weekend mode**: different digest and quiet hours on Sat/Sun. (S)
128. **Focus-mode friendly**: respect Do Not Disturb, optional "break through for flagged". (M)
129. **Missed reminder list**: reminders that fired while the phone was off appear as a banner on open. (M)
130. **Tap notification opens that todo** in edit, not just the app. (S)

### I3. The list and UI

131. **Compact vs comfortable row density** setting. (S)
132. **Show notes preview** as one faded line under the title (toggle). (S)
133. **Subtask progress** badge on the row ("2/5"). (S)
134. **Row long-press menu** collecting Duplicate, Move, Flag, Date, Delete in one place. (M)
135. **Pull to refresh** re-runs sections and midnight rollover. (S)
136. **Scroll to top** when tapping the active tab. (S)
137. **Sticky section headers** while scrolling. (S)
138. **Count badges on tabs** (how many due today per category). (S)
139. **"Next up" highlight**: the soonest dated todo gets a subtle accent. (S)
140. **Swipe between categories wraps around** (last to first). (S)
141. **Empty category illustration/copy** that suggests one action. (S)
142. **Tab strip reorder** by long-press and drag. (M)
143. **Category icon picker** with search. (S)
144. **Sort todos with no date by newest first** option. (S)
145. **Compact "today" header summary** ("3 left, next at 2:00 pm"). (S)

### I4. Dates and time

146. **Smart "Tonight"** preset that adapts to the current time. (S)
147. **"In X" quick chips** (1h, 3h) for same-day reminders. (S)
148. **Date picker shows weekday names** and week numbers. (S)
149. **Holiday-aware presets**: skip to the next work day. (M)
150. **"Next occurrence" display** on recurring todos. Needs #37. (S)
151. **Overdue grace period**: don't turn red until the next day for date-only todos. (S)
152. **Today section split** into Morning / Afternoon / Evening / Anytime. (M)
153. **Time-block view**: day timeline showing todos with times. (L)
154. **Estimate duration** on a todo (edit screen only), total shows on Today. (M)
155. **Calendar week strip** at the top of Today for quick day jumps. (M)

### I5. Data, storage, back end

156. **Move storage from JSON blob to SQLite** (expo-sqlite) once todo count grows. (L)
157. **Debounced writes** so rapid edits don't hammer storage. (S)
158. **Atomic save**: write temp file then rename, so a crash never corrupts data. (S)
159. **Stable IDs** (ulid/uuid) audit; no index-based references anywhere. (S)
160. **Soft-delete everywhere** with `deletedAt` so sync/merge is possible later. (M)
161. **`updatedAt` on every field change** for conflict resolution. (S)
162. **Per-field change log** (last 20 edits) for recovery after a bad bulk action. (M)
163. **Export diagnostics bundle** (settings, counts, version, no todo text). (S)
164. **Import with merge vs replace** choice and a dry-run summary. (M)
165. **Encrypted backup** with a passphrase. (M)
166. **Share a single todo or list** as plain text. (S)
167. **Scheduled local snapshots**: keep last 7 dailies in app storage, restore from settings. (M)
168. **Storage migration runner** that logs each step and can roll back one version. (M)
169. **Cap and compact history**: prune completion records older than N months. (S)
170. **Offline-first CRDT sync** (long term, only if multi-device is ever wanted). (L)

### I6. Performance and code health

171. **Memoize row components** and verify with a 2,000-todo stress test. (S)
172. **FlashList instead of FlatList** if long lists stutter. (M)
173. **Cold start timing log** (dev only) to guard the "opens instantly" feel. (S)
174. **Lazy-load screens** (calendar, review, history) off the launch path. (S)
175. **Unit tests for date-word parser** with a table of phrases and edge cases (midnight, DST, "next fri"). (S)
176. **Unit tests for section grouping** across timezones and week starts. (S)
177. **Error boundary** around each screen with a "copy error" button and safe reload. (S)
178. **Crash-safe action queue** for undo so a kill mid-action doesn't lose state. (M)
179. **One date utility module**; ban raw `new Date()` math elsewhere (lint rule). (S)
180. **Typed settings schema** with defaults merged on load so new settings never crash old data. (S)

### I7. Accessibility, polish, feel

181. **Dynamic haptic strength** setting (light / medium / off per action type). (S)
182. **Sound on complete** (soft click), off by default. (S)
183. **Confetti-free micro-celebration** for clearing Today (quiet, one line). ⚠️ keep no-guilt tone. (S)
184. **Predictive back gesture** support (Android 14+). (S)
185. **Edge-to-edge layout** with proper insets on gesture nav. (S)
186. **Screen-reader order audit** so rows read: text, date, flag, category. (S)
187. **Focus ring / D-pad navigation** for hardware keyboards and Android TV-style input. (M)
188. **Dark/light schedule** (sunset auto) instead of only system. (S)
189. **Accent color picker** from a small curated palette. (S)
190. **Haptic on long-press hold** with a progress ring on hold-to-delete so it's discoverable. (S)

### I8. Android integration and extras

191. **Share todo list out** via Android share sheet as text. (S)
192. **Open-with / deep links** (`momentum://add?text=...`) for Tasker, Shortcuts, automation apps. (S)
193. **Tasker / intent broadcast** for add and complete. (M)
194. **Direct Share target** for a chosen category. (M)
195. **Material You widget colors** that follow the theme. (M)
196. **Notification shade "Done today" progress** as a low-priority ongoing notification (opt-in). (M)
197. **Bluetooth/car mode**: read today's list aloud via TTS. (M)
198. **Photo attachment** on a todo (edit screen only). (M)
199. **Share-to-Momentum from Chrome with page title + URL** as todo and note. (S)
200. **App lock** (biometric) for privacy; off by default. ⚠️ must not delay entry from notification/widget. (M)

---

## Done

Built. Numbers kept so old references still work.

3. ⭐ **Inline date words**: type "tomorrow", "fri", "3pm" at the end of text and it sets date/time, then strips the words. (M) _Parsed on add, hinted live under the controls; chips lose to typed words._
12. **Paste a bulleted/numbered list** and strip the `-`, `•`, `1.` prefixes. (S) _Strips `-`, `•`, `1.` and `[ ]` prefixes; each pasted line becomes a todo._
14. **Haptic tick on add** so you know it worked without looking. (S) _Light tick via expo-haptics._
16. **Date presets row**: Today, Tomorrow, Next week, Weekend. (S)
17. **Time presets**: Morning, Afternoon, Evening (9:00, 14:00, 19:00, editable). (S)
21. ⭐ **Real reminder notification at the todo's time.** (M) _Scheduled at the todo's date + time._
24. **Overdue nudge** once a day, not a stream. (S) _One a day at your nudge time, only while something is overdue._
33. **Collapsible sections** (remember collapsed state). (S) _Fold state saved in settings; folds are ignored while a filter is on._
35. **Subtasks / checklist inside a todo.** ⚠️ keep optional, hidden at creation. (L) _Edit screen only, hidden at creation._
36. **Notes field** on a todo, edit screen only. (S) _Edit screen only. No icon on the row._
44. **Filter chips**: Overdue, Flagged, No date. (S) _Combine (AND). Visible Clear all filters per SPEC. Current view only, not saved._
52. **Week start day** setting. (S) _Phone / Sun / Mon / Sat. Drives the calendar grid and the Next week preset._
53. **12h/24h follows system** for time labels. (S) _Reads the phone's real clock setting via expo-localization._
54. **Relative labels** ("in 2 days", "3 days overdue"). (S) _Rows show '3 days overdue' and 'in 2 days'; the edit screen keeps the plain date._
57. **Calendar month view** with dots on days that have todos. (L) _Hamburger menu, Calendar. Tap a day to list it; add bar pre-fills that day._
75. **Export as Markdown** (an Obsidian-friendly checklist). (S) _Settings, Export as Markdown._
79. **Trash** with 30-day restore for deleted todos. (M) _Trash screen, 30-day restore._
81. ⭐ **Completion animation** (check fills, row collapses, small haptic). (S) _Check fills, row folds, haptic._
82. **Satisfying empty "all done" state** for Today. (S) _Empty states for Today and All done._
83. **Streak / done-today counter** in the header. ⚠️ keep quiet, no guilt. (S) _Quiet subtitle: done today, streak from 2 days._
84. **Undo for every destructive action** (delete, clear completed, category delete). (M) _Undo toast (UndoHost)._
87. **Reduce-motion respect** for page swipe and dots. (S) _Reduced motion respected in rows, press, empty state._
90. **AMOLED black dark theme.** (S) _Settings toggle._
92. **Haptics toggle** in settings. (S) _Settings toggle._
93. **Onboarding-free first run** with one sample todo that teaches swipe + select. (S) _One sample todo._
96. **Linkify URLs, phones** in todo text; tap to open. (S) _Links in todo text open on tap._
97. **Weekly review screen**: done this week, still overdue, one-tap reschedule. (M) _Review screen._
98. **Completion history** list (what did I finish last Tuesday?). (S) _History screen._
99. **Stale todo hint**: flag items sitting 30+ days untouched, offer delete/someday. (M) _Review shows items untouched 30+ days._
100. **Simple stats** (done per week bar chart). ⚠️ low value for a solo app, do last. (M) _History shows done per week._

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

## Suggested next

1. **Notification actions** (#22): Done, Snooze, Tomorrow. Reminders exist, this finishes them.
2. **Schema migrations + tests** (#74) or **corruption recovery** (#78): cheap data safety.
3. **One-tap "Move all overdue to today"** (#55).
4. **Date-only reminders at a default time** (#28).
5. **Quiet hours** (#27).
