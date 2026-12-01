# Prep Planner

A personal planner for job-change preparation. Monthly goals per prep area, a daily task list for each week, completion tracking, weekly review notes, and automatic carry-over of unfinished tasks into the next week.

- **Frontend:** React + Vite
- **Storage:** Netlify Blobs through one Netlify Function (`/api/state`), cached in the browser (localStorage) so it also works offline
- **Hosting:** Netlify, auto-deployed from GitHub

## Deploy (GitHub + Netlify)

1. Extract the zip. Open a terminal in the `prep-planner` folder.
2. Create an empty repository on GitHub (for example `prep-planner`). Do not add a README or .gitignore there.
3. Push the code:
   ```
   git init
   git add .
   git commit -m "Prep Planner"
   git branch -M main
   git remote add origin https://github.com/<your-username>/prep-planner.git
   git push -u origin main
   ```
4. In Netlify: **Add new project → Import an existing project → GitHub**, then pick the repository.
5. The build settings come from `netlify.toml` (build command `npm run build`, publish folder `dist`, functions folder `netlify/functions`). Leave them as they are and click **Deploy**.
6. When the deploy finishes, open the site URL. The status pill at the top right should show **Synced**.
7. Optional: **Project configuration → Domain management** lets you rename the site to something like `my-prep-planner.netlify.app`.

## Check that data is stored online

1. Add a prep area in **Settings** and a task in **Today**.
2. Open the same site URL on another device or browser. The area and task should appear.

## Optional passphrase

You said security is not a concern, so this is off by default. To turn it on later: **Project configuration → Environment variables → Add** `APP_PASSPHRASE` with a value, then redeploy. Each device asks for it once.

## Run locally (optional)

```
npm install
npx netlify-cli dev
```

Plain `npm run dev` also works, but there is no server storage then. The status pill shows **Offline** and data stays in that browser.

## How the app works

- **Today:** tick off today's tasks. Missed tasks from earlier this week can be moved to today. Banners remind you to plan next week and next month.
- **Week:** a card for every day, with a task list on each. The month's goals are shown above for reference. Click a task title to edit it, move it to another day, or delete it.
- **Month:** a theme, one goal box per prep area, and milestones. "Start from last month's plan" copies the previous month.
- **Review:** completion by area, a six-week trend, the tasks not finished, and your review notes for the week.
- **Settings:** week start day (changeable any time), prep areas with colours, download or restore a JSON backup.

### Carry-over

When a new week begins, unfinished tasks from earlier weeks are copied to the first day of the new week and marked with ↻. The original stays unfinished in its own week, so that week's review stays honest. Delete any carried task you want to drop.

### Changing the week start day

Tasks keep their dates, so only the grouping into weeks changes. Review notes stay attached to the week-start date they were written under.

### Sync across devices

Every change saves to the server after a short pause. If two devices edit at the same time, the app asks which version to keep instead of silently overwriting.
