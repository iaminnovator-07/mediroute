import server from "../src/server";
import type { IncomingMessage, ServerResponse } from "http";

function nodeRequestToWebRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      value.forEach((v) => headers.append(name, v));
    } else if (value !== undefined && value !== null) {
      headers.set(name, String(value));
    }
  }

  const protocol = req.headers["x-forwarded-proto"] ?? "https";
  const host = req.headers.host ?? "localhost";
  const url = `${protocol}://${host}${req.url ?? "/"}`;

  const body = req.method === "GET" || req.method === "HEAD" ? undefined : (req as unknown as BodyInit);
  return new Request(url, {
    method: req.method,
    headers,
    body,
  });
}

async function sendWebResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });

  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const request = nodeRequestToWebRequest(req);
  const response = await server.fetch(request, {}, undefined);
  await sendWebResponse(res, response);
}
