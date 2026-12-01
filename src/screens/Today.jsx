import React from "react";
import { useStore } from "../store.jsx";
import { AddTask, Bar, TaskRow } from "../components.jsx";
import { addDays, addMonths, daysBetween, fmt, monthKeyOf, monthLabel } from "../logic.js";

export default function Today({ go }) {
  const { state, today, currentWeekStart, updateTask } = useStore();
  const areas = state.settings.areas;

  const todays = state.tasks.filter((t) => t.date === today);
  const done = todays.filter((t) => t.done).length;
  const pct = todays.length ? Math.round((done / todays.length) * 100) : 0;
  const missed = state.tasks.filter((t) => t.date >= currentWeekStart && t.date < today && !t.done);
  const next7 = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  // Nudges: plan the next week / month before it starts.
  const nextWeek = addDays(currentWeekStart, 7);
  const nextWeekHasTasks = state.tasks.some((t) => t.date >= nextWeek && t.date < addDays(nextWeek, 7));
  const planWeekNudge = !nextWeekHasTasks && daysBetween(today, nextWeek) <= 2;

  const nextMonth = addMonths(monthKeyOf(today), 1);
  const nm = state.months[nextMonth];
  const nextMonthEmpty = !nm || (!nm.theme && !nm.notes && !Object.values(nm.goals || {}).some(Boolean));
  const planMonthNudge = nextMonthEmpty && daysBetween(today, `${nextMonth}-01`) <= 3;

  const firstRun = areas.length === 0 && state.tasks.length === 0;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{fmt(today, { weekday: "long", day: "numeric", month: "long" })}</h1>
          <p className="sub">
            {todays.length ? `${done} of ${todays.length} done today` : "Nothing planned for today yet"}
          </p>
        </div>
        {todays.length > 0 && (
          <div className="head-bar">
            <Bar pct={pct} />
          </div>
        )}
      </div>

      {firstRun && (
        <div className="note">
          Start by adding your prep areas (for example AWS, SQL, system design) in{" "}
          <button className="link" onClick={() => go("settings")}>
            Settings
          </button>
          . Then set the month's goals and plan the week.
        </div>
      )}
      {planMonthNudge && (
        <div className="note">
          {monthLabel(nextMonth)} has no plan yet.{" "}
          <button className="link" onClick={() => go("month", { month: nextMonth })}>
            Plan {monthLabel(nextMonth)}
          </button>
        </div>
      )}
      {planWeekNudge && (
        <div className="note">
          Next week has no tasks yet.{" "}
          <button className="link" onClick={() => go("week", { week: nextWeek })}>
            Plan next week
          </button>
        </div>
      )}

      <div className="panel">
        {todays.length > 0 && (
          <ul className="tasks">
            {todays.map((t) => (
              <TaskRow key={t.id} task={t} moveTargets={next7} />
            ))}
          </ul>
        )}
        <AddTask date={today} placeholder="Add a task for today" />
      </div>

      {missed.length > 0 && (
        <div className="panel">
          <h2>Missed earlier this week</h2>
          <ul className="tasks">
            {missed.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                showDate
                moveTargets={next7}
                extra={
                  <button className="link" onClick={() => updateTask(t.id, { date: today })}>
                    Move to today
                  </button>
                }
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
