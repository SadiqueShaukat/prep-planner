import React, { useState } from "react";
import { useStore } from "./store.jsx";
import { addDays, daysBetween, fmtRange, fmtShort } from "./logic.js";

export function Bar({ pct, color }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct}%`, background: color || undefined }} />
    </div>
  );
}

/* One task: tick it, or click its title to edit, move to another day, or delete. */
export function TaskRow({ task, moveTargets = [], extra = null, showDate = false }) {
  const { state, toggleTask, updateTask, deleteTask } = useStore();
  const areas = state.settings.areas;
  const area = areas.find((a) => a.id === task.areaId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: task.title, date: task.date, areaId: task.areaId || "" });

  const targets = (moveTargets.includes(task.date) ? moveTargets : [task.date, ...moveTargets]).slice().sort();

  const open = () => {
    setDraft({ title: task.title, date: task.date, areaId: task.areaId || "" });
    setEditing(true);
  };
  const save = (e) => {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    updateTask(task.id, { title, date: draft.date, areaId: draft.areaId || null });
    setEditing(false);
  };

  return (
    <li className={`task${task.done ? " done" : ""}`}>
      <input
        type="checkbox"
        className="check"
        checked={task.done}
        onChange={() => toggleTask(task.id)}
        aria-label={`Mark "${task.title}" as done`}
      />
      <div className="task-main">
        <button type="button" className="task-title" onClick={open} title="Edit task">
          {task.title}
        </button>
        <div className="task-meta">
          {area && (
            <span className="chip">
              <i style={{ background: area.color }} />
              {area.name}
            </span>
          )}
          {task.carried && (
            <span className="carried" title="Carried over from an earlier week">
              ↻{task.carries > 1 ? ` ×${task.carries}` : ""}
            </span>
          )}
          {showDate && <span>{fmtShort(task.date)}</span>}
          {extra}
        </div>
        {editing && (
          <form
            className="edit"
            onSubmit={save}
            onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
          >
            <input
              autoFocus
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              aria-label="Task title"
            />
            <div className="edit-row">
              {targets.length > 1 && (
                <select
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  aria-label="Day"
                >
                  {targets.map((d) => (
                    <option key={d} value={d}>
                      {fmtShort(d)}
                    </option>
                  ))}
                </select>
              )}
              {areas.length > 0 && (
                <select
                  value={draft.areaId}
                  onChange={(e) => setDraft({ ...draft, areaId: e.target.value })}
                  aria-label="Prep area"
                >
                  <option value="">No area</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="edit-row">
              <button type="submit" className="btn small">
                Save
              </button>
              <button type="button" className="btn ghost small" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button type="button" className="link danger" onClick={() => deleteTask(task.id)}>
                Delete task
              </button>
            </div>
          </form>
        )}
      </div>
    </li>
  );
}

export function AddTask({ date, placeholder = "Add a task" }) {
  const { state, addTask } = useStore();
  const areas = state.settings.areas;
  const [title, setTitle] = useState("");
  const [areaId, setAreaId] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({ title, date, areaId });
    setTitle("");
  };

  return (
    <form className="add" onSubmit={submit}>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={placeholder}
        aria-label={`${placeholder} for ${fmtShort(date)}`}
      />
      {areas.length > 0 && (
        <select value={areaId} onChange={(e) => setAreaId(e.target.value)} aria-label="Prep area">
          <option value="">No area</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      )}
      <button type="submit" className="btn" disabled={!title.trim()}>
        Add
      </button>
    </form>
  );
}

const relative = (weekStart, current) => {
  const n = daysBetween(current, weekStart) / 7;
  if (n === 0) return "This week";
  if (n === 1) return "Next week";
  if (n === -1) return "Last week";
  return n > 0 ? `${n} weeks ahead` : `${-n} weeks ago`;
};

export function WeekNav({ weekStart, currentWeekStart, setAnchor, summary }) {
  return (
    <div className="weeknav">
      <button className="btn ghost nav" onClick={() => setAnchor(addDays(weekStart, -7))} aria-label="Previous week">
        ←
      </button>
      <div className="weeknav-label">
        <h1>{fmtRange(weekStart)}</h1>
        <p className="sub">
          {relative(weekStart, currentWeekStart)}
          {summary ? ` · ${summary}` : ""}
        </p>
      </div>
      <button className="btn ghost nav" onClick={() => setAnchor(addDays(weekStart, 7))} aria-label="Next week">
        →
      </button>
      {weekStart !== currentWeekStart && (
        <button className="btn ghost" onClick={() => setAnchor(null)}>
          Back to this week
        </button>
      )}
    </div>
  );
}
