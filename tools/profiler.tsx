import React from "react";
import { createRoot } from "react-dom/client";
// Official React DevTools UI, kept outside the production application entries.
import {
  initialize as initBackend,
  activate,
} from "react-devtools-inline/backend";
import { initialize as initFrontend } from "react-devtools-inline/frontend";
document.body.style.cssText = "margin:0;background:#eef3f7;font-family:Arial";
document.body.innerHTML =
  '<header style="padding:12px 18px;background:#111e32;color:white">FlowLens · React DevTools Profiler · development build</header><div style="display:grid;grid-template-columns:48% 52%;height:calc(100vh - 43px)"><iframe id="target" title="Application under profile" style="width:100%;height:100%;border:0"></iframe><div id="devtools"></div></div>';
const iframe = document.getElementById("target") as HTMLIFrameElement;
const target = iframe.contentWindow!;
target.document.open();
target.document.write(
  '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div></body></html>',
);
target.document.close();
initBackend(target);
const DevTools = initFrontend(target);
createRoot(document.getElementById("devtools")!).render(
  <DevTools showTabBar={true} defaultTab="profiler" />,
);
activate(target);
const script = target.document.createElement("script");
script.type = "module";
script.textContent = `import RefreshRuntime from '/@react-refresh';RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>(type)=>type;window.__vite_plugin_react_preamble_installed__=true;import('/src/main.tsx');`;
target.document.body.appendChild(script);
