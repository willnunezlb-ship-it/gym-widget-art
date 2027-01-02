// Build 1.3.8 | Posted 1:56 AM, Jan 2, 2027
// @ts-nocheck
// Where everything stands on a card of a given size.
import { H0, W0, penOf, words } from "./drawing"
import { dataOf, spoken } from "./load"

export function cardOf(state, now, size, w, h) { // all that the screen code needs, in points
  const view = size === "large" ? 0 : state.view?.[size] ?? 0, d = { ...dataOf({ state, now }), size, view }, W = W0[size], H = H0[size], tall = h > 1.2 * H || w > 1.2 * W;
  const k = tall ? Math.min(w / W, h / H) : Math.max(w / W, h / H), left = (w - W * k) / 2, top = (h - H * k) / 2, f = Math.min(w / W, h / H), lx = (w - W * f) / 2, ly = (h - H * f) / 2, big = size === "large";
  const pawOf = v => d.scene.arch && !v ? { x: 310.6, y: big ? 11 : 5 } : { x: 307, y: big ? 14 : 9 };
  const shut = v => v ? !d.drake.open : d.gyms.every(g => !g.open), file = n => n + "-" + size[0] + ".jpg";
  return {
    view, big, spin: state.spin ?? 0, label: v => spoken({ ...d, view: v }),
    pictures: v => big ? [{ file: file(d.scene.pic), dark: shut(0), x: left, y: top, w: W * k, h: 181 * k }, { file: file(d.drake.pic), dark: shut(1), x: left, y: top + 181 * k, w: W * k, h: 177 * k }]
      : [{ file: file(v ? d.drake.pic : d.scene.pic), dark: shut(v), x: 0, y: 0, w, h }],
    words: v => { // paint writes with any pen, draw with the one over the app's canvas
      const paint = c => { c.translate(lx, ly); c.scale(f, f); words(c, { ...d, view: v }); };
      const { pic, k: ink, ...drake } = d.drake; // the key holds all that the words show, so the same words share one picture
      return { key: JSON.stringify([size, v, w, h, d.scene.arch, d.gyms, d.why, drake, d.track, d.none, d.note, d.both]), width: w, height: h, paint, draw: ctx => paint(penOf(ctx)) };
    },
    bear: v => ({ x: lx + pawOf(v).x * f, y: ly + pawOf(v).y * f, w: 24 * f, h: 23 * f }),
    gyms: d.gyms.map(g => ({ name: g.name, text: g.pct != null ? g.pct + "%" : g.open ? "Open" : "Closed" })), drake: d.drake.open ? "Open" : "Closed",
  };
}
