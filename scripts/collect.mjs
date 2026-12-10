// Gathers the status of every repo into data.json for the dashboard.
// Run by .github/workflows/collect.yml; locally: GH_TOKEN=... node scripts/collect.mjs
// With the NW_TOKEN secret (read-only fine-grained token) private repos are included;
// with only the built-in token, public repos are.
import {readFile, writeFile} from 'node:fs/promises';

const USER = process.env.GH_USER || 'DrNoisewater';
const TOKEN = process.env.GH_TOKEN || '';
const OUT = process.env.OUT || 'data.json';
// What a private repo shares on the (public) dashboard: 'basic' leaves out descriptions and
// commit messages, 'hide' leaves private repos out entirely, 'full' includes everything.
const PRIVATE = process.env.PRIVATE || 'basic';

const H = {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'noisewater-hq'};
if (TOKEN) H.Authorization = `Bearer ${TOKEN}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(path, allow = []) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`https://api.github.com${path}`, {headers: H});
    if (r.status === 202) { await sleep(4000); continue; }          // stats still being computed
    if (r.ok) return r.status === 204 ? null : r.json();
    if (allow.includes(r.status)) return null;
    if ((r.status === 403 || r.status === 429) && r.headers.get('x-ratelimit-remaining') === '0') throw new Error('GitHub rate limit reached');
    if (r.status >= 500) { await sleep(2000); continue; }
    throw new Error(`${r.status} on ${path}`);
  }
  return null;
}
const safe = async (p, allow) => { try { return await api(p, allow); } catch (e) { console.warn('  skip:', e.message); return null; } };

async function paged(path) {
  const out = [];
  for (let page = 1; page < 10; page++) {
    const r = await api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    out.push(...r);
    if (r.length < 100) break;
  }
  return out;
}

async function listRepos() {
  if (TOKEN) {
    const me = await safe('/user', [401, 403]);
    if (me && me.login && me.login.toLowerCase() === USER.toLowerCase()) {
      console.log(`Signed in as ${me.login}: including private repos (${PRIVATE})`);
      return paged('/user/repos?affiliation=owner&sort=pushed');
    }
  }
  console.log('No personal token: public repos only');
  return paged(`/users/${USER}/repos?type=owner&sort=pushed`);
}

const ciState = run => !run ? null
  : run.status !== 'completed' ? 'running'
  : run.conclusion === 'success' ? 'pass'
  : ['failure', 'timed_out', 'startup_failure', 'action_required'].includes(run.conclusion) ? 'fail'
  : 'other';

async function detail(r) {
  const full = r.full_name, basic = r.private && PRIVATE === 'basic';
  const [rel, pulls, commits, runs, part] = await Promise.all([
    safe(`/repos/${full}/releases/latest`, [404]),
    safe(`/repos/${full}/pulls?state=open&per_page=100`, [403, 404]),
    safe(`/repos/${full}/commits?per_page=1`, [404, 409]),
    safe(`/repos/${full}/actions/runs?per_page=1&branch=${encodeURIComponent(r.default_branch || 'main')}`, [403, 404]),
    safe(`/repos/${full}/stats/participation`, [403, 404, 422]),
  ]);
  const prs = Array.isArray(pulls) ? pulls.length : 0;
  const c = Array.isArray(commits) ? commits[0] : null;
  const run = runs && runs.workflow_runs && runs.workflow_runs[0];
  return {
    name: r.name,
    lang: r.language || '',
    desc: basic ? '' : r.description || '',
    created: (r.created_at || '').slice(0, 10),
    pushed: (r.pushed_at || '').slice(0, 10),
    pushedAt: r.pushed_at || '',
    stars: r.stargazers_count || 0,
    pages: r.has_pages ? 1 : 0,
    home: r.homepage || '',
    priv: r.private ? 1 : 0,
    fork: r.fork ? 1 : 0,
    archived: r.archived ? 1 : 0,
    issues: Math.max(0, (r.open_issues_count || 0) - prs),
    prs,
    release: rel ? {tag: rel.tag_name, date: (rel.published_at || '').slice(0, 10), url: rel.html_url,
      downloads: (rel.assets || []).reduce((n, a) => n + (a.download_count || 0), 0)} : null,
    commit: c ? {msg: basic ? '' : String(c.commit.message).split('\n')[0].slice(0, 120), date: (c.commit.author?.date || c.commit.committer?.date || '').slice(0, 10), url: c.html_url} : null,
    ci: run ? {state: ciState(run), name: run.name, url: run.html_url, date: (run.updated_at || run.created_at || '').slice(0, 10)} : null,
    weeks: part && Array.isArray(part.all) ? part.all : null,
  };
}

const list = (await listRepos()).filter(r => !(r.private && PRIVATE === 'hide'));
const repos = {};
for (let i = 0; i < list.length; i += 5) {
  const batch = await Promise.all(list.slice(i, i + 5).map(detail));
  for (const d of batch) { repos[d.name] = d; console.log(`${d.name}: ${d.release ? d.release.tag : 'no release'}, CI ${d.ci ? d.ci.state : '—'}, ${d.issues} issues, ${d.prs} PRs`); }
}
const sorted = Object.fromEntries(Object.entries(repos).sort(([a], [b]) => a.localeCompare(b)));

let old = null;
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
if (old && JSON.stringify(old.repos) === JSON.stringify(sorted)) {
  console.log('No changes since the last run');
} else {
  await writeFile(OUT, JSON.stringify({generated: new Date().toISOString(), user: USER, repos: sorted}, null, 1) + '\n');
  console.log(`Wrote ${OUT}: ${list.length} repos`);
}
