import type { ProfilerOnRenderCallback } from "react";

declare global {
  interface Window {
    __perf: {
      commits: { id: string; phase: string; duration: number; time: number }[];
      rowRenders: number;
    };
  }
}

window.__perf = { commits: [], rowRenders: 0 };

export const recordCommit: ProfilerOnRenderCallback = (id, phase, duration) => {
  window.__perf.commits.push({ id, phase, duration, time: performance.now() });
};

export function countRow() {
  if (window.location.search.includes("measure")) window.__perf.rowRenders++;
}
