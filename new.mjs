// Finds new official music videos on the artists' own YouTube channels (channels.csv) -> new-videos.csv
// GitHub runs it once a day, then merge.mjs puts them on the TVs. Uses YouTube's public channel feeds.
import fs from 'node:fs';
const at = f => new URL(f, import.meta.url), read = f => { try { return fs.readFileSync(at(f), 'utf8'); } catch { return ''; } };
// MIN views for New Music and the big genres. Rock niches and smaller scenes only need LOW to join their own station.
const DAYS = 90, MIN = 300000, LOW = 50000, LABEL = 20000, HIT = 10000000, FIRST = process.argv.includes('--first') ? 120 : DAYS;
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, ''), sleep = ms => new Promise(r => setTimeout(r, ms));
const MARK = /official (music |hd |4k |hq )*(video|clip|mv)|music video|\bM\/?V\b|(video|clipe?|videoclip) ofici[ae]l|clip officiel|offizielles (musik)?video|videoclip/i;
const NOT = /trailer|teaser|\baudio\b|lyric|letra|visuali[sz]er|karaoke|reaction|behind the scenes|making of|full album|instrumental|\bcover\b|full movie|\blive\b|en vivo|ao vivo|interview|entrevista|perform|session|concert|\btour\b|festival|episode|\bep\.? ?\d|vlog|dance practice|choreograph|unboxing|acoustic|ac[uú]stic|remix|\bmix\b|playlist|medley|podcast|documentary|preview|snippet|announce|#shorts|tutorial|challenge|\bBTS of\b|on set|recap|q&a|rehears|backstage|jimmy|awards?\b|tiny desk|lounge|tracklist|loop|nightcore|sped up|slowed|subtitle|remaster|anniversary|upgrade|\b4k\b|celebrat|season 20|\bdemo\b|early version|\b(19[5-9]|20[01])\d\b/i;
const NICHE = /^(Metal|Death Metal|Punk & Pop-Punk|Alternative|Grunge|Reggae & Dancehall|Country|Dance Floor|Eurodance)$/;
const FOREIGN = /^(Latin|K-Pop|J-Pop|France & Belgium|Germany & Austria|Italy|Brazil|India|Nordic)$/;
const un = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[e]));
const clean = t => t.replace(/[(\[][^)\]]*[)\]]/g, ' ').replace(/official.*$/i, ' ').replace(/\s*[([][^)\]]*$/, ' ').replace(/\s+/g, ' ').trim();
const cells = l => [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2].trim());
const csv = s => /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;

