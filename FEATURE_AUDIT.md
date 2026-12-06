# TODO app — source-code feature audit

This audit describes what is present in the uploaded `Design Premium TODO App.zip`. It distinguishes implemented source behaviour from platform work required for Android.

## 1. App structure

- React 19 + TypeScript + Vite application.
- Tailwind CSS 4 styling, Motion animations, Lucide icons.
- `src/app/PhoneApp.tsx` is the phone application shell; `src/app/Shell.tsx` selects the phone experience on narrow screens and the prototype/gallery/design-system experience on desktop.
- `src/lib/store.tsx` contains the central reducer, app state, persistence, migrations and per-account storage keys.
- `src/lib/types.ts` defines tasks, subtasks, priorities, recurrence, lists, birthdays, focus sessions, settings, routes, sheets and dialogs.

## 2. Main navigation and screens

Bottom tabs: **Today**, **Upcoming**, **Tasks**, **Focus**, **Settings**.

Additional pushed screens: **Task detail**, **Calendar**, **Lists**, **List detail**, **Insights/Analytics**, **Search**, **States & Feedback**, **Profile**, **Birthdays**.

The first-run flow includes **Splash**, **Welcome/Onboarding**, and authentication. Returning authenticated users go to Today.

## 3. Task management

The task model supports:
- Title and optional notes/details.
- Priority: high, medium, low, none.
- Due date, time and reminder flag.
- Repeat: none, daily, weekdays, weekly, monthly.
- Estimated duration and postpone count.
- Completion timestamp and subtasks.
- Task list/category association.

Task actions in the source include create, open detail, edit, complete/uncomplete, add/toggle subtasks, delete with undo, clear completed, reschedule and recurring-task generation when a recurring task is completed.

Create/edit sheets include task fields and selection controls. Task detail also offers a focus action. Tasks can be filtered by list and sorted; search matches task title, notes and list name, with smart filters for overdue, high priority, reminders and completed tasks.

## 4. Today and planning

- Today screen: greeting, daily progress, overdue/open tasks, upcoming items, productivity summary, birthday entry point, daily quote and saved/favourite quotes.
- Smart Next: ranks candidate tasks using priority, due date/time and estimated duration; suggestions can be dismissed for the day.
- Upcoming screen: future task overview and selectable days.
- Calendar: month navigation, day selection and tasks for the selected date.
- Daily Reset: review overdue/unfinished tasks and carry forward, reschedule or remove them.
- Evening check-in: review open tasks and move them to another date or dismiss the check-in for those tasks.

## 5. Focus timer

- Deep Focus, Short Break and Long Break modes.
- Start, pause, reset and skip controls.
- Optional task association.
- Sound choices: none, rain, forest and cafe.
- Session count and automatic short/long break progression after focus sessions.
- Focus time is recorded in the activity history and appears in Insights.

## 6. Lists and profile

- Default lists: Work, Personal, Health, Learning and Home.
- Custom lists with name, colour and icon.
- List-specific task view and task creation.
- Profile name, preset avatar or uploaded/cropped photo.
- Birthday records with month/day/year, on-day reminder and configurable advance notice.
- Favourite quotes are available from the profile area.

## 7. Insights

The analytics code derives:
- Weekly and monthly task-completion summaries and trends.
- Activity heatmap.
- Completion distribution by list (donut chart).
- Best weekday.
- Focus minutes over time.
- Total completed tasks and total focus time.
- Most-postponed tasks.

Statistics use the app's local activity history.

## 8. Settings

- Light, dark and system appearance.
- Notifications on/off, default reminder offset, evening check-in and time, birthday reminders and daily summary toggle.
- Week start day and 12/24-hour time format.
- Daily quote, haptic feedback and reduced-motion preferences.
- Daily completion goal and focus duration (15/25/45/60 minutes).
- Links to lists, birthdays, insights, calendar and States & Feedback.
- Reset app data.

## 9. Authentication and account data

The source includes Supabase email/password sign-in, sign-up, verification/resend, forgot/reset password and Google OAuth. It has stay-signed-in behaviour and password-strength feedback.

After sign-in, each account gets a separate local cache keyed by user ID. `src/lib/cloud.tsx` syncs tasks, lists, settings, profile, birthdays, history, favourite quotes and sample-cleanup state to the Supabase Edge Function endpoint. It tracks sync state, resolves local/cloud versions, supports import of older device data and can wipe the cloud copy.

The Android adaptation in this project adds a Capacitor browser-based Google OAuth flow with an Android deep-link return (`com.todo.app://auth/callback`). Supabase must allowlist that redirect URI.

## 10. Local persistence and date handling

- Device preferences are stored separately from task data.
- Signed-out local state and each signed-in account use distinct storage keys.
- The persisted schema has a version and migration/normalization path.
- Due dates are saved as offsets from a saved day and re-anchored when the app is reopened on a different date.
- A day-rollover action updates due offsets and can open Daily Reset when overdue work exists.
- Preview sample data is explicitly marked preview-only; the app has a cleanup flow for older sample content.

## 11. Notifications — source limitation

The uploaded source's `src/lib/notify.ts` implements a JavaScript scheduler for today's task reminders, evening check-in and birthday reminders. It uses the browser `Notification` API for system delivery when the document is hidden and an in-app banner for app-visible delivery. It does **not** contain Android `AlarmManager` or a Capacitor local-notifications plugin. Therefore dependable notifications while the Android app is terminated/backgrounded are not guaranteed by the uploaded source alone and need a native scheduling integration and device testing.

## 12. Android packaging changes in this project

- Capacitor wraps the existing built React app and packages `dist/` inside the APK; it does not replace the existing feature code with a separate simplified app.
- Android application ID: `com.todo.app`; display name: `TODO`.
- The original Android launcher icon density assets are retained and copied into the generated Android project during CI.
- The workflow generates the native Android project, syncs bundled web assets and builds a debug APK.
- The container used for this work does not have Android SDK/Gradle or dependency network access, so no compiled APK is claimed or attached. The GitHub Actions workflow is included to perform that real build on an Android-capable runner.
