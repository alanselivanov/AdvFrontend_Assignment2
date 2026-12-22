import { useEffect, useState } from "react";

import { api } from "../../shared/api/client";

import { useStore } from "../../app/Store";

import type { User, Role } from "../../domain/types";

export function Users() {
  const { state } = useStore();

  const [users, setUsers] = useState<User[]>([]);

  const [error, setError] = useState("");

  const [pending, setPending] = useState(false);

  const [loaded, setLoaded] = useState(false);

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    setError("");

    setLoaded(false);

    api

      .users()

      .then((data) => {
        if (active) setUsers(data);
      })

      .catch((e) => {
        if (active) setError(e.message);
      })

      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [revision]);

  async function change(id: string, role: Role) {
    setPending(true);

    setError("");

    try {
      const user = await api.setRole(id, role);

      setUsers((old) => old.map((u) => (u.id === id ? user : u)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="panel">
      <h2>User management</h2>

      <p>
        Administrators manage access. Role changes apply to API requests
        immediately. Other sessions show the new role after reloading the page.
        Your own role cannot be changed here.
      </p>

      {!loaded && <p role="status">Loading users…</p>}

      {error && (
        <p role="alert">
          {error}{" "}
          <button className="button" onClick={() => setRevision((r) => r + 1)}>
            Reload users
          </button>
        </p>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>User</th>

              <th>Username</th>

              <th>Role</th>
            </tr>
          </thead>

          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.name}

                  {u.id === state.user?.id ? " (you)" : ""}
                </td>

                <td>{u.username}</td>

                <td>
                  <select
                    aria-label={`Role for ${u.username}`}

                    value={u.role}

                    disabled={pending || u.id === state.user?.id}

                    onChange={(e) => change(u.id, e.target.value as Role)}
                  >
                    <option value="admin">Administrator</option>

                    <option value="analyst">Analyst</option>

                    <option value="viewer">Viewer</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