const channels = read('channels.csv').split(/\r?\n/).slice(1).filter(Boolean).map(cells).map(([c, name, since, fresh, st]) => ({ c: (/UC[\w-]{22}/.exec(c) || [])[0], name, since: +since || 0, fresh, st: st || '' })).filter(a => a.c && a.name);
const lib = JSON.parse(read('library.json')), byId = new Map(lib.videos.map(v => [v[0], v])), known = new Set(lib.videos.map(v => norm(clean(v[1]) || v[1]) + '|' + norm(v[2].split(', ')[0])));
// Genre stations an artist already belongs to, including ones made in stations.csv or my-videos.csv.
const ERA = /^(Old School Hip-Hop|Classic Rock|New Wave & Synth|Song Contest|Soul, Funk & Disco)$/, vids = new Map(), count = new Map();
lib.videos.forEach(v => { const k = norm(v[2].split(', ')[0]); vids.set(k, (vids.get(k) || 0) + 1); });
const names = new Map(lib.videos.map(v => [norm(v[2].split(', ')[0]), v[2].split(', ')[0]]));
for (const s of lib.stations) if (!/^(Mix|Decades|Artists)$/.test(s.g) && !ERA.test(s.n)) for (const i of s.v) { const k = norm(lib.videos[i][2].split(', ')[0]), c = count.get(k) || count.set(k, {}).get(k); c[s.n] = (c[s.n] || 0) + 1; }
const usual = who => Object.entries(count.get(norm(who)) || {}).filter(([, n]) => n >= vids.get(norm(who)) * 0.4).map(([n]) => n);
const HEAD = 'link,title,artist,year,stations,released,new music', old = read('new-videos.csv').split(/\r?\n/).slice(1).filter(Boolean), have = new Set(old.map(l => l.slice(17, 28)));
let bad = 0, n = 0; const found = new Map();
await Promise.all(Array.from({ length: 10 }, async () => {
  while (n < channels.length) {
    const a = channels[n++]; let text = null;
    for (let t = 0; t < 3 && text === null; t++) try {
      const r = await fetch('https://www.youtube.com/feeds/videos.xml?playlist_id=UULF' + a.c.slice(2), { signal: AbortSignal.timeout(20000) });
      if (r.ok) text = await r.text(); else if (r.status === 404) text = ''; else await sleep(2000 * (t + 1));
    } catch { await sleep(2000 * (t + 1)); }
    if (text === null) { bad++; continue; }
    for (const e of text.split('<entry>').slice(1)) {
      const id = /<yt:videoId>([\w-]{11})</.exec(e)?.[1], t = un(/<title>([^<]*)/.exec(e)?.[1] || ''), day = /<published>([\d-]{10})/.exec(e)?.[1], views = +(/views="(\d+)"/.exec(e)?.[1] || 0);
      if (!id || !day || have.has(id) || found.has(id) || (Date.now() - Date.parse(day)) / 864e5 > FIRST || views < (a.fresh === 'label' ? LABEL : a.st.split(';').some(s => NICHE.test(s)) ? LOW : MIN) || !MARK.test(t) || NOT.test(t)) continue;
      let who = a.name, song = null;
      if (a.fresh === 'label') {          // Band - Song (Official Video)  or  Band "Song" (Official Video)
        const m = /^(.{2,40}?)\s+[-–—]\s+(.+)$/.exec(t) || /^(.{2,40}?)\s*["“](.+)$/.exec(t); if (!m) continue;
        who = m[1].normalize('NFKC').replace(/\b(ft|feat)\b\.?.*$/i, '').trim(); song = m[2];
        who = names.get(norm(who)) || (who.length > 4 && who === who.toUpperCase() ? who.toLowerCase().replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase()) : who);
      }
      const dash = t.split(/\s[-–—|]\s/), named = dash.length > 1 && norm(dash[0]).includes(norm(a.name));
      if (!song && dash.length > 1 && !norm(t).includes(norm(a.name)) && !/^miley/i.test(t)) continue;           // someone else's video on their channel
      const inLib = byId.get(id);
      let title = inLib ? inLib[1] : clean(song ? song.replace(/\b(ft|feat)\b\.?.*$/i, '').replace(/["“”]/g, ' ') : (named || /^miley/i.test(t) ? dash.slice(1).join(' - ') : t).replace(/\b(ft|feat)\b\.?.*$/i, '')).split(/ [|/] /)[0].replace(/\b(music video|m\/?v|hd|hq|video ?clip)\b/ig, '').replace(/^[\s"'“”‘’:|-]+|[\s"“”‘’:|-]+$/g, '');
      if (!inLib) {
        title = title.replace(/【[^】]*】/g, ' ').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/\s+/g, ' ').trim();
        if (title.toLowerCase().startsWith(who.toLowerCase() + ' ')) title = title.slice(who.length).trim();
        title = title.replace(/^[\s"“”:|-]+|[\s"“”:|-]+$/g, ''); if (/'$/.test(title) && !/^'|in'$/.test(title)) title = title.slice(0, -1);
      }
      if (!title || title.length > 70 || (!inLib && known.has(norm(title) + '|' + norm(who)))) continue;   // the library already has this song
      // Acts from before 2000 often upload old videos again, so theirs skip New Music and get no year.
      const modern = a.fresh === 'label' || a.since >= 2000, own = usual(who), st = a.fresh === 'label' && own.some(s => NICHE.test(s)) ? own : [...new Set([...a.st.split(';').filter(Boolean), ...own])], abroad = a.fresh === 'hits' || st.some(s => FOREIGN.test(s)) || /[^\p{Script=Latin}\p{N}\p{P}\p{S}\s]/u.test(title + a.name), xmas = /christmas|xmas|santa\b|navidad|no[eë]l\b|jingle|sleigh|snowman|mistletoe/i.test(t);
      known.add(norm(title) + '|' + norm(who));
      found.set(id, { day, views, row: ['https://youtu.be/' + id, title, inLib ? inLib[2] : who, modern ? day.slice(0, 4) : '', st.join(';'), day, views >= MIN && modern && !xmas && (!abroad || views >= HIT) ? 'yes' : ''] });
    }
  }
}));
console.log(channels.length, 'channels checked,', bad, 'failed,', found.size, 'new videos');
if (bad > channels.length * 0.2) { console.error('YouTube refused too many requests, so nothing was changed.'); process.exit(1); }
// Leave out videos YouTube won't play inside other apps. First try songs known to play: if those look
// blocked too, YouTube is refusing this computer, so skip the check (the app skips blocked videos anyway).
async function plays(id) {
  try {
    const h = await (await fetch('https://www.youtube.com/embed/' + id, { headers: { referer: 'https://app.loudbox.tv/', 'accept-language': 'en-US' }, signal: AbortSignal.timeout(20000) })).text();
    return (/previewPlayabilityStatus\\?":\{\\?"status\\?":\\?"(\w+)/.exec(h) || [])[1] || 'UNKNOWN';
  } catch { return 'UNKNOWN'; }
}
const good = []; for (const s of lib.stations.find(s => s.n === 'The Big Ones').v.slice(0, 5)) good.push(await plays(lib.videos[s][0]));
console.log('Known good videos:', good.join(' '));
if (good.filter(x => x === 'OK').length >= 4) for (const [id, x] of [...found]) { const p = await plays(id); if (p !== 'OK' && p !== 'UNKNOWN') { console.log("Won't play in apps:", x.row[2], '-', x.row[1], id, p); found.delete(id); } }
else console.log('Playback check was refused, skipped it');
const add = [...found.values()].sort((a, b) => a.day < b.day ? -1 : 1).map(x => x.row.map(csv).join(','));
if (add.length) fs.writeFileSync(at('new-videos.csv'), [HEAD, ...old, ...add].join('\n') + '\n');
add.forEach(l => console.log(l));
