import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";

// Connect to the checked IP directly. Keep the original virtual host for HTTP
// routing and certificate verification. Never reuse sockets across checks.
export function publicRequest(target: URL, address: string, signal: AbortSignal, limit: number) {
  const secure = target.protocol === "https:";
  const transport = secure ? https : http;
  const name = target.hostname.replace(/^\[|\]$/g, "");
  return new Promise<Response>((resolve, reject) => {
    const req = transport.request({
      hostname: address,
      port: secure ? 443 : 80,
      servername: isIP(name) ? "" : name,
      path: target.pathname + target.search,
      headers: {
        Host: target.host,
        "User-Agent": "Mozilla/5.0 (compatible; Odigos/1.0; +https://odigosauto.com)",
        Accept: "text/html,application/xhtml+xml,*/*",
      },
      agent: false,
      signal,
    }, async (res) => {
      try {
        const status = res.statusCode ?? 502;
        if (status >= 300) {
          res.destroy();
          resolve(new Response(null, { status, headers: { location: res.headers.location ?? "" } }));
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        if (Number(res.headers["content-length"]) > limit) {
          res.destroy();
          throw new Error("Page content is too large to process");
        }
        for await (const chunk of res) {
          size += chunk.length;
          if (size > limit) throw new Error("Page content is too large to process");
          chunks.push(chunk);
        }
        resolve(new Response(Buffer.concat(chunks)));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
    req.end();
  });
}
