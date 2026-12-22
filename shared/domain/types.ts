export type Dataset = "All datasets" | "CSE-CIC-IDS2018" | "CICIDS2017";

export type Status = "New" | "Investigating" | "Resolved";

export type Role = "admin" | "analyst" | "viewer";

export interface User {
  id: string;

  username: string;

  name: string;

  role: Role;
}

export interface Alert {
  id: string;

  timestamp: string;

  source: string;

  destination: string;

  port: number;

  protocol: string;

  score: number;

  threshold: number;

  severity: "High" | "Medium" | "Low";

  status: Status;

  category: string;

  connections: number;

  uniqueDestinations: number;

  bytes: number;

  dataset: Dataset;

  history: number[];
}

export interface Experiment {
  dataset: Dataset;

  model: string;

  representation: string;

  fpr: number;

  recall: number;

  precision: number;

  f1: number;

  ap: number;
}

export interface Settings {
  name: string;

  targetFpr: number;

  historyWindow: number;
}

export interface Snapshot {
  alerts: Alert[];

  experiments: Experiment[];
}
