import { useState } from "react";

import { useStore } from "../../app/Store";

import { Users } from "./Users";

import { canManageUsers } from "../../domain/permissions";

export function Settings() {
  const { state, dispatch, reload } = useStore();

  const [name, setName] = useState(state.settings.name);

  const [saved, setSaved] = useState(false);

  return (
    <>
      <div className="settings-grid">
        <article className="panel">
          <h2>Analyst profile</h2>

          <p>
            Signed in as {state.user?.username} · Role: {state.user?.role}
          </p>

          <p>Session preferences for your research workspace.</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();

              dispatch({
                type: "settings",

                settings: { ...state.settings, name: name.trim() },
              });

              setSaved(true);
            }}
          >
            <label>
              Display name
              <input
                required

                maxLength={60}

                value={name}

                onChange={(e) => {
                  setName(e.target.value);

                  setSaved(false);
                }}
              />
            </label>

            <button className="button primary">Save profile</button>

            {saved && (
              <p role="status" className="success">
                Profile saved for this session.
              </p>
            )}
          </form>
        </article>

        <article className="panel">
          <h2>Data & reproducibility</h2>

          <dl>
            <dt>Calibration target</dt>

            <dd>1% FPR</dd>

            <dt>History window</dt>

            <dd>60 seconds</dd>

            <dt>Alert source</dt>

            <dd>Synthetic fixture</dd>

            <dt>Metric source</dt>

            <dd>Saved NIRM export</dd>

            <dt>Persistence</dt>

            <dd>Server memory / session</dd>
          </dl>

          <p>
            Research settings are descriptive. Changing a profile does not
            retrain detectors or recompute metrics.
          </p>

          <button className="button danger" onClick={() => reload(true)}>
            Demonstrate API error
          </button>

          <p className="small-note">Triggers HTTP 503. Use Retry to recover.</p>
        </article>
      </div>

      {state.user && canManageUsers(state.user.role) && <Users />}
    </>
  );
}
