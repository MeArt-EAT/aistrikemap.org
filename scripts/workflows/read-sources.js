#!/usr/bin/env node
/**
 * read-sources.js - checks many source pages at once and prints short passages
 * around search patterns, so a claim can be compared with its source without a web
 * search and without loading whole articles.
 *
 * Usage: one page per line on stdin, patterns are regular expressions (case-insensitive):
 *   node scripts/workflows/read-sources.js <<'EOF'
 *   uber https://example.org/article :: 825 million ;; August 2026
 *   EOF
 *
 * Output per page: status, publication date, title, text length, passages.
 * Environment: WIDTH = characters around a hit (170), HITS = passages per pattern (1).
 *
 * Rules: output goes to the terminal only, page content is never written to disk.
 * Pages that refuse automated reading (401, 403, 406, 429) are left alone; only pages
 * that no longer exist are looked up in the Internet Archive. PDFs are not parsed.
 */
'use strict';
const fs = require('fs');

const WIDTH = Number(process.env.WIDTH || 170);
const HITS = Number(process.env.HITS || 1);
const PARALLEL = 8;
const MAX_CHARS = 3e6;
const LEAVE_ALONE = [200, 202, 401, 403, 406, 429];
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; SourceCheck/1.0)',
  'Accept': 'text/html,*/*',
  'Accept-Language': 'en,de;q=0.8'
};

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"' };
function decode(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (_, name) => ENTITIES[name.toLowerCase()] || ' ');
}

function visibleText(html) {
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header|form)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decode(body).replace(/\s+/g, ' ').trim();
}

async function load(url, timeout) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { redirect: 'follow', signal: ctrl.signal, headers: HEADERS });
    const type = res.headers.get('content-type') || '';
    const readable = !/pdf|image|octet/.test(type);
    return { status: res.status, body: readable ? (await res.text()).slice(0, MAX_CHARS) : '' };
  } finally {
    clearTimeout(timer);
  }
}

async function loadFromArchive(url) {
  try {
    const answer = await load('https://archive.org/wayback/available?url=' + encodeURIComponent(url), 14000);
    const copy = JSON.parse(answer.body).archived_snapshots.closest;
    if (!copy) return null;
    const page = await load(copy.url.replace(/^http:/, 'https:'), 20000);
    return page.status === 200 && page.body ? { ...page, taken: copy.timestamp.slice(0, 8) } : null;
  } catch (e) {
    return null;
  }
}

function passages(text, pattern) {
  let re;
  try { re = new RegExp(pattern, 'gi'); } catch (e) { return ['  invalid pattern: ' + pattern]; }
  const hits = [...text.matchAll(re)];
  if (!hits.length) return ['  -- /' + pattern + '/ no hit'];
  const out = [];
  let last = -Infinity;
  for (const hit of hits) {
    if (hit.index - last < WIDTH * 1.6) continue;
    if (out.length === HITS) break;
    last = hit.index;
    const part = text.slice(Math.max(0, hit.index - WIDTH), hit.index + WIDTH + 60);
    out.push('  + /' + pattern + '/ (' + hits.length + ') ...' + part + '...');
  }
  return out;
}

async function report(line) {
  const [head, patterns = ''] = line.split(' :: ');
  const [id, url] = head.split(/\s+/);
  let page;
  let note = '';
  try {
    page = await load(url, 14000);
  } catch (e) {
    page = { status: (e.cause && e.cause.code) || e.name, body: '' };
  }
  if (!LEAVE_ALONE.includes(page.status)) {
    const copy = await loadFromArchive(url);
    if (copy) {
      note = ' [direct: ' + page.status + ', read from the archive copy of ' + copy.taken + ']';
      page = copy;
    }
  }
  const text = visibleText(page.body);
  const title = decode((page.body.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || ['', ''])[1]).replace(/\s+/g, ' ').trim();
  const dates = [...page.body.matchAll(/(?:article:published_time|datePublished|publish[-_]?date)["']?\s*(?:content=|:)\s*["']([^"']{6,35})["']/gi)]
    .map(m => m[1].slice(0, 10));
  const lines = ['', '### ' + [id + ' ' + page.status + note, [...new Set(dates)].slice(0, 2).join(',') || '-',
    title.slice(0, 110), text.length + ' chars', url].join(' | ')];
  for (const p of patterns.split(' ;; ').map(s => s.trim()).filter(Boolean)) lines.push(...passages(text, p));
  return lines.join('\n');
}

(async () => {
  const jobs = fs.readFileSync(0, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  const results = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < jobs.length) {
      const k = next++;
      results[k] = await report(jobs[k]);
    }
  }));
  console.log(results.join('\n'));
})();
