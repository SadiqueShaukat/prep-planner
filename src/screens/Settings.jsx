import React, { useRef, useState } from "react";
import { useStore } from "../store.jsx";
import { DAY_NAMES, todayISO } from "../logic.js";

const STATUS_TEXT = {
  loading: "Connecting",
  synced: "Saved and in sync",
  saving: "Saving",
  offline: "Offline. Changes are kept on this device and sync when the connection returns.",
  locked: "Passphrase needed",
  conflict: "Two versions exist. Choose one at the top of the page.",
};

export default function Settings() {
  const { state, status, sync, setWeekStartDay, addArea, updateArea, deleteArea, importState } = useStore();
  const { weekStartDay, areas } = state.settings;
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const fileRef = useRef(null);

  const submitArea = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addArea(name);
    setName("");
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `prep-planner-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      if (!obj || !Array.isArray(obj.tasks) || !obj.settings) throw new Error("Not a Prep Planner backup");
      if (!window.confirm("Replace everything in the app with the contents of this file?")) return;
      importState(obj);
      setMsg("Backup imported.");
    } catch (err) {
      setMsg(`Could not import: ${err.message}`);
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>Settings</h1>
      </div>

      <div className="panel">
        <h2>Week</h2>
        <label className="label" htmlFor="wsd">
          Weeks start on
        </label>
        <select
          id="wsd"
          className="field narrow"
          value={weekStartDay}
          onChange={(e) => setWeekStartDay(e.target.value)}
        >
          {DAY_NAMES.map((d, i) => (
            <option key={d} value={i}>
              {d}
            </option>
          ))}
        </select>
        <p className="sub">
          You can change this at any time. Tasks keep their dates; only the grouping into weeks changes. Review notes
          stay attached to the week start they were written under.
        </p>
      </div>

      <div className="panel">
        <h2>Prep areas</h2>
        {areas.length === 0 && <p className="sub">No areas yet. Add the topics you are preparing, one at a time.</p>}
        <ul className="area-list">
          {areas.map((a) => (
            <li key={a.id}>
              <input
                type="color"
                value={a.color}
                onChange={(e) => updateArea(a.id, { color: e.target.value })}
                aria-label={`Colour for ${a.name}`}
              />
              <input
                className="field"
                value={a.name}
                onChange={(e) => updateArea(a.id, { name: e.target.value })}
                aria-label="Area name"
              />
              <button
                className="link danger"
                onClick={() =>
                  window.confirm(`Delete "${a.name}"? Its tasks stay, but lose their area.`) && deleteArea(a.id)
                }
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
        <form className="add" onSubmit={submitArea}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New area, for example System design"
            aria-label="New prep area"
          />
          <button type="submit" className="btn" disabled={!name.trim()}>
            Add area
          </button>
        </form>
      </div>

      <div className="panel">
        <h2>Data</h2>
        <p className="sub">{STATUS_TEXT[status]}</p>
        <div className="edit-row">
          <button className="btn ghost" onClick={sync}>
            Sync now
          </button>
          <button className="btn ghost" onClick={exportData}>
            Download backup
          </button>
          <button className="btn ghost" onClick={() => fileRef.current && fileRef.current.click()}>
            Restore from backup
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
        </div>
        {msg && <p className="sub">{msg}</p>}
      </div>
    </section>
  );
}
