import { Readable } from "node:stream";
import { expect, it, vi } from "vitest";
import { publicRequest } from "../../server/publicRequest.js";

const request = vi.hoisted(() => vi.fn());
vi.mock("node:https", () => ({ default: { request } }));

function reply(statusCode: number, headers = {}) {
  request.mockImplementationOnce((_options, respond) => ({
    on: vi.fn(),
    end: () => respond(Object.assign(Readable.from([Buffer.from("abc"), Buffer.from("def")]), {
      statusCode, headers,
    })),
  }));
}

const load = (limit = 10) => publicRequest(
  new URL("https://dealer.example/path?q=1"), "93.184.216.34", new AbortController().signal, limit,
);

it("pins the connection while verifying the original TLS and HTTP host", async () => {
  reply(200);
  expect(await (await load()).text()).toBe("abcdef");
  expect(request).toHaveBeenCalledWith(expect.objectContaining({
    hostname: "93.184.216.34", servername: "dealer.example", agent: false, port: 443,
    path: "/path?q=1", headers: expect.objectContaining({
      Host: "dealer.example", "User-Agent": expect.stringContaining("Odigos"),
    }),
  }), expect.any(Function));
});

it("limits streamed and declared sizes and returns redirects without following them", async () => {
  reply(200);
  await expect(load(5)).rejects.toThrow("too large");
  reply(200, { "content-length": "100" });
  await expect(load()).rejects.toThrow("too large");
  reply(302, { location: "/listing" });
  expect((await load()).headers.get("location")).toBe("/listing");
});
