import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AREA_COLORS, carryOver, defaultState, hasData, leftoversBefore, normalise, todayISO, uid, weekStartFor } from "./logic.js";

/*
 * Storage model
 *  - localStorage is a cache: the app works instantly and offline.
 *  - /api/state (Netlify Function + Blobs) is the shared copy across devices.
 *  - Every save sends the revision it was based on. If another device saved in the
 *    meantime the server answers 409 and the app asks which version to keep.
 */

const LS_KEY = "prep-planner:v1";
const PASS_KEY = "prep-planner:passphrase";
const API = "/api/state";

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

const ls = () => {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
};
const readLocal = () => {
  const s = ls();
  if (!s) return null;
  try {
    return JSON.parse(s.getItem(LS_KEY));
  } catch {
    return null;
  }
};
const writeLocal = (obj) => {
  const s = ls();
  if (!s) return;
  try {
    s.setItem(LS_KEY, JSON.stringify(obj));
  } catch {
    /* storage full or blocked: the server copy still works */
  }
};
const headers = () => {
  const h = { "content-type": "application/json" };
  const s = ls();
  const p = s && s.getItem(PASS_KEY);
  if (p) h["x-passphrase"] = p;
  return h;
};

export function StoreProvider({ children, initialState }) {
  const [boot] = useState(readLocal);
  const [state, setState] = useState(() => normalise(initialState || (boot && boot.state)));
  const [status, setStatus] = useState("loading"); // loading | synced | saving | offline | locked | conflict
  const [conflict, setConflict] = useState(null);
  const [today, setToday] = useState(todayISO);

  const stateRef = useRef(state);
  const revRef = useRef((boot && boot.rev) || 0);
  const dirtyRef = useRef(Boolean(boot && boot.dirty));
  const timerRef = useRef(null);
  const pushingRef = useRef(false);

  const persist = () => writeLocal({ state: stateRef.current, rev: revRef.current, dirty: dirtyRef.current });

  const commit = useCallback((next, markDirty) => {
    stateRef.current = next;
    setState(next);
    if (markDirty) dirtyRef.current = true;
    persist();
  }, []);

  /* ----- push local changes to the server ----- */
  const push = useCallback(async () => {
    if (pushingRef.current) return;
    pushingRef.current = true;
    setStatus("saving");
    try {
      const sent = stateRef.current;
      const r = await fetch(API, {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({ baseRev: revRef.current, state: sent }),
      });
      if (r.status === 401) return setStatus("locked");
      if (r.status === 409) {
        setConflict(await r.json());
        return setStatus("conflict");
      }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const doc = await r.json();
      revRef.current = doc.rev;
      if (stateRef.current === sent) dirtyRef.current = false;
      persist();
      if (dirtyRef.current) {
        // edited again while saving
        pushingRef.current = false;
        return push();
      }
      setStatus("synced");
    } catch {
      setStatus("offline");
    } finally {
      pushingRef.current = false;
    }
  }, []);

  const schedulePush = useCallback(() => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(push, 700);
  }, [push]);

  /* ----- edits ----- */
  const update = useCallback(
    (fn) => {
      commit(fn(stateRef.current), true);
      schedulePush();
    },
    [commit, schedulePush]
  );

  const runCarryOver = useCallback(
    (force = false) => {
      const next = carryOver(stateRef.current, todayISO(), force);
      if (next !== stateRef.current) {
        commit(next, true);
        schedulePush();
      }
    },
    [commit, schedulePush]
  );

  /* ----- pull the server copy ----- */
  const pull = useCallback(async () => {
    try {
      const r = await fetch(API, { headers: headers(), cache: "no-store" });
      if (r.status === 401) return setStatus("locked");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const doc = await r.json(); // throws when /api/state is not served (plain `vite` dev)
      if (!doc.state) {
        revRef.current = doc.rev || 0;
        if (dirtyRef.current || hasData(stateRef.current)) {
          dirtyRef.current = true;
          return push();
        }
        return setStatus("synced");
      }
      if (dirtyRef.current) {
        if (doc.rev === revRef.current) return push();
        setConflict(doc);
        return setStatus("conflict");
      }
      if (doc.rev !== revRef.current) {
        revRef.current = doc.rev;
        commit(normalise(doc.state), false);
      }
      setStatus("synced");
    } catch {
      setStatus("offline");
    }
  }, [commit, push]);

  const sync = useCallback(async () => {
    await pull();
    runCarryOver();
  }, [pull, runCarryOver]);

  useEffect(() => {
    sync();
    const onWake = () => {
      if (document.visibilityState === "hidden") return;
      setToday(todayISO());
      sync();
    };
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [sync]);

  /* ----- conflict + passphrase ----- */
  const adoptServer = useCallback(() => {
    if (!conflict) return;
    revRef.current = conflict.rev;
    dirtyRef.current = false;
    commit(normalise(conflict.state), false);
    setConflict(null);
    setStatus("synced");
  }, [conflict, commit]);

  const keepMine = useCallback(() => {
    if (!conflict) return;
    revRef.current = conflict.rev;
    dirtyRef.current = true;
    setConflict(null);
    persist();
    push();
  }, [conflict, push]);

  const savePassphrase = useCallback(
    (p) => {
      const s = ls();
      if (s) s.setItem(PASS_KEY, p);
      sync();
    },
    [sync]
  );

  /* ----- actions ----- */
  const actions = useMemo(
    () => ({
      addTask: ({ title, date, areaId }) => {
        const t = title.trim();
        if (!t) return;
        update((s) => ({
          ...s,
          tasks: [...s.tasks, { id: uid(), title: t, date, areaId: areaId || null, done: false, createdAt: Date.now() }],
        }));
      },
      updateTask: (id, patch) =>
        update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      toggleTask: (id) =>
        update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      deleteTask: (id) => update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) })),

      setWeekStartDay: (n) => update((s) => ({ ...s, settings: { ...s.settings, weekStartDay: Number(n) } })),
      addArea: (name) => {
        const n = name.trim();
        if (!n) return;
        update((s) => {
          const color = AREA_COLORS[s.settings.areas.length % AREA_COLORS.length];
          return { ...s, settings: { ...s.settings, areas: [...s.settings.areas, { id: uid(), name: n, color }] } };
        });
      },
      updateArea: (id, patch) =>
        update((s) => ({
          ...s,
          settings: { ...s.settings, areas: s.settings.areas.map((a) => (a.id === id ? { ...a, ...patch } : a)) },
        })),
      deleteArea: (id) =>
        update((s) => ({
          ...s,
          settings: { ...s.settings, areas: s.settings.areas.filter((a) => a.id !== id) },
          tasks: s.tasks.map((t) => (t.areaId === id ? { ...t, areaId: null } : t)),
        })),

      setMonth: (key, patch) =>
        update((s) => ({ ...s, months: { ...s.months, [key]: { theme: "", notes: "", goals: {}, ...s.months[key], ...patch } } })),
      setMonthGoal: (key, areaId, text) =>
        update((s) => {
          const m = { theme: "", notes: "", goals: {}, ...s.months[key] };
          return { ...s, months: { ...s.months, [key]: { ...m, goals: { ...m.goals, [areaId]: text } } } };
        }),
      copyMonth: (from, to) =>
        update((s) => {
          const src = s.months[from];
          if (!src) return s;
          return { ...s, months: { ...s.months, [to]: { ...src, goals: { ...src.goals } } } };
        }),
      setWeekReview: (weekStart, review) =>
        update((s) => ({ ...s, weeks: { ...s.weeks, [weekStart]: { ...s.weeks[weekStart], review } } })),

      carryOverNow: () => runCarryOver(true),
      importState: (obj) => update(() => normalise(obj)),
    }),
    [update, runCarryOver]
  );

  const currentWeekStart = weekStartFor(today, state.settings.weekStartDay);
  const pendingCarry = leftoversBefore(state, currentWeekStart).length;

  const value = {
    state,
    today,
    currentWeekStart,
    pendingCarry,
    status,
    conflict,
    sync,
    adoptServer,
    keepMine,
    savePassphrase,
    ...actions,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
