#!/usr/bin/env node
/**
 * edit-incidents.js - format-preserving edits of data/incidents/*.json.
 *
 * Never round-trip an incident file through JSON.parse + JSON.stringify: the files
 * carry CRLF line ends and inline arrays, a rewrite would touch every line. This tool
 * rewrites only the raw text span of the values that change.
 *
 * Usage:
 *   node scripts/workflows/edit-incidents.js <patch.js> --check [slug-part ...]
 *   node scripts/workflows/edit-incidents.js <patch.js> [slug-part ...]
 *
 * patch.js exports one function per incident:
 *   module.exports = {
 *     '<full-slug>': d => {
 *       d.name('Titel', 'Title');
 *       d.sub('description_de', [['old text', 'new text']]);   // old text must occur exactly once
 *       d.tl(2, { date: '2026-05', sub_de: [['old', 'new']] }); // timeline entry by index
 *       d.srcAdd(url, publisher, date, type, title);
 *     }
 *   };
 *
 * The base fields (name, description, title) always follow their _de variant. Every
 * changed file gets asm:metadata.lastUpdated = today and is run through
 * validate-timelines.js. With --check nothing is written.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.join(ROOT, 'data', 'incidents');
const TL = 'asm:reverseTimeline';
const SRC = 'asm:sources';
const SMART_CHARS = /[\u2010-\u2015\u2018-\u201F\u2026\u00AD\u200B\uFEFF\u202F\u00A0]/;

/** Minimal JSON scanner: returns a tree of {start, end} positions of every value. */
function scan(text) {
  let i = 0;
  const skipSpace = () => { while (/\s/.test(text[i])) i++; };
  const readString = () => {
    const start = i++;
    while (text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
    i++;
    return start;
  };
  const readValue = () => {
    skipSpace();
    const node = { start: i, kids: null, type: 'plain' };
    if (text[i] === '{') {
      node.type = 'object';
      node.kids = {};
      node.order = [];
      i++;
      skipSpace();
      while (text[i] !== '}') {
        skipSpace();
        const keyStart = readString();
        const key = JSON.parse(text.slice(keyStart, i));
        skipSpace();
        i++; // colon
        const value = readValue();
        value.keyStart = keyStart;
        node.kids[key] = value;
        node.order.push(key);
        skipSpace();
        if (text[i] === ',') { i++; skipSpace(); }
      }
      i++;
    } else if (text[i] === '[') {
      node.type = 'array';
      node.kids = [];
      i++;
      skipSpace();
      while (text[i] !== ']') {
        node.kids.push(readValue());
        skipSpace();
        if (text[i] === ',') { i++; skipSpace(); }
      }
      i++;
    } else if (text[i] === '"') {
      readString();
    } else {
      while (i < text.length && !/[,\]}\s]/.test(text[i])) i++;
    }
    node.end = i;
    return node;
  };
  return readValue();
}

class IncidentDoc {
  constructor(slug) {
    this.slug = slug;
    this.file = path.join(DIR, slug + '.json');
    this.raw = this.original = fs.readFileSync(this.file, 'utf8');
    this.eol = this.raw.includes('\r\n') ? '\r\n' : '\n';
    this.changes = 0;
  }

  /** Current state as a plain object (read-only copy). */
  get json() { return JSON.parse(this.raw); }

  // ---- generic operations; p is a path such as ['asm:sources', 0, 'date']
  node(p) {
    let n = scan(this.raw);
    for (const key of p) {
      n = n.kids[key];
      if (!n) throw new Error('path not found: ' + p.join('/'));
    }
    return n;
  }
  indentAt(pos) {
    const lineStart = this.raw.lastIndexOf('\n', pos - 1) + 1;
    return this.raw.slice(lineStart).match(/^[ \t]*/)[0];
  }
  serialize(value, indent, inline) {
    if (inline && Array.isArray(value) && value.every(x => typeof x !== 'object')) {
      return '[' + value.map(x => JSON.stringify(x)).join(', ') + ']';
    }
    return JSON.stringify(value, null, 2).replace(/\n/g, this.eol + indent);
  }
  splice(start, end, text) {
    this.raw = this.raw.slice(0, start) + text + this.raw.slice(end);
    this.changes++;
    return this;
  }
  set(p, value) {
    const parent = this.node(p.slice(0, -1));
    const key = p[p.length - 1];
    if (parent.type === 'object' && !parent.kids[key]) return this.addKey(p, value);
    const n = parent.kids[key];
    const old = this.raw.slice(n.start, n.end);
    if (JSON.stringify(JSON.parse(old)) === JSON.stringify(value)) return this;
    const inline = !old.includes('\n') && old !== '[]';
    return this.splice(n.start, n.end, this.serialize(value, this.indentAt(n.start), inline));
  }
  addKey(p, value, after) {
    const parent = this.node(p.slice(0, -1));
    const ref = parent.kids[after] || parent.kids[parent.order[parent.order.length - 1]];
    const indent = this.indentAt(ref.keyStart);
    const key = JSON.stringify(p[p.length - 1]);
    return this.splice(ref.end, ref.end, ',' + this.eol + indent + key + ': ' + this.serialize(value, indent));
  }
  push(p, value) {
    const list = this.node(p);
    if (!list.kids.length) return this.set(p, [value]);
    const last = list.kids[list.kids.length - 1];
    const indent = this.indentAt(last.start);
    return this.splice(last.end, last.end, ',' + this.eol + indent + this.serialize(value, indent));
  }
  insert(p, index, value) {
    const list = this.node(p);
    if (index >= list.kids.length) return this.push(p, value);
    const at = list.kids[index];
    const indent = this.indentAt(at.start);
    return this.splice(at.start, at.start, this.serialize(value, indent) + ',' + this.eol + indent);
  }
  del(p, index) {
    const list = this.node(p);
    if (list.kids.length === 1) return this.set(p, []);
    return index < list.kids.length - 1
      ? this.splice(list.kids[index].start, list.kids[index + 1].start, '')
      : this.splice(list.kids[index - 1].end, list.kids[index].end, '');
  }

