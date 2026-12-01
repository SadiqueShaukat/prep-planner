import React from "react";
import { useStore } from "../store.jsx";
import { Bar } from "../components.jsx";
import { addMonths, monthDates, monthKeyOf, monthLabel, summarise, tasksInDates } from "../logic.js";

const isEmpty = (m) => !m || (!m.theme && !m.notes && !Object.values(m.goals || {}).some(Boolean));

export default function Month({ monthKey, setMonth, go }) {
  const { state, today, setMonth: saveMonth, setMonthGoal, copyMonth } = useStore();
  const areas = state.settings.areas;
  const m = { theme: "", notes: "", goals: {}, ...state.months[monthKey] };
  const sum = summarise(tasksInDates(state.tasks, monthDates(monthKey)), areas);
  const prev = addMonths(monthKey, -1);
  const thisMonth = monthKeyOf(today);

  return (
    <section>
      <div className="weeknav">
        <button className="btn ghost nav" onClick={() => setMonth(addMonths(monthKey, -1))} aria-label="Previous month">
          ←
        </button>
        <div className="weeknav-label">
          <h1>{monthLabel(monthKey)}</h1>
          <p className="sub">
            {monthKey === thisMonth ? "This month" : monthKey > thisMonth ? "Upcoming" : "Past"}
            {sum.total ? ` · ${sum.done} of ${sum.total} tasks done` : ""}
          </p>
        </div>
        <button className="btn ghost nav" onClick={() => setMonth(addMonths(monthKey, 1))} aria-label="Next month">
          →
        </button>
        {monthKey !== thisMonth && (
          <button className="btn ghost" onClick={() => setMonth(null)}>
            Back to this month
          </button>
        )}
      </div>

      {isEmpty(state.months[monthKey]) && !isEmpty(state.months[prev]) && (
        <div className="note">
          <button className="link" onClick={() => copyMonth(prev, monthKey)}>
            Start from {monthLabel(prev)}'s plan
          </button>{" "}
          and edit it, or fill in a new one below.
        </div>
      )}

      <div className="panel">
        <label className="label" htmlFor="theme">
          Theme for the month
        </label>
        <input
          id="theme"
          className="field"
          value={m.theme}
          onChange={(e) => saveMonth(monthKey, { theme: e.target.value })}
          placeholder="For example: AWS certification and first mock interviews"
        />
      </div>

      {areas.length === 0 ? (
        <div className="note">
          Add prep areas in{" "}
          <button className="link" onClick={() => go("settings")}>
            Settings
          </button>{" "}
          to set a goal for each one.
        </div>
      ) : (
        <div className="goal-grid">
          {areas.map((a) => {
            const row = sum.rows.find((r) => r.area.id === a.id);
            return (
              <div key={a.id} className="panel">
                <div className="goal-head">
                  <label className="label" htmlFor={`goal-${a.id}`}>
                    <span className="chip">
                      <i style={{ background: a.color }} />
                      {a.name}
                    </span>
                  </label>
                  {row && row.total > 0 && (
                    <span className="sub">
                      {row.done} of {row.total} done
                    </span>
                  )}
                </div>
                <textarea
                  id={`goal-${a.id}`}
                  className="field"
                  rows={4}
                  value={m.goals[a.id] || ""}
                  onChange={(e) => setMonthGoal(monthKey, a.id, e.target.value)}
                  placeholder="What should be true by the end of the month?"
                />
                {row && row.total > 0 && <Bar pct={row.pct} color={a.color} />}
              </div>
            );
          })}
        </div>
      )}

      <div className="panel">
        <label className="label" htmlFor="notes">
          Milestones and notes
        </label>
        <textarea
          id="notes"
          className="field"
          rows={4}
          value={m.notes}
          onChange={(e) => saveMonth(monthKey, { notes: e.target.value })}
          placeholder="Exam dates, application deadlines, interviews booked"
        />
      </div>
    </section>
  );
}
