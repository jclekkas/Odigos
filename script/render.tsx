import { readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { HelmetProvider } from "react-helmet-async";
import App from "../client/src/App";
import { getSeoMeta } from "../shared/seoMetadata";

const shell=readFileSync("dist/public/index.html","utf8");
if (!shell.includes('<div id="root"></div>')) throw new Error("Missing static page mount");
const pages:Record<string,string> = {};
const sitemap = readFileSync("client/public/sitemap.xml","utf8");
const errors:string[] = [];
for (const [,url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const path = new URL(url).pathname;
  try {
    const context:any = {};
    const body = renderToStaticMarkup(<Router ssrPath={path}><HelmetProvider context={context}><App/></HelmetProvider></Router>);
    pages[path] = (context.helmet?.script?.toString() || "") + body;
    for (const schema of pages[path].matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) JSON.parse(schema[1]);
    if (!getSeoMeta(path) || !body.includes("<h1") || !body.includes('href="/') || body.length<800)
      errors.push(path+" meta="+!!getSeoMeta(path)+" heading="+body.includes("<h1")+" length="+body.length);
  } catch(e) { if(!errors.length) console.error(e); errors.push(path+" "+String(e)); }
}
for (const [path,body] of Object.entries(pages)) {
  for (const [,href] of body.matchAll(/href="(\/[^"]*)"/g)) {
    const target = href.split(/[?#]/)[0];
    if (!pages[target] && target!=="/legal") errors.push(path+" links to unknown "+target);
  }
}
if (!Object.keys(pages).length || errors.length) throw new Error("Invalid public pages: "+errors.join(", "));
writeFileSync("dist/public/rendered-pages.json",JSON.stringify(pages));
console.log("Rendered and checked", Object.keys(pages).length, "public pages");
