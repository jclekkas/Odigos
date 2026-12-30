import { getSeoMeta } from "../shared/seoMetadata.js";
import { CANONICAL_ORIGIN } from "../shared/siteConfig.js";

/**
 * Replace the generic SPA shell metadata with page-specific values.
 * Always emits a canonical + og:url — falls back to a self-referencing
 * canonical built from the pathname when no explicit metadata exists,
 * so every response has one instead of letting Google pick its own.
 */
export function injectSeoMeta(html: string, pathname: string): string {
  const meta = getSeoMeta(pathname);
  const normalizedPath =
    pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  const canonical = meta?.canonical ?? `${CANONICAL_ORIGIN}${normalizedPath}`;

  let out = html;

  if (meta) {
    out = out.replace(
      /<title>[^<]*<\/title>/,
      `<title>${escHtml(meta.title)}</title>`,
    );

    out = out.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escAttr(meta.description)}" />`,
    );

    out = out.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escAttr(meta.title)}" />`,
    );

    out = out.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escAttr(meta.description)}" />`,
    );

    out = out.replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escAttr(meta.title)}" />`,
    );

    out = out.replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escAttr(meta.description)}" />`,
    );
  }

  if (out.includes('rel="canonical"')) {
    out = out.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${escAttr(canonical)}" />`,
    );
  } else {
    out = out.replace(
      "</head>",
      `  <link rel="canonical" href="${escAttr(canonical)}" />\n  </head>`,
    );
  }

  if (out.includes('property="og:url"')) {
    out = out.replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${escAttr(canonical)}" />`,
    );
  } else {
    out = out.replace(
      "</head>",
      `  <meta property="og:url" content="${escAttr(canonical)}" />\n  </head>`,
    );
  }

  // Give visitors and crawlers useful links while the React bundle loads.
  const tools = ["/", "/analyze", "/buyers-order-checker", "/calculate-out-the-door-price",
    "/how-to-compare-car-deals", "/car-dealer-fees-by-state"];
  if (meta && tools.includes(normalizedPath)) {
    const links = tools.filter(path => path !== normalizedPath).map(path => {
      const label = getSeoMeta(path)?.title.split("|")[0].trim() ?? path;
      return `<li><a href="${path}">${escHtml(label)}</a></li>`;
    }).join("");
    out = out.replace('<div id="root"></div>',
      `<div id="root"><main><h1>${escHtml(meta.title.split("|")[0])}</h1><p>${escHtml(meta.description)}</p><p>Enable JavaScript to use the interactive tools.</p><ul>${links}</ul><a href="https://github.com/jclekkas/Odigos">Open source on GitHub</a></main></div>`);
  }
  return out;
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
