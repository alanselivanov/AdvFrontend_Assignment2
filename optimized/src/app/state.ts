import type {
  Dataset,
  Snapshot,
  Status,
  Settings,
  User,
} from "../domain/types";

export interface State {
  user: User | null;

  checkingSession: boolean;

  data: Snapshot;

  phase: "loading" | "success" | "error";

  error: string;

  dataset: Dataset;

  settings: Settings;
}

export type Action =
  | { type: "user"; user: User | null }
  | { type: "load" }
  | { type: "loaded"; data: Snapshot }
  | { type: "failed"; error: string }
  | { type: "dataset"; dataset: Dataset }
  | { type: "status"; id: string; status: Status }
  | { type: "settings"; settings: Settings };

export const initialState: State = {
  user: null,

  checkingSession: true,

  data: { alerts: [], experiments: [] },

  phase: "loading",

  error: "",

  dataset: "All datasets",

  settings: { name: "Alan Selivanov", targetFpr: 1, historyWindow: 60 },
};

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "user":
      return {
        ...initialState,

        user: action.user,

        checkingSession: false,

        settings: { ...initialState.settings, name: action.user?.name || "" },
      };

    case "load":
      return { ...state, phase: "loading", error: "" };

    case "loaded":
      return { ...state, phase: "success", data: action.data };

    case "failed":
      return { ...state, phase: "error", error: action.error };

    case "dataset":
      return { ...state, dataset: action.dataset };

    case "status":
      return {
        ...state,

        data: {
          ...state.data,

          alerts: state.data.alerts.map((a) =>
            a.id === action.id ? { ...a, status: action.status } : a,
          ),
        },
      };

    case "settings":
      return { ...state, settings: action.settings };
  }
}
