// base.json + my-videos.csv -> library.json, the file the TVs download.
// CSV columns: link,title,artist,year,stations   Separate stations with ;  A new station name creates that station.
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
rows(read('my-videos.csv')).slice(1).forEach((r, n) => {
  if (!r.some(Boolean)) return;
  const [link, title, artist, year, list] = r, id = ytId(link || '');
  if (!id || !title || !artist) { bad++; console.log(`Row ${n + 2} skipped: needs a YouTube link, a title and an artist`); return; }
  let i = where.get(id); const y = parseInt(year) || (i !== undefined ? lib.videos[i][3] : 0);
  if (i === undefined) { i = lib.videos.length; where.set(id, i); added++; }
  lib.videos[i] = [id, title, artist, y];
  const names = (list || '').split(';').map(s => s.trim()).filter(Boolean);
  names.push('Everything'); if (y) names.push(y < 1980 ? "The '60s & '70s" : y < 2000 ? `The '${String(y).slice(2, 3)}0s` : `The ${String(y).slice(0, 3)}0s`);
  if (station(artist)) names.push(artist);
  for (const s of names) { let t = station(s); if (!t) lib.stations.push(t = { g: 'Specials', n: s, d: 'Hand-picked', v: [] }); if (!t.v.includes(i)) t.v.push(i); }
});
const gone = new Set(read('remove.txt').split(/\r?\n/).map(ytId).filter(Boolean).map(id => where.get(id)));
for (const s of lib.stations) s.v = s.v.filter(i => !gone.has(i));
lib.stations = lib.stations.filter(s => s.v.length);
lib.v = Math.floor(Date.now() / 1000);
fs.writeFileSync(at('library.json'), JSON.stringify(lib));
console.log(`library.json: ${lib.videos.length} videos, ${lib.stations.length} stations, ${added} of yours added, ${gone.size} removed, ${bad} rows skipped`);
