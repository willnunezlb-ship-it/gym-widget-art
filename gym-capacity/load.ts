// Build 1.3.3 | Posted 12:59 AM, Jan 2, 2027
// @ts-nocheck
// The live counts, the posted hours and what they mean right now.
import { markLoaded, readState, saveState } from "./state"
const EVERY = 15 * 60000;

const FEED = "https://goboardapi.azurewebsites.net/api/FacilityCount/GetCountsByAccount?AccountAPIKey=73829a91-48cb-4b7b-bd0b-8cf4134c04cd";
const ZONE = "America/Los_Angeles", REC = "https://recreation.ucla.edu/facilities/";
const PLACES = [{ key: "wooden", name: "Wooden", id: 802, page: REC + "jwc" }, { key: "bfit", name: "BFIT", id: 803, page: REC + "bfit" }, { key: "drake", name: "Drake Stadium", page: REC + "drake-stadium" }];
const SKIP = /collins court/i; // an arena floor for 1,808: it would hide how full the gym is
const OLD = 3 * 3600000; // an older count is no live count
// UCLA's posted hours on December 29, 2026, until the first load
const POSTED = {
  wooden: "Fall Regular Hours: Monday-Thursday: 5:15AM - 1:00AM Friday: 5:15 AM - 10:00 PM Saturday: 8:00 AM - 8:00 PM Sunday: 8:00 AM - 11:00 PM Finals Week: 12/7 - 12/13 Monday-Thursday: 5:15AM - 11:00PM Friday: 5:15AM - 8:00PM Saturday-Sunday: 9:00AM - 5:00PM Winter Break: 12/14-12/22: 9:00AM - 5:00PM 12/23-1/1: CLOSED 1/2-1/3: 9:00AM - 5:00PM",
  bfit: "Winter Break (12/14-1/3) CLOSED Winter Quarter Hours Begin 1/4 Monday-Thursday: 6:00 AM - 12:00 AM Friday: 6:00 AM - 9:00 PM Saturday: 9:00 AM - 6:00 PM Sunday: 9:00 AM - 9:00 PM Special Hours 1/17 : 9:00 AM - 6:00 PM 1/18: CLOSED 2/14 : 9:00 AM - 6:00 PM 2/15: CLOSED",
  drake: "Annual Facility Hours Monday - Thursday: 6:00A - 9:00A & 5:00P - 10:00P Friday: 6:00A - 9:00A & 5:00P - 8:00P Saturday - Sunday: 9:00A - 8:00P *Holiday Hours: 2:00P - 6:00P Finals Week (12/7-12/13) Monday-Thursday (6:00AM - 9:00AM) & (5:00 PM - 8:00PM) Friday 6:00AM - 9:00AM ONLY Saturday - Sunday: CLOSED Winter Break (12/14-1/3) CLOSED",
};

// ---- Los Angeles time, whatever zone the phone is in. A day is a whole number.
const LA = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" });
function laOf(ms) {
  const p = {};
  for (const { type, value } of LA.formatToParts(ms)) p[type] = Number(value);
  return { day: Date.UTC(p.year, p.month - 1, p.day) / 86400000, min: (p.hour % 24) * 60 + p.minute };
}
function msOf(day, min) { // the moment when a wall clock in Los Angeles shows this
  const want = day * 1440 + min;
  let ms = want * 60000 + 8 * 3600000;
  for (let i = 0; i < 2; i++) { const l = laOf(ms); ms += (want - l.day * 1440 - l.min) * 60000; }
  return ms;
}
const dateOf = day => { const t = new Date(day * 86400000); return { m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() }; };
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const clock = min => { const h = Math.floor(min / 60) % 24, m = min % 60; return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " AM" : " PM"); };
function sunOf(day) { // sunrise and sunset at UCLA, in minutes of that day
  const r = Math.PI / 180, n = day - 10957, out = [], off = (Date.UTC(1970, 0, 1) + day * 86400000 + 43200000 - msOf(day, 720)) / 60000; // minutes from UTC
  for (const sg of [-1, 1]) {
    let t = n, mins = 0;
    for (let i = 0; i < 4; i++) {
      const g = r * (357.529 + 0.98560028 * t), q = (280.459 + 0.98564736 * t) % 360, l = r * (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)), e = r * 23.439;
      const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / r, eot = (((q - ra + 180) % 360 + 360) % 360 - 180) * 4;
      const H = Math.acos((Math.sin(-0.833 * r) - Math.sin(34.0704 * r) * Math.sin(dec)) / (Math.cos(34.0704 * r) * Math.cos(dec))) / r;
      mins = 720 + 4 * 118.4446 - eot + off + sg * 4 * H; t = n - 0.5 + (mins - off) / 1440;
    }
    out.push(Math.round(mins));
  }
  return out;
}

