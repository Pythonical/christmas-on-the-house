{
const PRIZES = 235;
const WEEKS = 13;   // how many week tabs to show; weeks with no winners listed yet are greyed out
const CLOSES = Date.UTC(2027, 1, 28, 22);   // midnight in Zimbabwe at the end of 28 February 2027
const $ = id => document.getElementById(id);
const scene = $('winners'), house = $('house'), art = $('art'), find = $('find');

/* ---- Reading winners.js: a heading for each draw, with its names underneath ---- */

// A date typed in any of the usual ways, such as 19 December 2026, 19th Dec, December 19, 2026 or 19/12/2026.
const DAY = '\\d{1,2}(?:st|nd|rd|th)?';
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b';
const DATE = new RegExp([
  `\\b${DAY}(?:\\s+|[./-])?(?:of )?${MONTH}(?:\\.?,?\\s+20\\d\\d\\b|[./-](?:20)?\\d\\d\\b)?`,
  `\\b${MONTH}\\.?\\s+${DAY}\\b(?:,?\\s+20\\d\\d\\b)?`,
  '\\b\\d{1,4}[./-]\\d{1,2}[./-]\\d{2,4}\\b',
].join('|'), 'i');

// Tells a heading from a name. The date is set aside first, because it can hold the name of a month as well.
// A heading that does not say which draw it is for counts as the next week.
const readHeading = (first, line) => {
  const text = first.replace(DATE, ' '), date = (DATE.exec(line) || [''])[0].replace(/\s+/g, '\u00a0');
  const number = /\bw(?:ee)?k\W*(?:no\W*|number\W*)?(\d{1,2})\b/i.exec(text) || /\b(\d{1,2})(?:st|nd|rd|th)?\W+w(?:ee)?k\b/i.exec(text);
  if (number) return {type: 'week', no: +number[1], date};
  if (/\bgrand\W+(?:final|draw|prize)|\bfinale?\W+(?:draw|winners)|^\W*finals?\W*$/i.test(text)) return {type: 'final', no: 0, date};
  if (/\b(?:draws?|winners|monthly)\b/i.test(text) && !/\bweekly\b/i.test(text)) {
    const month = /\b(?:(dec)(?:ember)?|jan(?:uary)?)\b/i.exec(text);
    if (month) return {type: month[1] ? 'december' : 'january', no: 0, date};
  }
  const onlyDate = date && /^(?:[^\p{L}]|\b(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|announced|date|on)\b)*$/iu.test(text);
  if (onlyDate || /\b(?:w(?:ee)?k|weekly|draws?|winners|monthly)\b/i.test(text)) return {type: 'week', no: 0, date};
};

// Drops the bullets, numbers and invisible characters that come along when names are pasted from somewhere else.
const tidy = text => text.replace(/^(?:[oqvüØ]\t|[^\p{L}])+/u, '').replace(/[^\p{L}\p{M}\p{N}.)]+$/u, '').replace(/\s+/g, ' ');

const readList = text => {
  const found = [];
  let draw;
  const vague = d => d.type === 'week' && !d.no;
  for (const line of text.split(/[\n\v\u2028\u2029]/)) {
    const [first, ...rest] = line.split('|');
    const heading = readHeading(first, line), name = tidy(first);
    if (heading) {
      // A heading can take up two lines, such as "WEEK 2" with the date under it.
      if (draw && !draw.people.length && (vague(heading) || vague(draw) || (heading.type === draw.type && heading.no === draw.no))) {
        if (!vague(heading)) { draw.type = heading.type; draw.no = heading.no; }
        if (!draw.date) draw.date = heading.date;
      } else {
        found.push(draw = {...heading, people: []});
      }
    } else if (name) {
      // Names with no heading above them still show, as the newest week.
      if (!draw) found.push(draw = {type: 'week', no: 0, date: '', people: []});
      draw.people.push({name, won: rest.join('|').trim()});
    }
  }
  return found.filter(d => d.people.length);
};

const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();

let weeks = [], draws = [], current = 0, lit = 0, opened = 0;

/* ---- Showing names ---- */

const fill = (list, entries) => {
  list.replaceChildren(...entries.map(({name, note}) => {
    const li = document.createElement('li');
    li.textContent = name;
    if (note) { const s = document.createElement('small'); s.textContent = note; li.append(s); }
    return li;
  }));
  list.hidden = !entries.length;
};

