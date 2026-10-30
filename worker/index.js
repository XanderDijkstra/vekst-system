// Cloudflare Worker for vekst-systemet.no.
// Only /api/* reaches this script (run_worker_first); everything else is a static asset from ./dist
// (prerendered dist/<route>/index.html, SPA fallback to /index.html for unknown routes).
// The two endpoints are the original Vercel-style (req, res) handlers in ../api, wrapped by a tiny adapter.
// They read process.env, which nodejs_compat fills from Worker vars/secrets.
import download from "../api/download.js";
import marketingScan from "../api/marketing-scan.js";

const ROUTES = {
  "/api/download": download,
  "/api/marketing-scan": marketingScan,
};

async function runVercelHandler(handler, request) {
  let body;
  const type = request.headers.get("content-type") || "";
  if (request.method !== "GET" && request.method !== "HEAD" && type.includes("application/json")) {
    try {
      body = await request.json();
    } catch {
      body = undefined;
    }
  }
  const req = {
    method: request.method,
    headers: Object.fromEntries(request.headers),
    body,
    url: new URL(request.url).pathname,
  };
  return new Promise((resolve, reject) => {
    const headers = new Headers();
    let status = 200;
    const res = {
      setHeader(k, v) {
        headers.set(k, v);
        return res;
      },
      status(code) {
        status = code;
        return res;
      },
      json(obj) {
        headers.set("Content-Type", "application/json; charset=utf-8");
        resolve(new Response(JSON.stringify(obj), { status, headers }));
        return res;
      },
      end(text) {
        resolve(new Response(text ?? null, { status, headers }));
        return res;
      },
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const handler = ROUTES[pathname.replace(/\/$/, "")];
    if (handler) {
      try {
        return await runVercelHandler(handler, request);
      } catch (err) {
        console.error(err);
        return Response.json({ error: "Internal error" }, { status: 500 });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
