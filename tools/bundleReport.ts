import type { Plugin } from "vite";
import { gzipSync } from "node:zlib";
import fs from "node:fs";
import path from "node:path";
export function bundleReport(variant: string): Plugin {
  return {
    name: "bundle-report",
    writeBundle(output, bundle) {
      const chunks = Object.values(bundle)
        .filter((c) => c.type === "chunk")
        .map((c) => ({
          file: c.fileName,
          entry: c.isEntry,
          bytes: fs.statSync(path.resolve(output.dir!, c.fileName)).size,
          gzip: gzipSync(fs.readFileSync(path.resolve(output.dir!, c.fileName)))
            .byteLength,
          imports: c.imports,
          dynamicImports: c.dynamicImports,
          modules: Object.keys(c.modules).map((m) =>
            m.replaceAll("\\", "/").replace(/^.*\/assignment 2\//, ""),
          ),
        }));
      fs.mkdirSync("docs/bundles", { recursive: true });
      fs.writeFileSync(
        `docs/bundles/${variant}.json`,
        JSON.stringify(chunks, null, 2),
      );
    },
  };
}
