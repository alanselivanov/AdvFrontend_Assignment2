import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useCallback,
  useRef,
  type ReactNode,
} from "react";

import { api, ApiError } from "../shared/api/client";

import { initialState, reducer, type State, type Action } from "./state";

import type { Status } from "../domain/types";

interface Store {
  state: State;

  dispatch: React.Dispatch<Action>;

  reload: (fail?: boolean) => void;

  updateStatus: (id: string, status: Status) => Promise<void>;

  login: (username: string, password: string) => Promise<void>;

  logout: () => Promise<void>;
}

const Context = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const controller = useRef<AbortController | null>(null);

  const generation = useRef(0);

  const reload = useCallback((fail = false) => {
    const epoch = generation.current;

    controller.current?.abort();

    const c = new AbortController();

    controller.current = c;

    dispatch({ type: "load" });

    api

      .snapshot(c.signal, fail)

      .then((data) => {
        if (epoch === generation.current) dispatch({ type: "loaded", data });
      })

      .catch((e) => {
        if (epoch !== generation.current) return;

        if (e instanceof ApiError && e.status === 401) {
          dispatch({ type: "user", user: null });

          return;
        }

        if (e.name !== "AbortError")
          dispatch({ type: "failed", error: e.message });
      });
  }, []);

  useEffect(() => {
    let active = true;

    api

      .me()

      .then((user) => {
        if (active) {
          dispatch({ type: "user", user });

          reload();
        }
      })

      .catch(() => {
        if (active) dispatch({ type: "user", user: null });
      });

    return () => {
      active = false;

      controller.current?.abort();
    };
  }, [reload]);

  const login = async (username: string, password: string) => {
    const user = await api.login(username, password);

    generation.current++;

    dispatch({ type: "user", user });

    reload();
  };

  const logout = async () => {
    await api.logout();

    generation.current++;

    controller.current?.abort();

    dispatch({ type: "user", user: null });
  };

  const updateStatus = async (id: string, status: Status) => {
    const epoch = generation.current;

    const updated = await api.updateStatus(id, status);

    if (epoch === generation.current)
      dispatch({ type: "status", id: updated.id, status: updated.status });
  };

  return (
    <Context.Provider
      value={{ state, dispatch, reload, updateStatus, login, logout }}
    >
      {children}
    </Context.Provider>
  );
}

export function useStore() {
  const value = useContext(Context);

  if (!value) throw new Error("StoreProvider missing");

  return value;
}
