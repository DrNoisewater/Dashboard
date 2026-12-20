# Handoff notes

Short notes for the next session. Older history goes in git log, not here.

## 2026-12-20: polish pass

**Collector (`scripts/collect.mjs`, `collect.yml`)**
- Fixed a commit loop: each `data.json` commit changed this repo's own push date, last commit, build and activity, so every 3-hour run committed again. For the dashboard's own repo (`GITHUB_REPOSITORY`), the job now uses the last commit by a person: its date and message, the builds of that commit (not scheduled or manual runs, and not this run), and weekly activity counted from commits by people, with weeks starting on Sunday (UTC).
- Fetches time out after 30s and retry. Paging stops cleanly on an error.
- Workflow: checkout/setup-node v5, Node 24, 15-minute timeout, rebase and retry if a push races a person's push.

**Page (`index.html`)**
- Language bars were drawn as tall blocks because the toolbar's class `.bar` clashed with them. The toolbar is now `.toolbar`.
- Repaints no longer replay the tile pop-in and water fill (search, sync, save). They still play on first load and on a filter or sort change. A saved stage change refills just that tile.
- The detail panel redraws only its hero and form, so the live-preview iframe no longer reloads on every stage click.
- Added: closing with unsaved edits asks first, Ctrl/Cmd+Enter saves, rename/symbol/one-liner/key facts for existing projects, linking repos by `owner/name` or URL, and a warning when the browser's storage is full (the edit is not lost silently).
- Other tabs' edits are picked up. Data refreshes when the tab is shown again and every 5 minutes (still cached for 15). The "… ago" labels tick.
- The backup box is only filled while it's open, because a board with screenshots is large.
- Smoother: the background is on a fixed layer (no repaint on scroll), animations pause behind the open panel, and the scrollbar gutter is kept so the page doesn't shift when the panel opens.
- Screenshots are stored as WebP where the browser supports it (JPEG otherwise), at most 1400px wide.
- Archived repos are left out of "Needs attention" and "New on GitHub".

**Not done / ideas**
- `data.json` has no private repos: the `NW_TOKEN` secret isn't set (see README, One-time setup).
- Screenshots still live in localStorage (about 5 MB per site). Moving them to IndexedDB would lift the limit, but it changes where saved data lives, so it needs care.