const search = words => {
  const everyone = draws.flatMap(d => d.people.map(p => ({name: p.name, note: [d.label, p.won].filter(Boolean).join(', ')})));
  const exact = everyone.filter(({name}) => { const n = fold(name), joined = n.replace(/ /g, ''); return words.every(w => n.includes(w) || joined.includes(w)); });
  if (exact.length) return [`${exact.length} ${exact.length === 1 ? 'winner' : 'winners'} found`, '', exact];
  // People often type a middle name or a full first name that is not on the list, so look for the surname.
  const near = everyone.filter(({name}) => {
    const surname = name.replace(/(?:\W+\(.*|\W+(?:jr|jnr|sr|snr|i{2,3})\.?)$/i, '').split(' ').pop();
    return fold(surname).split(' ').some(s => words.some(w => w.length > 2 && (s.startsWith(w) || s.endsWith(w))));
  });
  if (near.length) return ['No exact match', 'Winners with a similar surname:', near];
  return ['No match for that name', 'Check the spelling, or try only your first name or only your surname. New names go up after each draw.', []];
};

const showWinners = () => {
  const words = fold(find.value).split(' ').filter(w => w && !/^(mr|mrs|ms|miss|dr|prof|rev)$/.test(w));
  const week = weeks[current];
  const [title, sub, entries] = words.length ? search(words)
    : week ? [`Week ${week.no} winners`, week.date && `Announced ${week.date}`, week.people.map(p => ({name: p.name, note: p.won}))]
    : ['Our winners', 'Winners will be listed here after the first draw.', []];
  $('title').textContent = title;
  $('sub').textContent = sub;
  fill($('names'), entries);
  $('claim').hidden = !entries.length;
  $('weeks').hidden = !weeks.length || words.length > 0;
  for (const a of $('weeks').children) {
    if (a.hash !== `#week-${week.no}`) { a.removeAttribute('aria-current'); continue; }
    a.setAttribute('aria-current', 'true');
    $('weeks').scrollLeft = a.offsetLeft - ($('weeks').clientWidth - a.offsetWidth) / 2;   // keeps the chosen tab in view on phones
  }
};

// Each week has its own link, such as #week-2, so a post can point straight to it. The plain address shows the newest week.
const pickWeek = () => {
  const i = weeks.findIndex(w => location.hash === `#week-${w.no}`);
  if (i >= 0 || !location.hash) { current = i >= 0 ? i : weeks.length - 1; find.value = ''; }
};

/* ---- The house and its lights: one light for every prize ---- */

const BULB = 'M0-1C.75-.8.9.1 0 1.25C-.9.1-.75-.8 0-1Z';

const still = matchMedia('(prefers-reduced-motion:reduce)');
let swing = null;   // moves the strings of lights to where they should be at a given time, in seconds

const draw = () => {
  const S = scene.getBoundingClientRect(), B = house.getBoundingClientRect();
  const W = B.width, top = B.top - S.top, bottom = top + B.height, cx = B.left - S.left + W / 2;
  const slope = .365, soft = W * .02, line = W > 700 ? 6 : 4, half = W / 2 - line / 2, e = Math.min(44, W * .07);
  const roof = x => top + slope * Math.hypot(x, soft);
  const n = v => v.toFixed(1);
  // Seconds until each light comes on. Counting from when the page opened means a redraw never restarts them.
  const since = (performance.now() - opened) / 1000, pace = Math.min(.055, 4 / lit);

  let edge = '';
  for (let i = 0; i <= 160; i++) { const x = (half - e) * (i / 80 - 1); edge += `L${n(cx + x)} ${n(roof(x))}`; }
  const base = bottom - line / 2, eave = roof(half);
  const outline = `M${n(cx - half + e)} ${n(base)}Q${n(cx - half)} ${n(base)} ${n(cx - half)} ${n(base - e)}L${n(cx - half)} ${n(eave + e * .7)}Q${n(cx - half)} ${n(eave)} ${n(cx - half + e)} ${n(roof(half - e))}${edge}Q${n(cx + half)} ${n(eave)} ${n(cx + half)} ${n(eave + e * .7)}L${n(cx + half)} ${n(base - e)}Q${n(cx + half)} ${n(base)} ${n(cx + half - e)} ${n(base)}Z`;

  // Five rows of lights, each the shape of the roof, spreading up from the house like a Wi-Fi signal.
  const per = Math.round(PRIZES / 5), rows = [per, per + 1, per, per - 1];
  rows.push(PRIZES - rows.reduce((a, b) => a + b));
  const step = W / (Math.max(...rows) + .5), first = W > 700 ? 19 : 12, gap = (top - first - (W > 700 ? 14 : 9)) / 4;
  const size = Math.min(7, Math.max(2.1, step * .29));
  // Each string hangs in loops between hooks along the roofline. An even number of loops keeps a hook at the peak.
  const many = 8, deep = Math.min(13, gap * .46), loops = [];
  let wires = '', off = '', on = '', k = 0;
  rows.forEach((count, r) => {
    const lift = first + r * gap, wide = count * step / many;
    const hook = i => { const x = (i - many / 2) * wide; return [cx + x, roof(x) - lift - size - deep / 2]; };
    const string = Array.from({length: many}, (_, i) => ({a: hook(i), b: hook(i + 1), r, i, bulbs: []}));
    loops.push(...string);
    wires += '<path/>'.repeat(many);
    // Winners' lights come on from the middle of the roof outwards.
    const fromMiddle = j => Math.abs(j - (count - 1) / 2);
    for (const j of [...Array(count).keys()].sort((a, b) => fromMiddle(a) - fromMiddle(b) || a - b)) {
      const at = (j + .5) / count * many, i = Math.floor(at);
      string[i].bulbs.push({k, u: at - i});
      off += `<path d="${BULB}"/>`;
      if (k < lit) on += `<g class="glow" style="--wait:${(.3 + k * pace - since).toFixed(2)}s"><circle r="2.9" fill="url(#halo)"/><path d="${BULB}" fill="${j % 2 ? '#ffb04f' : '#fff3db'}"/></g>`;
      k++;
    }
  });

  art.innerHTML = `<defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2c4396"/><stop offset=".45" stop-color="#1a2d74"/><stop offset="1" stop-color="#13225c"/></linearGradient>
    <radialGradient id="halo"><stop stop-color="#ffc46b" stop-opacity=".95"/><stop offset=".34" stop-color="#ff9d2e" stop-opacity=".42"/><stop offset=".66" stop-color="#ff8a1f" stop-opacity=".12"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></radialGradient></defs>
    <path id="outline" d="${outline}" fill="url(#wall)" stroke="#fff" stroke-width="${line}" stroke-linejoin="round"/>
    <g id="wires" fill="none" stroke="#4358a6" stroke-width="1">${wires}</g><g id="bulbs" fill="#5f74c4">${off}</g>${on}`;

  const lines = $('wires').children, dim = $('bulbs').children, glow = art.querySelectorAll('.glow');
  swing = time => loops.forEach(({a: [ax, ay], b: [bx, by], r, i, bulbs}, q) => {
    // Loops swing one after another as the breeze passes, and the breeze itself comes and goes.
    const beat = time * 1.7 - i * .55 - r * .5, push = .62 + .38 * Math.sin(time * .43 - i * .2);
    const lean = .75 * push * Math.sin(beat), tilt = 20 * push * Math.sin(beat - .5);
    const dx = deep * Math.sin(lean), dy = deep * Math.cos(lean);
    lines[q].setAttribute('d', `M${n(ax)} ${n(ay)}Q${((ax + bx) / 2 + 2 * dx).toFixed(2)} ${((ay + by) / 2 + 2 * dy).toFixed(2)} ${n(bx)} ${n(by)}`);
    for (const {k, u} of bulbs) {
      const sag = 4 * u * (1 - u);
      const at = `translate(${(ax + (bx - ax) * u + dx * sag).toFixed(2)} ${(ay + (by - ay) * u + dy * sag).toFixed(2)}) rotate(${tilt.toFixed(1)}) scale(${n(size)}) translate(0 1)`;
      dim[k].setAttribute('transform', at);
      if (k < lit) glow[k].setAttribute('transform', at);
    }
  });
  swing(still.matches ? 0 : performance.now() / 1000);
};

// The lights sway only while they are on screen, and stay still for anyone who has asked for less motion.
let inView = true;
new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }).observe(art);
const sway = now => {
  if (swing && inView && !still.matches) swing(now / 1000);
  requestAnimationFrame(sway);
};
requestAnimationFrame(sway);