// ---- UCLA's hours, from the text of each page
const plain = h => h.replace(/<(br|\/p|\/li|\/div|\/h\d|\/td)[^>]*>/gi, " ").replace(/<[^>]*>/g, "").replace(/[\u200b-\u200d\ufeff]|&#820[3-5];/g, "").replace(/&nbsp;|&#160;|\u00a0/g, " ")
  .replace(/&[mn]dash;|&#821[12];|[\u2010-\u2015]/g, "-").replace(/&amp;|&#38;/g, "&").replace(/\s+/g, " ").trim();
function hoursText(html, drake) {
  const start = html.search(/>[\s\u200b]*Hours:?\s*(<\/[a-z]+>\s*)*<\/h\d>/i);
  if (start < 0) return null;
  let t = html.slice(start + 1, start + 9000);
  const end = t.search(/Annual Overview|<iframe|NOTE:|Updated \d|<h2/i);
  if (end > 0) t = t.slice(0, end);
  t = plain(t);
  if (drake) {
    t = t.replace(/Upper Concourse.*?(?=(?:fall|winter|spring|summer|finals|special|holiday|regular)\b|$)/gi, " ").replace(/Lower Level/gi, " "); // the track itself
    const a = html.search(/Annual Facility Hours/i); // the standing hours come first: anything newer wins
    if (a > 0) t = plain(html.slice(a, a + 1200).split(/<h\d/i)[0]) + " " + t;
  }
  return /\d\s*[ap]\b|\d\s*[ap]\.?m|closed/i.test(t) ? t.slice(0, 2400) : null;
}
const DAY = "(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\\.?", TIME = "(?:\\d{1,2}(?::\\d\\d)?\\s*[ap]\\b\\.?(?:m\\.?)?|\\d{1,2}(?::\\d\\d)?\\s*[ap]\\.?m\\.?|noon|midnight)";
const TOKEN = new RegExp([
  "(?<begin>begin\\w*|starting|effective)\\s*:?\\s*(?<bm>\\d{1,2})/(?<bd>\\d{1,2})(?!\\s*-\\s*\\d+/)",
  "(?<m1>\\d{1,2})/(?<d1>\\d{1,2})(?:/\\d{2,4})?(?:\\s*(?:-|to|through)\\s*(?<m2>\\d{1,2})/(?<d2>\\d{1,2})(?:/\\d{2,4})?)?",
  "(?<t1>" + TIME + ")\\s*(?:-|to)\\s*(?<t2>" + TIME + ")",
  "\\b(?<w1>" + DAY + ")(?:\\s*(?:-|to|through)\\s*(?<w2>" + DAY + ")|(?<wn>(?:\\s*(?:,|&|and)\\s*" + DAY + ")+))?(?![a-z])",
  "\\b(?<daily>daily|every day)\\b", "\\b(?<closed>closed)\\b",
  "\\b(?<season>fall|winter|spring|summer)\\s+(?:quarter|regular|hours)|\\b(?<head>regular hours|finals week|\\w+ break|special hours|\\*?holiday hours|intersession)\\b",
].join("|"), "gi");
function minutes(t) {
  if (/noon/i.test(t)) return 720;
  if (/midnight/i.test(t)) return 0;
  const [, h, m, ap] = t.match(/(\d+)(?::(\d+))?\s*([ap])/i);
  return (Number(h) % 12) * 60 + Number(m ?? 0) + (/p/i.test(ap) ? 720 : 0);
}
const wdOf = s => WD.findIndex(w => s.toLowerCase().startsWith(w.toLowerCase()));
function readHours(text) { // [{from, to, begin, season, name, holiday, days, spans}], spans [] is closed
  const rules = [];
  let part = {}, dates = null, days = null, open = null;
  for (const { groups: g } of text.matchAll(TOKEN)) {
    if (g.season || g.head) {
      const h = (g.head ?? "").toLowerCase();
      part = { season: g.season?.toLowerCase(), name: / break/.test(h) ? h.replace(/\b\w/g, x => x.toUpperCase()) : undefined }; dates = days = open = null;
      if (/holiday/.test(h)) { part.holiday = true; days = [0, 1, 2, 3, 4, 5, 6]; }
    } else if (g.begin) { part = { ...part, begin: g.bm * 100 + +g.bd }; dates = days = open = null; }
    else if (g.m1) { dates = { from: g.m1 * 100 + +g.d1, to: (g.m2 ?? g.m1) * 100 + +(g.d2 ?? g.d1) }; days = open = null; }
    else if (g.w1 || g.daily) {
      if (dates) { part = { name: part.name, ...dates }; dates = null; }
      const a = g.daily ? 0 : wdOf(g.w1), b = g.daily ? 6 : g.w2 ? wdOf(g.w2) : a;
      days = []; open = null;
      for (let k = a; ; k = (k + 1) % 7) { days.push(k); if (k === b) break; }
      for (const w of g.wn?.match(new RegExp(DAY, "gi")) ?? []) days.push(wdOf(w));
    } else if (dates || days) {
      if (!open) rules.push(open = { ...(dates ? { name: part.name, ...dates } : part), days: dates ? null : days, spans: [] });
      if (g.t1) { const o = minutes(g.t1), c = minutes(g.t2); open.spans.push([o, c <= o ? c + 1440 : c]); }
    }
  }
  return rules;
}
function holidayOn(day) { // the days that UCLA marks
  const { m, d, wd } = dateOf(day), nth = Math.ceil(d / 7), fixed = { 101: "New Year's", 619: "Juneteenth", 704: "July 4th", 1111: "Veterans Day" }[m * 100 + d];
  if (fixed) return fixed;
  if (wd === 1) return m === 1 && nth === 3 ? "MLK Day" : m === 2 && nth === 3 ? "Presidents' Day" : m === 5 && d > 24 ? "Memorial Day" : m === 9 && d < 8 ? "Labor Day" : null;
  if (m === 3 && wd === 5 && d > 24) return "Chavez Day";
  if (m === 11 && (wd === 4 && nth === 4 || wd === 5 && d > 22 && d < 30)) return "Thanksgiving";
  return null;
}
const SEASON = { fall: [9, 12], winter: [1, 3], spring: [3, 6], summer: [6, 9] };
function ruleOn(rules, day) { // the rule for that day, stale when only an old quarter's hours are posted, null when nothing is
  const { m, d, wd } = dateOf(day), at = m * 100 + d, hol = holidayOn(day);
  let best = null, rank = -1;
  for (const r of rules) {
    if (r.days && !r.days.includes(wd)) continue;
    let score;
    if (r.from) {
      const inside = r.from <= r.to ? at >= r.from && at <= r.to : at >= r.from || at <= r.to;
      if (!inside) continue;
      score = r.days ? 4 : r.from === r.to ? 6 : 5;
    } else if (r.holiday) { if (!hol) continue; score = 3; }
    else if (r.begin) {
      const since = ((m - 1) * 31 + d - (Math.floor(r.begin / 100) - 1) * 31 - r.begin % 100 + 372) % 372;
      if (since > 100) continue;
      score = 2;
    } else { const s = SEASON[r.season]; score = s && (m < s[0] || m > s[1]) ? 0 : 1; }
    if (score >= rank) { best = r; rank = score; }
  }
  return best && { spans: best.spans, name: best.name ?? hol, stale: rank === 0 };
}
const RULES = {}, rulesOf = (ctx, key) => { const t = ctx.state.hours?.[key] ?? POSTED[key]; return RULES[t] ??= readHours(t); };

function stateOf(rules, now) { // everything the words need about one place
  const l = laOf(now), today = ruleOn(rules, l.day), spans = today?.spans ?? [], out = { today: spans, stale: !!today?.stale, name: today?.name, min: l.min, opens: spans.length > 0 };
  for (const back of [0, 1]) for (const [o, c] of ruleOn(rules, l.day - back)?.spans ?? []) {
    const n = l.min + back * 1440;
    if (n >= o && n < c) return { ...out, open: true, closes: clock(c), end: msOf(l.day - back, c) };
  }
  const later = spans.filter(x => x[0] > l.min).sort((a, b) => a[0] - b[0])[0];
  if (later) return { ...out, open: false, later, again: spans.some(x => x[1] <= l.min), next: msOf(l.day, later[0]) };
  let away = spans.length ? null : today?.name; // Returns is only for holidays and breaks
  for (let k = 1; k < 120; k++) {
    const r = ruleOn(rules, l.day + k);
    if (!r?.spans.length) { away ??= r?.name; continue; }
    const s = [...r.spans].sort((a, b) => a[0] - b[0]), { m, d, wd } = dateOf(l.day + k);
    return { ...out, open: false, away, k, day: k === 1 ? "Tmrw" : k < 6 ? WD[wd] : m + "/" + d, date: WD[wd] + " " + m + "/" + d, at: clock(s[0][0]), spans: s, next: msOf(l.day + k, s[0][0]) };
  }
  return { ...out, open: false, away, unknown: true };
}

// ---- What the picture shows
const verb = s => s.away ? "Returns" : "Opens", backLine = s => s.unknown ? "Hours Not Posted" : verb(s) + " " + s.day + (s.day.includes("/") ? ", " : " ") + s.at;
function gymOf(ctx, p) {
  const s = stateOf(rulesOf(ctx, p.key), ctx.now), g = { name: p.name, open: s.open, s };
  if (s.open) {
    g.line = "Closes " + s.closes;
    const live = (ctx.state.counts ?? []).filter(r => r.gym === p.id && r.cap > 0 && !SKIP.test(r.name)), at = Math.max(0, ...live.map(r => msOf(...r.at)));
    if (live.length && ctx.now - at < OLD) { const sum = k => live.reduce((n, r) => n + r[k], 0); g.pct = Math.round(100 * sum("count") / sum("cap")); }
    return g;
  }
  if (s.later) {
    const [o, c] = s.later;
    g.up = c >= 1440; g.line = "Opens " + clock(o) + " - " + clock(c); g.two = [["Opens", clock(o)], ["Closes", clock(c), g.up]];
  } else { g.line = backLine(s); g.two = s.unknown ? [["Hours Not"], ["Posted"]] : [[verb(s) + " " + s.day], [s.at]]; }
  return g;
}
const span = ([o, c]) => clock(o) + " - " + clock(c);
function hoursOf(spans, min) { // current hours first, past ones last
  const rows = spans.map(x => ({ long: span(x), past: min != null && x[1] <= min, x })).sort((a, b) => a.past - b.past), one = spans.length === 1;
  return { hours: rows, rows: rows.flatMap(({ x: [o, c], past }) => {
    const a = clock(o), b = clock(c);
    if (a.slice(-2) === b.slice(-2)) return { text: a.slice(0, -3) + " - " + b, past };
    return one ? [{ text: a + " -", past }, { text: b, past }] : { text: a + " - " + b, past };
  }) };
}
const TIMES = ["night", "pink", "morn", "day", "sun"], INK = { night: "2,8,28", pink: "36,18,66", morn: "8,44,92", day: "5,36,82", sun: "44,12,58" };
function partOf(now) { // which part of the day the sky shows
  const { day, min } = laOf(now), [up, down] = sunOf(day), cuts = [180, up - 45, up, up + 120, down - 60, down + 45];
  return { min, part: cuts.filter(c => min >= c).length, cuts: cuts.map(c => msOf(day, c)) };
}
export function dataOf(ctx) {
  const now = ctx.now, { part, min } = partOf(now), t = ["night", "night", "pink", "morn", "day", "sun", "night"][part], down = ctx.state.down ?? {}, any = g => g.open || g.s.later;
  const gyms = PLACES.slice(0, 2).map(p => gymOf(ctx, p)), [w, b] = gyms, d = stateOf(rulesOf(ctx, "drake"), now);
  const opensToday = gyms.some(g => g.open || g.s.opens), shade = (open, later) => open ? "open" : later ? "half" : "full";
  let pic, arch = false;
  if (part === 0 || part === 6) pic = "dorm-" + shade(gyms.some(g => g.open), gyms.some(g => g.s.later));
  else if (!opensToday) { pic = "arch-" + t; arch = true; }
  else if (part <= 3) { const q = shade(w.open, w.s.later); pic = ["bear", "dawn", "rise"][part - 1] + "-" + (part === 2 && q === "full" ? "half" : q); }
  else pic = (part === 4 ? "royce-" : "powell-") + (gyms.some(g => g.open) ? "open" : part === 4 ? "half" : "full");
  const dark = t === "night" || pic === "powell-full";
  // Drake
  const k = { open: d.open, k: INK[t], pic: "D" + t + "-" + shade(d.open, d.later), re: false, line: "", hours: [], rows: [] };
  const list = d.open || d.later ? hoursOf(d.today, min) : d.k === 1 && !d.away ? hoursOf(d.spans) : null;
  if (list) { Object.assign(k, list); const hol = d.k == null && d.name && !/ break/i.test(d.name) ? d.name : null; k.label = hol ? hol + " hours:" : d.k === 1 ? "Hours Tmrw:" : "Hours Tdy:"; k.small = hol || d.k === 1 ? k.label : "Hours:"; }
  if (d.open) k.line = "Closes " + (d.today.length > 1 ? clock(Math.max(...d.today.map(x => x[1]))) : d.closes); // the last closing of the day, as on the approved screens
  else if (d.later) { k.re = d.again; k.line = (d.again ? "Reopens " : "Opens ") + clock(d.later[0]); }
  else if (!list) { k.why = d.away; k.back = backLine(d); k.label = d.unknown ? "Hours" : verb(d); k.rows = d.unknown ? [{ text: "Not Posted" }] : [{ text: d.k === 1 ? "Tmrw" : d.date }, { text: d.at }]; }
  const rec = down.wooden || down.bfit, track = down.drake, S = " Down, Last Saved Hours Shown For Now*", stale = gyms.some(g => g.s.stale) && !rec ? "New Hours Not Posted, Last Posted Hours Shown For Now*" : "";
  k.note = track ? "Track Website" + S : "";
  return {
    scene: { pic, arch, k: INK[t] }, gyms: gyms.map(({ s, ...g }) => g), why: arch ? w.s.away ?? b.s.away : null, drake: k,
    track: dark ? "rgba(130,170,220,.3)" : "rgba(5,24,54,.62)", none: dark ? "rgb(62,154,127)" : "rgb(47,121,115)",
    note: rec ? "Rec Website" + S : stale, both: rec && track ? "Rec & Track Websites" + S : rec ? "Rec Website" + S : track ? "Track Website" + S : stale,
  };
}
export function spoken(d) {
  const g = d.gyms.map(g => g.name + (g.open ? (g.pct == null ? " open, no live count" : " " + g.pct + " percent") : " closed") + ", " + g.line).join(". ");
  const k = "Drake Stadium " + (d.drake.open ? "open. " : "closed. ") + (d.drake.line || d.drake.back || "") + " " + (d.drake.label ?? "") + " " + d.drake.rows.map(r => r.text).join(", ");
  return d.size === "large" ? g + ". " + k : d.view ? k : g;
}
function rowsOf(text) { // the feed answers in JSON, or in XML if it ignores the Accept header
  if (/^\s*</.test(text)) {
    const tag = (s, k) => s.match(new RegExp("<" + k + ">([^<]*)</" + k + ">"))?.[1];
    return text.split("<CountLocationResponseModel>").slice(1).map(s => ({ FacilityId: +tag(s, "FacilityId"), LocationName: tag(s, "LocationName"), LastCount: +tag(s, "LastCount"), TotalCapacity: +tag(s, "TotalCapacity"), IsClosed: tag(s, "IsClosed") === "true", LastUpdatedDateAndTime: tag(s, "LastUpdatedDateAndTime") }));
  }
  return JSON.parse(text);
}
const sizeOf = ctx => ctx.family === "small" ? "small" : ctx.family === "medium" ? "medium" : "large";
const viewOf = ctx => sizeOf(ctx) === "large" ? 0 : ctx.state.view?.[sizeOf(ctx)] ?? 0;


export async function refreshData() { // a page that fails leaves the last good hours, and the card says so
  const get = (url, headers) => fetch(url, { headers, timeout: 12 });
  const pages = PLACES.map(async p => {
    const r = await get(p.page, {});
    if (!r.ok) throw new Error("HTTP " + r.status);
    const t = hoursText(await r.text(), p.key === "drake");
    if (!t || !readHours(t).length) throw new Error("No hours found for " + p.key);
    return t;
  });
  const feed = (async () => { const r = await get(FEED, { Accept: "application/json" }); if (!r.ok) throw new Error("HTTP " + r.status); return rowsOf(await r.text()); })();
  const [counts, ...hours] = await Promise.allSettled([feed, ...pages]);
  if (counts.status === "rejected" && hours.every(h => h.status === "rejected")) return false; // no connection: keep everything
  const old = readState(), kept = { ...old.hours }, down = {}, part = {};
  hours.forEach((h, i) => { if (h.status === "fulfilled") kept[PLACES[i].key] = h.value; else down[PLACES[i].key] = true; });
  part.hours = kept; part.down = down;
  if (counts.status === "fulfilled" && Array.isArray(counts.value)) part.counts = counts.value.filter(r => r?.FacilityId === 802 || r?.FacilityId === 803).map(r => {
    const t = String(r.LastUpdatedDateAndTime ?? "").match(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/);
    return t && { gym: r.FacilityId, name: String(r.LocationName ?? "").slice(0, 40), count: Number(r.LastCount) || 0, cap: r.IsClosed === true ? 0 : Number(r.TotalCapacity) || 0, at: [Date.UTC(t[1], t[2] - 1, t[3]) / 86400000, t[4] * 60 + +t[5]] };
  }).filter(Boolean);
  saveState(part); markLoaded();
  return true;
}
export function nextChange(state, now) { // when the card has to be drawn again: new counts, an opening, a closing or new light
  const ctx = { state, now }, { day } = laOf(now), at = [now + EVERY, ...partOf(now).cuts, msOf(day + 1, 0)];
  for (const p of PLACES) { const s = stateOf(rulesOf(ctx, p.key), now); at.push(s.open ? s.end : s.next); }
  return Math.min(...at.filter(t => t > now + 1000)) + 1000;
}
