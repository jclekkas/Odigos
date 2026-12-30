import { getSeoMeta } from "./seoMetadata.js";

export const engines = ["Google", "Bing", "DuckDuckGo", "Yahoo", "Ecosia", "Brave"] as const;

export function publicLanding(path: unknown): path is string {
  return typeof path === "string" && /^\/[a-z0-9/-]*$/.test(path) &&
    path.length <= 160 && !!getSeoMeta(path);
}

export function searchEntry(referrer: string, href: string) {
  if (!referrer) return;
  try {
    const source = new URL(referrer);
    const target = new URL(href);
    const page = target.pathname.replace(/\/$/, "") || "/";
    if (!publicLanding(page) || !/^https?:$/.test(source.protocol)) return;
    for (const [name, value] of target.searchParams) {
      if (/^(gclid|gbraid|wbraid|dclid|msclkid|gad_source|ttclid|fbclid)$/i.test(name)) return;
      if (/^utm_medium$/i.test(name) && !/^organic(?:[ _-]search)?$/i.test(value)) return;
    }
    const host = source.hostname.replace(/^www\./, "");
    const engine = [
      /^google\.(com|ca|co\.uk|com\.au|de|fr|es|it|co\.in|co\.jp|com\.mx|com\.br)$/,
      /^bing\.com$/, /^(?:html\.)?duckduckgo\.com$/, /^(?:[a-z]{2}\.)?search\.yahoo\.com$/,
      /^ecosia\.org$/, /^search\.brave\.com$/,
    ].findIndex(pattern => pattern.test(host));
    if (engine >= 0) return {engine: engines[engine], page};
  } catch { return; }
}
