import React from "react";
import { useStore } from "../store.jsx";
import { Bar, TaskRow, WeekNav } from "../components.jsx";
import { addDays, fmt, summarise, tasksInDates, weekDates } from "../logic.js";

export default function Review({ weekStart, setAnchor }) {
  const { state, currentWeekStart, setWeekReview } = useStore();
  const areas = state.settings.areas;
  const dates = weekDates(weekStart);
  const tasks = tasksInDates(state.tasks, dates);
  const sum = summarise(tasks, areas);
  const unfinished = tasks.filter((t) => !t.done);
  const review = (state.weeks[weekStart] && state.weeks[weekStart].review) || "";

  // Completion for the six weeks ending with the one on screen.
  const trend = Array.from({ length: 6 }, (_, i) => {
    const ws = addDays(weekStart, -7 * (5 - i));
    const s = summarise(tasksInDates(state.tasks, weekDates(ws)), []);
    return { ws, total: s.total, pct: s.pct, current: ws === weekStart };
  });

  return (
    <section>
      <WeekNav
        weekStart={weekStart}
        currentWeekStart={currentWeekStart}
        setAnchor={setAnchor}
        summary={sum.total ? `${sum.pct}% complete` : "no tasks"}
      />

      {sum.total === 0 ? (
        <div className="note">No tasks were planned for this week, so there is nothing to review yet.</div>
      ) : (
        <div className="review-grid">
          <div className="panel">
            <h2>
              {sum.done} of {sum.total} tasks done
            </h2>
            <div className="area-bars">
              {sum.rows.map((r) => (
                <div key={r.area.id || "none"} className="area-bar">
                  <div className="area-bar-head">
                    <span className="chip">
                      <i style={{ background: r.area.color }} />
                      {r.area.name}
                    </span>
                    <span className="sub">
                      {r.done}/{r.total}
                    </span>
                  </div>
                  <Bar pct={r.pct} color={r.area.color} />
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>Last six weeks</h2>
            <div className="trend" role="img" aria-label="Completion percentage for the last six weeks">
              {trend.map((w) => (
                <div key={w.ws} className={`trend-col${w.current ? " current" : ""}`}>
                  <div className="trend-bar">
                    {w.total > 0 && <span style={{ height: `${Math.max(w.pct, 3)}%` }} />}
                  </div>
                  <b>{w.total ? `${w.pct}%` : "–"}</b>
                  <small>{fmt(w.ws, { day: "numeric", month: "short" })}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {unfinished.length > 0 && (
        <div className="panel">
          <h2>Not finished</h2>
          <ul className="tasks">
            {unfinished.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                showDate
                moveTargets={dates}
                extra={t.rolled ? <span>carried to a later week</span> : null}
              />
            ))}
          </ul>
          {weekStart >= currentWeekStart && (
            <p className="sub">Unfinished tasks move to the start of the next week automatically.</p>
          )}
        </div>
      )}

      <div className="panel">
        <label className="label" htmlFor="review">
          Review notes
        </label>
        <textarea
          id="review"
          className="field"
          rows={6}
          value={review}
          onChange={(e) => setWeekReview(weekStart, e.target.value)}
          placeholder="What went well? What got in the way? What should next week focus on?"
        />
      </div>
    </section>
  );
}
