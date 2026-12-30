// base.json + stations.csv + my-videos.csv - remove.txt -> library.json, the file the TVs download.
// CSV columns: link,title,artist,year,stations   Separate stations with ;  A new station name creates that station.
// stations.csv columns: station,category,description,from,artists,years   (see README.md)
// To pull a video from every TV, put its link in remove.txt.
import fs from 'node:fs';
const at = f => new URL(f, import.meta.url), read = f => { try { return fs.readFileSync(at(f), 'utf8').replace(/^\uFEFF/, ''); } catch { return ''; } };
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
const ytId = l => (/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?=$|[?&#/])/.exec(l.trim()) || [])[1];
function rows(text) {            // small CSV parser: quotes, commas inside quotes, CRLF
  const out = [[]]; let cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { out.at(-1).push(cell.trim()); cell = ''; }
    else if (c === '\n') { out.at(-1).push(cell.trim()); cell = ''; out.push([]); }
    else if (c !== '\r') cell += c;
  }
  out.at(-1).push(cell.trim()); return out;
}
const lib = JSON.parse(read('base.json')), where = new Map(lib.videos.map((v, i) => [v[0], i])); let added = 0, bad = 0;
const station = n => lib.stations.find(s => norm(s.n) === norm(n));
// New stations go at the end of their category; a new category goes above Artists.
function place(s) {
  let at = lib.stations.findLastIndex(x => norm(x.g) === norm(s.g));
  if (at >= 0) s.g = lib.stations[at++].g;
  else { at = lib.stations.findIndex(x => x.g === 'Artists'); if (at < 0) at = lib.stations.length; }
  lib.stations.splice(at, 0, s);
}
const list = t => (t || '').split(';').map(x => x.trim()).filter(Boolean);
rows(read('stations.csv')).slice(1).forEach((r, n) => {
  if (!r.some(Boolean)) return;
  const [name, category, description, from, artists, years] = r, skip = why => { bad++; console.log(`stations.csv row ${n + 2} skipped: ${why}`); };
  if (!name) return skip('needs a station name');
  let s = station(name);
  if (/^(hide|remove)$/i.test(category || '')) { if (!s) return skip(`no station called ${name}`); lib.stations.splice(lib.stations.indexOf(s), 1); return; }
  const src = list(from).map(x => station(x)), miss = list(from).filter(x => !station(x));
  if (miss.length) return skip(`no station called ${miss.join(', ')}`);
  const yr = /^(\d{4})(?:\s*-\s*(\d{4}))?$/.exec(years || ''); if (years && !yr) return skip('years should look like 1990 or 1990-1995');
  const who = list(artists).map(norm), ok = src.length ? new Set(src.flatMap(x => x.v)) : null, v = [];
  if (ok || who.length || yr) lib.videos.forEach((x, i) => {
    if (ok && !ok.has(i)) return;
    if (yr && !(x[3] >= +yr[1] && x[3] <= +(yr[2] || yr[1]))) return;
    if (who.length && ![x[2], ...x[2].split(', ')].some(a => who.includes(norm(a)))) return;
    v.push(i);
  });
  if (s) lib.stations.splice(lib.stations.indexOf(s), 1);
  s = { g: category || s?.g || 'Specials', n: name, d: description || s?.d || 'Hand-picked', v: v.length ? v : s?.v || [] };
  place(s); console.log(`${s.g} / ${s.n}: ${s.v.length} videos${s.v.length ? '' : ' so far'}`);
});

rows(read('my-videos.csv')).slice(1).forEach((r, n) => {
  if (!r.some(Boolean)) return;
  const [link, title, artist, year, list] = r, id = ytId(link || '');
  if (!id || !title || !artist) { bad++; console.log(`my-videos.csv row ${n + 2} skipped: needs a YouTube link, a title and an artist`); return; }
  let i = where.get(id); const y = parseInt(year) || (i !== undefined ? lib.videos[i][3] : 0);
  if (i === undefined) { i = lib.videos.length; where.set(id, i); added++; }
  lib.videos[i] = [id, title, artist, y];
  const names = (list || '').split(';').map(s => s.trim()).filter(Boolean);
  names.push('Everything'); if (y) names.push(y < 1980 ? "The '60s & '70s" : y < 2000 ? `The '${String(y).slice(2, 3)}0s` : `The ${String(y).slice(0, 3)}0s`);
  if (station(artist)) names.push(artist);
  for (const s of names) { let t = station(s); if (!t) place(t = { g: 'Specials', n: s, d: 'Hand-picked', v: [] }); if (!t.v.includes(i)) t.v.push(i); }
});
// new-videos.csv is written by new.mjs. New Music holds the last 120 days, newest first.
const FRESH = 120, fresh = [], recent = new Map();
rows(read('new-videos.csv')).slice(1).forEach(r => {
  const [link, title, artist, year, names, day, isNew] = r, id = ytId(link || ''); if (!id || !title || !artist) return;
  let i = where.get(id); const y = parseInt(year) || 0;
  if (i === undefined) { i = lib.videos.length; where.set(id, i); lib.videos.push([id, title, artist, y]); }
  const to = [...list(names), 'Everything', artist.split(', ')[0]]; if (y >= 2020 && isNew) to.push(`The ${String(y).slice(0, 3)}0s`);
  for (const t of to) { const s = station(t); if (s && !s.v.includes(i)) s.v.push(i); }
  const age = (Date.now() - Date.parse(day)) / 864e5;
  if (y && age <= FRESH && !/christmas|xmas|santa\b|navidad|jingle|sleigh/i.test(title)) for (const t of list(names)) { const s = station(t); if (s) (recent.get(s) || recent.set(s, []).get(s)).push([day, i]); }
  if (isNew && (Date.now() - Date.parse(day)) / 864e5 <= FRESH) fresh.push([day, i]);
});
// In genre stations they move to the front for those 120 days: the app plays the front of a list more often.
for (const [s, v] of recent) { const top = [...new Set(v.sort((a, b) => a[0] < b[0] ? 1 : -1).map(x => x[1]))]; s.v = [...top, ...s.v.filter(i => !top.includes(i))]; console.log(`${s.n}: ${top.length} new`); }
if (fresh.length) {
  const at = lib.stations.findIndex(s => s.n === 'Everything');
  lib.stations.splice(at + 1, 0, { g: 'Mix', n: 'New Music', d: 'Out in the last few months', v: fresh.sort((a, b) => a[0] < b[0] ? 1 : -1).map(x => x[1]) });
}

lib.bumpers = rows(read('bumpers.csv')).slice(1).flatMap((r, n) => {
  if (!r.some(Boolean)) return [];
  const [k, art, h, l, p, f] = r;
  if (!/^(promo|ad)$/.test(k) || !h) { bad++; console.log(`bumpers.csv row ${n + 2} skipped: needs a type (promo or ad) and a headline`); return []; }
  return [{ k, art, h, l: list(l), p: p || '', f: f || '' }];
});
lib.ads = [];                    // used by Loudbox 1.2.x, which streamed old ads from the Internet Archive
// blocked.txt is written by tools/check-playable.mjs: videos YouTube won't play outside its own site.
const pulled = new Set((read('remove.txt') + '\n' + read('blocked.txt')).split(/\r?\n/).map(l => ytId(l.trim().split(/\s+/)[0] || '')).filter(Boolean));
lib.spots = rows(read('commercials.csv')).slice(1).flatMap((r, n) => {
  if (!r.some(Boolean)) return [];
  const [link, title, year] = r, id = ytId(link || ''), y = parseInt(year);
  if (!id || !title || !(y >= 1980 && y <= 1999)) { bad++; console.log(`commercials.csv row ${n + 2} skipped: needs a YouTube link, a title and a year from 1980 to 1999`); return []; }
  return pulled.has(id) ? [] : [[id, title, /s$/.test(year) ? y + 's' : y]];   // 1985, or 1980s when the year isn't known
});
const gone = new Set([...pulled].map(id => where.get(id)).filter(i => i !== undefined));
for (const s of lib.stations) s.v = s.v.filter(i => !gone.has(i));
lib.stations.filter(s => !s.v.length).forEach(s => console.log(`${s.n} has no videos yet, so TVs won't show it`));
lib.stations = lib.stations.filter(s => s.v.length);
// Stray quotes left over from YouTube titles: Artist "Song  or  Song'
for (const v of lib.videos) {
  let t = v[1]; const a = v[2].split(', ')[0];
  if ((t.match(/"/g) || []).length % 2) { if (t.toLowerCase().startsWith(a.toLowerCase() + ' "')) t = t.slice(a.length + 1); t = t.replace(/"/g, ''); }
  if (/[^nlo\s]'$/i.test(t) && (t.match(/'/g) || []).length === 1) t = t.slice(0, -1);
  if (t.trim()) v[1] = t.trim();
}
// Only write the file when something changed, so TVs don't download the same list again.
lib.v = 0; let was = {}; try { was = JSON.parse(read('library.json')); } catch {}
const same = JSON.stringify({ ...lib, v: 0 }) === JSON.stringify({ ...was, v: 0 }); lib.v = same ? was.v : Math.floor(Date.now() / 1000);
if (same) console.log('No changes'); else fs.writeFileSync(at('library.json'), JSON.stringify(lib));
console.log(`library.json: ${lib.videos.length} videos, ${lib.stations.length} stations, ${lib.spots.length} commercials, ${added} of yours added, ${gone.size} removed, ${bad} rows skipped`);
