import type { Role } from "./types";

export const canInvestigate = (role: Role) =>
  role === "admin" || role === "analyst";

export const canManageUsers = (role: Role) => role === "admin";
