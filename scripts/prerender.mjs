import {build} from "esbuild";
import path from "node:path";
await build({
  entryPoints:["script/render.tsx"], platform:"node", format:"cjs", packages:"external",
  alias:{"@":path.resolve("client/src"),"@shared":path.resolve("shared"),"@dataset":path.resolve("data")},
  outfile:"dist/render.cjs",bundle:true,jsx:"automatic",define:{"import.meta.env":"{}"}
});
process.env.NODE_ENV="production";
await import("../dist/render.cjs");
