import React, { useState } from "react";
import { useStore } from "./store.jsx";
import { monthKeyOf, weekStartFor } from "./logic.js";
import Today from "./screens/Today.jsx";
import Week from "./screens/Week.jsx";
import Month from "./screens/Month.jsx";
import Review from "./screens/Review.jsx";
import Settings from "./screens/Settings.jsx";

const TABS = [
  ["today", "Today"],
  ["week", "Week"],
  ["month", "Month"],
  ["review", "Review"],
  ["settings", "Settings"],
];

const STATUS_LABEL = {
  loading: "Connecting",
  synced: "Synced",
  saving: "Saving",
  offline: "Offline, saved on this device",
  locked: "Passphrase needed",
  conflict: "Needs attention",
};

function PassphrasePrompt() {
  const { savePassphrase } = useStore();
  const [value, setValue] = useState("");
  return (
    <form
      className="banner"
      role="alert"
      onSubmit={(e) => {
        e.preventDefault();
        if (value) savePassphrase(value);
      }}
    >
      <p>This planner is protected. Enter the passphrase to load your data on this device.</p>
      <div className="edit-row">
        <input
          type="password"
          className="field narrow"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Passphrase"
        />
        <button type="submit" className="btn">
          Unlock
        </button>
      </div>
    </form>
  );
}

function ConflictBanner() {
  const { conflict, adoptServer, keepMine } = useStore();
  const when = conflict && conflict.updatedAt ? new Date(conflict.updatedAt).toLocaleString("en-GB") : "";
  return (
    <div className="banner" role="alert">
      <p>
        Another device saved changes{when ? ` on ${when}` : ""} while this device had unsaved edits. Choose which
        version to keep.
      </p>
      <div className="edit-row">
        <button className="btn" onClick={adoptServer}>
          Use the saved version
        </button>
        <button className="btn ghost" onClick={keepMine}>
          Keep this device's version
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const { state, today, status, sync } = useStore();
  const [tab, setTab] = useState("today");
  const [weekAnchor, setWeekAnchor] = useState(null);
  const [reviewAnchor, setReviewAnchor] = useState(null);
  const [month, setMonth] = useState(null);

  const startDay = state.settings.weekStartDay;
  const weekStart = weekStartFor(weekAnchor || today, startDay);
  const reviewWeek = weekStartFor(reviewAnchor || today, startDay);
  const monthKey = month || monthKeyOf(today);

  const go = (target, opts = {}) => {
    if (opts.week) setWeekAnchor(opts.week);
    if (opts.month) setMonth(opts.month);
    setTab(target);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app">
      <header className="top">
        <span className="brand">Prep Planner</span>
        <button className={`status ${status}`} onClick={sync} title="Sync now">
          <i />
          {STATUS_LABEL[status]}
        </button>
      </header>

      <nav className="tabs" aria-label="Sections">
        {TABS.map(([id, label]) => (
          <button key={id} className="tab" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>
            {label}
          </button>
        ))}
      </nav>

      {status === "locked" && <PassphrasePrompt />}
      {status === "conflict" && <ConflictBanner />}

      <main>
        {tab === "today" && <Today go={go} />}
        {tab === "week" && <Week weekStart={weekStart} setAnchor={setWeekAnchor} go={go} />}
        {tab === "month" && <Month monthKey={monthKey} setMonth={setMonth} go={go} />}
        {tab === "review" && <Review weekStart={reviewWeek} setAnchor={setReviewAnchor} />}
        {tab === "settings" && <Settings />}
      </main>
    </div>
  );
}
