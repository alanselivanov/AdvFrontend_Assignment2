import { useState } from "react";

import { useStore } from "../../app/Store";

export function Login() {
  const { login } = useStore();

  const [username, setUsername] = useState("");

  const [password, setPassword] = useState("");

  const [pending, setPending] = useState(false);

  const [error, setError] = useState("");

  return (
    <main className="login-screen">
      <section className="panel login-card">
        <span className="eyebrow">FLOWLENS WORKSPACE</span>

        <h1>Sign in</h1>

        <p>Network log and behavioral IoC analysis</p>

        <form
          onSubmit={async (e) => {
            e.preventDefault();

            setPending(true);

            setError("");

            try {
              await login(username, password);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setPending(false);
            }
          }}
        >
          <label>
            Username
            <input
              autoComplete="username"

              required

              value={username}

              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label>
            Password
            <input
              type="password"

              autoComplete="current-password"

              required

              value={password}

              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button className="button primary" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </button>

          {error && <p role="alert">{error}</p>}
        </form>

        <div className="notice">
          <strong>Local demonstration accounts</strong>

          <p>
            admin / Admin123! — manage users and investigations
            <br />
            analyst / Analyst123! — update investigations
            <br />
            viewer / Viewer123! — read-only access
          </p>
        </div>
      </section>
    </main>
  );
}
