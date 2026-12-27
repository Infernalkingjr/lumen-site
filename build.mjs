import { build } from "esbuild";
await build({ entryPoints: ["src/main.js"], bundle: true, minify: true, outfile: "app.js", format: "iife", target: "es2022", legalComments: "eof", loader: { ".glsl": "text", ".webp": "dataurl" } });
