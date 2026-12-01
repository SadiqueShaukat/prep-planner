// Pure helpers: dates, default state, week roll-over, stats. No React in here.

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const AREA_COLORS = ["#1f6feb", "#0b8a5f", "#c2570c", "#8250df", "#cf222e", "#0a8aa6", "#bf3989", "#6b8e23"];

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

/* ---------- dates (all dates are local "YYYY-MM-DD" strings) ---------- */
const pad = (n) => String(n).padStart(2, "0");
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (iso, n) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const todayISO = () => toISO(new Date());
export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);

export const weekStartFor = (iso, startDay) => {
  const diff = (parseISO(iso).getDay() - startDay + 7) % 7;
  return addDays(iso, -diff);
};
export const weekDates = (weekStart) => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

export const monthKeyOf = (iso) => iso.slice(0, 7);
export const addMonths = (key, n) => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};
export const monthDates = (key) => {
  const [y, m] = key.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return Array.from({ length: last }, (_, i) => `${key}-${pad(i + 1)}`);
};

export const fmt = (iso, opts) => parseISO(iso).toLocaleDateString("en-GB", opts);
export const fmtShort = (iso) => fmt(iso, { weekday: "short", day: "numeric", month: "short" });
export const fmtRange = (weekStart) =>
  `${fmt(weekStart, { day: "numeric", month: "short" })} – ${fmt(addDays(weekStart, 6), {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;

/* ---------- state ---------- */
export const defaultState = () => ({
  version: 1,
  settings: { weekStartDay: 1, areas: [] },
  months: {}, // "YYYY-MM": { theme, notes, goals: { [areaId]: text } }
  weeks: {}, // weekStart: { review }
  tasks: [], // { id, title, date, areaId, done, rolled, carried, carries, createdAt }
  meta: {}, // { lastRollover }
});

export function normalise(s) {
  const d = defaultState();
  if (!s || typeof s !== "object") return d;
  return {
    ...d,
    ...s,
    settings: { ...d.settings, ...(s.settings || {}), areas: (s.settings && s.settings.areas) || [] },
    months: s.months || {},
    weeks: s.weeks || {},
    tasks: Array.isArray(s.tasks) ? s.tasks : [],
    meta: s.meta || {},
  };
}

export const hasData = (s) =>
  s.tasks.length > 0 ||
  s.settings.areas.length > 0 ||
  Object.keys(s.months).length > 0 ||
  Object.keys(s.weeks).length > 0;

/* ---------- roll-over ---------- */
// Unfinished tasks from before the current week are copied to the first day of the
// current week. The original is marked `rolled` so it is never carried twice, and
// stays unfinished in its own week so the review is honest.
export const leftoversBefore = (state, weekStart) =>
  state.tasks.filter((t) => t.date < weekStart && !t.done && !t.rolled);

export function carryOver(state, today, force = false) {
  const ws = weekStartFor(today, state.settings.weekStartDay);
  if (!force && state.meta.lastRollover === ws) return state;
  const leftovers = leftoversBefore(state, ws);
  const ids = new Set(leftovers.map((t) => t.id));
  const marked = state.tasks.map((t) => (ids.has(t.id) ? { ...t, rolled: true } : t));
  const copies = leftovers.map((t) => ({
    id: uid(),
    title: t.title,
    date: ws,
    areaId: t.areaId || null,
    done: false,
    carried: true,
    carries: (t.carries || 0) + 1,
    createdAt: Date.now(),
  }));
  return { ...state, tasks: [...marked, ...copies], meta: { ...state.meta, lastRollover: ws } };
}

/* ---------- stats ---------- */
export const tasksInDates = (tasks, dates) => {
  const set = new Set(dates);
  return tasks.filter((t) => set.has(t.date));
};

export function summarise(tasks, areas) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const rows = areas.map((a) => {
    const mine = tasks.filter((t) => t.areaId === a.id);
    const d = mine.filter((t) => t.done).length;
    return { area: a, total: mine.length, done: d, pct: mine.length ? Math.round((d / mine.length) * 100) : 0 };
  });
  const known = new Set(areas.map((a) => a.id));
  const loose = tasks.filter((t) => !t.areaId || !known.has(t.areaId));
  if (loose.length) {
    const d = loose.filter((t) => t.done).length;
    rows.push({
      area: { id: "", name: "No area", color: "#7b8794" },
      total: loose.length,
      done: d,
      pct: Math.round((d / loose.length) * 100),
    });
  }
  return { total, done, pct, rows };
}