  // ---- incident helpers
  replaceOnce(text, pairs, where) {
    for (const [from, to] of pairs) {
      const hits = text.split(from).length - 1;
      if (hits !== 1) throw new Error(where + ': "' + from.slice(0, 50) + '" found ' + hits + ' times');
      text = text.replace(from, () => to);
    }
    return text;
  }
  name(de, en) { return this.set(['name'], de).set(['name_de'], de).set(['name_en'], en); }
  desc(de, en) { return this.set(['description'], de).set(['description_de'], de).set(['description_en'], en); }
  sub(field, pairs) {
    const text = this.replaceOnce(this.json[field], pairs, field);
    this.set([field], text);
    return /_de$/.test(field) ? this.set([field.slice(0, -3)], text) : this;
  }
  /** Change timeline entry i. sub_de / sub_en replace passages in its description. */
  tl(i, change) {
    for (const [key, value] of Object.entries(change)) {
      const isSub = key === 'sub_de' || key === 'sub_en';
      const field = isSub ? 'description' + key.slice(3) : key;
      const text = isSub ? this.replaceOnce(this.json[TL][i][field], value, 'timeline ' + i) : value;
      this.set([TL, i, field], text);
      if (field === 'title_de' || field === 'description_de') this.set([TL, i, field.slice(0, -3)], text);
    }
    return this;
  }
  tlAdd(i, e) {
    return this.insert([TL], i, {
      date: e.date, phase: e.phase,
      title: e.title_de, description: e.description_de,
      title_de: e.title_de, description_de: e.description_de,
      title_en: e.title_en, description_en: e.description_en,
      sources: e.sources
    });
  }
  tlDel(i) { return this.del([TL], i); }
  srcIndex(url) {
    const k = this.json[SRC].findIndex(s => s.url === url);
    if (k < 0) throw new Error('source not found: ' + url);
    return k;
  }
  src(url, change) {
    const k = this.srcIndex(url);
    const before = this.json[SRC][k];
    for (const [key, value] of Object.entries(change)) {
      this.set([SRC, k, key], value);
      if (key !== 'title') continue;
      for (const lang of ['title_de', 'title_en']) if (lang in before) this.set([SRC, k, lang], value);
    }
    return this;
  }
  srcAdd(url, publisher, date, type, title) {
    if (this.json[SRC].some(s => s.url === url)) throw new Error('source already listed: ' + url);
    return this.push([SRC], { url, title, publisher, date, type, 'asm:linkHealth': 'ok', title_de: title, title_en: title });
  }
  srcDel(url) { return this.del([SRC], this.srcIndex(url)); }
  rights(de, en) {
    return this.set(['asm:affectedRights'], de).set(['asm:affectedRights_de'], de).set(['asm:affectedRights_en'], en);
  }
  types(list) { return this.set(['asm:incidentType'], list); }
  meta(change) {
    for (const [key, value] of Object.entries(change)) this.set(['asm:metadata', key], value);
    return this;
  }

  /** Throws if the edited file breaks a rule the validator does not cover. */
  check() {
    const j = this.json;
    const smart = JSON.stringify([j.name_de, j.name_en, j.description_de, j.description_en, j[TL]]).match(SMART_CHARS);
    if (smart) throw new Error('typographic character U+' + smart[0].charCodeAt(0).toString(16));
    if (j.name_de && j.name !== j.name_de) throw new Error('name differs from name_de');
    if (j.description_de && j.description !== j.description_de) throw new Error('description differs from description_de');
    if (this.eol === '\r\n' && /[^\r]\n/.test(this.raw)) throw new Error('mixed line ends');
  }
}

function main() {
  const [patchFile, ...rest] = process.argv.slice(2);
  if (!patchFile) {
    console.error('Usage: node scripts/workflows/edit-incidents.js <patch.js> [--check] [slug-part ...]');
    process.exit(2);
  }
  const patch = require(path.resolve(patchFile));
  const dryRun = rest.includes('--check');
  const only = rest.filter(a => !a.startsWith('--'));
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const written = [];

  for (const [slug, edit] of Object.entries(patch)) {
    if (only.length && !only.some(part => slug.includes(part))) continue;
    try {
      const doc = new IncidentDoc(slug);
      edit(doc);
      if (doc.raw === doc.original) { console.log('unchanged  ' + slug); continue; }
      const changes = doc.changes;
      doc.meta({ lastUpdated: today });
      doc.check();
      if (!dryRun) { fs.writeFileSync(doc.file, doc.raw); written.push(slug); }
      console.log((dryRun ? 'would edit ' : 'edited     ') + slug + ' (' + changes + ' places)');
    } catch (e) {
      process.exitCode = 1;
      console.log('FAILED     ' + slug + ': ' + e.message);
    }
  }
  if (!written.length) return;
  const run = spawnSync(process.execPath, ['scripts/validate-timelines.js', '--stdin'],
    { cwd: ROOT, encoding: 'utf8', input: written.join('\n') });
  console.log((run.stdout + run.stderr).trim());
  if (run.status) process.exitCode = 1;
}

module.exports = { IncidentDoc, scan };
if (require.main === module) main();
