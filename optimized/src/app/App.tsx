import { useState, useEffect, lazy, Suspense, useCallback } from "react";

import { Login } from "../features/auth/Login";

import {
  Activity,
  LayoutDashboard,
  ShieldAlert,
  FlaskConical,
  Settings as SettingsIcon,
  RefreshCw,
  ChevronDown,
  Network,
} from "lucide-react";

import { useStore } from "./Store";

const Overview = lazy(() =>
  import("../features/overview/Overview").then((m) => ({
    default: m.Overview,
  })),
);

const Alerts = lazy(() =>
  import("../features/alerts/Alerts").then((m) => ({ default: m.Alerts })),
);

const Experiments = lazy(() =>
  import("../features/experiments/Experiments").then((m) => ({
    default: m.Experiments,
  })),
);

const Settings = lazy(() =>
  import("../features/settings/Settings").then((m) => ({
    default: m.Settings,
  })),
);

import type { Dataset } from "../domain/types";

const tabs = [
  { name: "Overview", icon: LayoutDashboard, sub: "Your network, in context." },

  {
    name: "Alerts",

    icon: ShieldAlert,

    sub: "Investigate unusual connection behavior.",
  },

  {
    name: "Experiments",

    icon: FlaskConical,

    sub: "Compare anomaly detection methods and input representations.",
  },

  { name: "Settings", icon: SettingsIcon, sub: "Your analyst workspace." },
];

export function App() {
  const { state, dispatch, reload, logout } = useStore();

  const [logoutError, setLogoutError] = useState("");

  const [signingOut, setSigningOut] = useState(false);

  const [help, setHelp] = useState(false);

  const [page, setPage] = useState("Alerts");

  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    setPage("Alerts");

    setSelected(null);

    setLogoutError("");
  }, [state.user?.id]);

  const openAlert = useCallback((id: string) => {
    setSelected(id);

    setPage("Alerts");
  }, []);

  if (state.checkingSession)
    return (
      <main className="panel loading" role="status">
        Checking session…
      </main>
    );

  if (!state.user) return <Login />;

  const tab = tabs.find((t) => t.name === page)!;

  return (
    <Suspense
      fallback={
        <main className="panel loading" role="status">
          Loading module…
        </main>
      }
    >
      <div className="app">
        <aside className="sidebar">
          <a
            className="brand"

            href="#"

            onClick={(e) => {
              e.preventDefault();

              setPage("Alerts");
            }}
          >
            <span className="brand-icon">
              <Activity size={24} />
            </span>
            FlowLens<span className="brand-dot">.</span>
          </a>

          <div className="workspace">
            <span className="workspace-icon">
              <Network size={20} />
            </span>

            <div>
              Research workspace<small>Network security</small>
            </div>

            <ChevronDown size={15} />
          </div>

          <span className="nav-label">WORKSPACE</span>

          <nav aria-label="Main navigation">
            {tabs.map((t) => (
              <button
                key={t.name}

                className={page === t.name ? "active" : ""}

                aria-current={page === t.name ? "page" : undefined}

                onClick={() => setPage(t.name)}
              >
                <t.icon size={19} />

                {t.name}

                {t.name === "Alerts" && (
                  <span className="nav-count">
                    {
                      state.data.alerts.filter(
                        (a) =>
                          (state.dataset === "All datasets" ||
                            a.dataset === state.dataset) &&
                          a.status !== "Resolved",
                      ).length
                    }
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <div className="research-note">
              <FlaskConical size={19} />

              <strong>Behavioral evidence matters.</strong>

              <p>A workspace for exploring flow anomalies and their context.</p>

              <span>Advanced Frontend · Assignment 2</span>
            </div>

            <div className="profile">
              <span className="avatar">{state.settings.name.slice(0, 1)}</span>

              <div>
                {state.settings.name}

                <small>
                  {state.user.username} · {state.user.role}
                </small>
              </div>
            </div>

            <button
              className="button signout"

              disabled={signingOut}

              onClick={async () => {
                setSigningOut(true);

                setLogoutError("");

                try {
                  await logout();
                } catch (e) {
                  setLogoutError((e as Error).message);
                } finally {
                  setSigningOut(false);
                }
              }}
            >
              Sign out
            </button>

            {logoutError && <p role="alert">{logoutError}</p>}
          </div>
        </aside>

        <div className="main-shell">
          <header className="topbar">
            <div className="breadcrumb">
              Workspace <span>/</span> <strong>{page}</strong>
            </div>

            <div className="topbar-right">
              <button className="button" onClick={() => setHelp((h) => !h)}>
                Workspace help
              </button>
              <span className="offline-dot" /> Local research environment
              <button
                className="button mobile-signout"

                disabled={signingOut}

                onClick={async () => {
                  setSigningOut(true);

                  try {
                    await logout();
                  } catch (e) {
                    setLogoutError((e as Error).message);
                  } finally {
                    setSigningOut(false);
                  }
                }}
              >
                Sign out
              </button>
            </div>
          </header>

          <main>
            {help && (
              <div className="notice">
                Inspect synthetic network logs, review evidence, and compare
                saved detector results.
              </div>
            )}

            <div className="page-heading">
              <div>
                <span className="eyebrow">
                  NETWORK LOG & BEHAVIORAL IOC ANALYSIS
                </span>

                <h1>
                  {page} <span className="version-label">Optimized</span>
                </h1>

                <p>{tab.sub}</p>
              </div>

              <div className="page-actions">
                <label className="dataset-select">
                  <span className="sr-only">Dataset</span>

                  <select
                    value={state.dataset}

                    onChange={(e) => {
                      setSelected(null);

                      dispatch({
                        type: "dataset",

                        dataset: e.target.value as Dataset,
                      });
                    }}
                  >
                    <option>All datasets</option>
                    <option>CSE-CIC-IDS2018</option>

                    <option>CICIDS2017</option>
                  </select>
                </label>

                <button
                  className="button refresh"

                  aria-label="Refresh data"

                  disabled={state.phase === "loading"}

                  onClick={() => reload()}
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>

            <div className="data-banner">
              <span className="banner-dot" />

              <strong>Research demonstration</strong>

              <span>
                Synthetic alerts · saved experimental metrics · no live network
                monitoring
              </span>
            </div>

            {state.phase === "loading" ? (
              <div className="panel loading" role="status">
                <RefreshCw className="spin" />

                <h2>Loading research workspace…</h2>

                <p>Retrieving alerts and experiment results.</p>
              </div>
            ) : state.phase === "error" ? (
              <div className="panel error" role="alert">
                <ShieldAlert size={30} />

                <h2>Unable to load workspace</h2>

                <p>{state.error}</p>

                <button className="button primary" onClick={() => reload()}>
                  Retry
                </button>
              </div>
            ) : (
              <>
                {page === "Overview" && (
                  <Overview
                    onAlert={openAlert}

                    onViewAlerts={() => setPage("Alerts")}
                  />
                )}{" "}
                {page === "Alerts" && (
                  <Alerts selected={selected} onSelect={setSelected} />
                )}{" "}
                {page === "Experiments" && <Experiments />}{" "}
                {page === "Settings" && <Settings />}
              </>
            )}

            <footer>
              FlowLens{" "}
              <span>
                Anomaly Detection Methods for Identifying Behavioral Indicators
                of Compromise in Network Logs
              </span>
              <span>Optimized · 5,000 records</span>
            </footer>
          </main>
        </div>
      </div>
    </Suspense>
  );
}