/* ---- Start ---- */

const start = () => {
  clearTimeout(listTimer);
  if (typeof window.WINNERS !== 'string') {
    $('sub').textContent = 'The list could not load. Please refresh the page, or try again in a few minutes.';
    $('names').hidden = true;
  } else {
    const found = readList(window.WINNERS);
    weeks = found.filter(d => d.type === 'week');
    // A missing or repeated week number becomes the next free one after the week above it.
    const typed = new Set(weeks.map(w => w.no)), used = new Set();
    let last = 0;
    for (const w of weeks) {
      if (!w.no || used.has(w.no)) { w.no = last + 1; while (typed.has(w.no) || used.has(w.no)) w.no++; }
      used.add(last = w.no);
      w.label = `Week ${w.no}`;
    }
    weeks.sort((a, b) => a.no - b.no);
    draws = [...weeks];

    let finalDone = false;
    for (const [type, label] of [['december', 'December monthly draw'], ['january', 'January monthly draw'], ['final', 'Grand Final Draw']]) {
      const parts = found.filter(d => d.type === type);
      if (!parts.length) continue;
      const people = parts.flatMap(d => d.people), date = parts[0].date;
      draws.push({label, people});
      $(`${type}-when`).textContent = `${date ? `Announced ${date}. ` : ''}Winners have 30\u00a0days to claim, starting on the day we send their notification.`;
      fill($(`${type}-names`), people.map(p => ({name: p.name, note: p.won})));
      if (type === 'final') finalDone = true;
    }

    const total = draws.reduce((sum, d) => sum + d.people.length, 0), tally = `${total} ${finalDone ? 'in all' : 'so far'}`;
    lit = Math.min(PRIZES, total);
    if (total > PRIZES) $('count').textContent = `${total} winners ${finalDone ? 'in all' : 'so far'}.`;
    else if (total) $('count').textContent = `235 prizes, 235 lights. One ${finalDone ? 'came' : 'comes'} on for every winner: ${tally}.`;

    const link = String(window.TERMS_LINK || '').trim();
    if (link) {
      const a = document.createElement('a');
      a.href = /^(www\.|[\w-]+(\.[\w-]+)+\/)/i.test(link) ? `https://${link}` : link;   // in case https:// was left out
      a.textContent = 'terms and conditions';
      $('terms').replaceChildren(a);
    }

    // A tab for every week, but only weeks with winners can be opened. After the Grand Final no more are coming.
    const newest = weeks.length ? weeks[weeks.length - 1].no : 0, tabs = finalDone ? newest : Math.max(WEEKS, newest);
    $('weeks').replaceChildren(...Array.from({length: tabs}, (_, i) => {
      const a = document.createElement('a');
      a.textContent = `Week ${i + 1}`;
      if (weeks.some(w => w.no === i + 1)) a.href = `#week-${i + 1}`;
      else { a.setAttribute('role', 'link'); a.setAttribute('aria-disabled', 'true'); a.title = 'No winners listed yet'; }
      return a;
    }));

    $('finder').hidden = false;
    current = Math.max(0, weeks.length - 1);
    pickWeek();
    showWinners();
    // The names push the lower sections down, so go back to the one that the link asked for.
    const target = location.hash.length > 1 && $(location.hash.slice(1));
    if (target) target.scrollIntoView({behavior: 'instant'});
  }
  opened = performance.now();
  draw();
};

if (Date.now() >= CLOSES) {
  $('offer').textContent = 'This promotion closed on 28\u00a0February\u00a02027';
  $('how').hidden = true;
}

find.addEventListener('input', showWinners);
addEventListener('hashchange', () => { if (weeks.length) { pickWeek(); showWinners(); } });

// The house can move without changing size when the window does, so watch both.
const watch = new ResizeObserver(draw);
watch.observe(house);
watch.observe(scene);

// A new address each time, so that an updated list shows straight away and never comes from the browser's memory.
const list = document.createElement('script');
list.src = `winners.js?${Date.now()}`;
list.onload = list.onerror = start;
document.head.append(list);
}
