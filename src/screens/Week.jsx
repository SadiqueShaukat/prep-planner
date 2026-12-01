import React from "react";
import { useStore } from "../store.jsx";
import { AddTask, TaskRow, WeekNav } from "../components.jsx";
import { fmt, monthKeyOf, monthLabel, summarise, tasksInDates, weekDates } from "../logic.js";

export default function Week({ weekStart, setAnchor, go }) {
  const { state, today, currentWeekStart, pendingCarry, carryOverNow } = useStore();
  const areas = state.settings.areas;
  const dates = weekDates(weekStart);
  const tasks = tasksInDates(state.tasks, dates);
  const sum = summarise(tasks, areas);

  const mk = monthKeyOf(weekStart);
  const month = state.months[mk];
  const goals = areas.filter((a) => month && month.goals && month.goals[a.id]);

  return (
    <section>
      <WeekNav
        weekStart={weekStart}
        currentWeekStart={currentWeekStart}
        setAnchor={setAnchor}
        summary={sum.total ? `${sum.done} of ${sum.total} done` : "no tasks yet"}
      />

      {weekStart === currentWeekStart && pendingCarry > 0 && (
        <div className="note">
          {pendingCarry} unfinished {pendingCarry === 1 ? "task" : "tasks"} from earlier weeks{" "}
          {pendingCarry === 1 ? "has" : "have"} not been carried over.{" "}
          <button className="link" onClick={carryOverNow}>
            Carry over to {fmt(weekStart, { weekday: "long" })}
          </button>
        </div>
      )}

      <details className="goals-ref">
        <summary>
          {month && (month.theme || goals.length)
            ? `${monthLabel(mk)}${month.theme ? `: ${month.theme}` : ""}`
            : `${monthLabel(mk)} has no goals yet`}
        </summary>
        {goals.length > 0 ? (
          <ul className="goal-list">
            {goals.map((a) => (
              <li key={a.id}>
                <span className="chip">
                  <i style={{ background: a.color }} />
                  {a.name}
                </span>
                <p>{month.goals[a.id]}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sub">
            <button className="link" onClick={() => go("month", { month: mk })}>
              Set goals for {monthLabel(mk)}
            </button>{" "}
            to see them here while you plan the week.
          </p>
        )}
      </details>

      <div className="timetable">
        {dates.map((d) => {
          const list = tasks.filter((t) => t.date === d);
          return (
            <div key={d} className={`day${d === today ? " today" : ""}`}>
              <div className="day-head">
                <h3>{fmt(d, { weekday: "short" })}</h3>
                <span>{fmt(d, { day: "numeric", month: "short" })}</span>
              </div>
              {list.length > 0 && (
                <ul className="tasks">
                  {list.map((t) => (
                    <TaskRow key={t.id} task={t} moveTargets={dates} />
                  ))}
                </ul>
              )}
              <AddTask date={d} placeholder="Add a task" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
