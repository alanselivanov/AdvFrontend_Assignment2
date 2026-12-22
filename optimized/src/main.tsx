import React from "react";

import ReactDOM from "react-dom/client";

import { StoreProvider } from "./app/Store";

import { App } from "./app/App";

import { recordCommit } from "./performance";

import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.Profiler id="Workspace" onRender={recordCommit}>
    <StoreProvider>
      <App />
    </StoreProvider>
  </React.Profiler>,
);
