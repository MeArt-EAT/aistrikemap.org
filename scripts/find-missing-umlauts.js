#!/usr/bin/env node
/**
 * scripts/find-missing-umlauts.js
 *
 * Lists German display words written with ae/oe/ue/ss whose proper spelling
 * (ä/ö/ü/ß) occurs elsewhere in the corpus. The fixer and the audit only know
 * the words in their lists; this finds the ones they do not know yet.
 *
 * Read-only. Read the hits by eye: English quotes ("sued") and real double
 * spellings ("Masse"/"Maße", "Busse") are reported too. Then add the real ones to
 * data/translit-extra-map.json and run fix-umlaut-transliterations.js.
 *
 * Usage: node scripts/find-missing-umlauts.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data', 'incidents');
// English fields, identifiers, addresses and source titles are not German display text.
const SKIP_KEY = /_en$|^@|url|asm:relatedIncidents|mergedInto|mergedFrom|publisher|researcher|asm:metadata/i;
const WORD = /[A-Za-zÄÖÜäöüß]+/g;

const texts = [];
function collect(node, file, trail) {
  if (typeof node === 'string') {
    if (!/^https?:/.test(node)) texts.push([file, node]);
  } else if (node && typeof node === 'object') {
    for (const key of Object.keys(node)) {
      if (SKIP_KEY.test(key) || (/^title/.test(key) && trail.includes('asm:sources'))) continue;
      collect(node[key], file, trail.concat(key));
    }
  }
}
for (const file of fs.readdirSync(DIR).filter(f => f.endsWith('.json'))) {
  collect(JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')), file, []);
}

const words = new Map(); // word -> [count, file, snippet]
const known = new Set();
for (const [file, text] of texts) {
  for (const m of text.matchAll(WORD)) {
    known.add(m[0].toLowerCase());
    if (!/ae|oe|ue|ss/i.test(m[0])) continue;
    if (!words.has(m[0])) words.set(m[0], [0, file, text.slice(Math.max(0, m.index - 40), m.index + 50)]);
    words.get(m[0])[0]++;
  }
}

let hits = 0;
for (const [word, [count, file, snippet]] of words) {
  const lower = word.toLowerCase();
  const umlaut = lower.replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/(?<![aeqäö])ue/g, 'ü');
  const twin = [umlaut, lower.replace('ss', 'ß'), umlaut.replace('ss', 'ß')].find(w => w !== lower && known.has(w));
  if (!twin) continue;
  hits++;
  console.log(`${word} -> ${twin} (${count}x) | ${file} | ${snippet}`);
}
console.log(`\n${words.size} words checked, ${hits} hits`);
