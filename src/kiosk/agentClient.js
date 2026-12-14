// The browser talks only to the local kiosk agent, never to the backend's kiosk API.
const AGENT_URL = (import.meta.env.VITE_KIOSK_AGENT_URL || "http://127.0.0.1:4002").replace(/\/$/, "");

import { staffToken } from "./staffSession";

async function call(route, body, timeoutMs = 25_000) {
  const token = body && staffToken();
  const res = await fetch(`${AGENT_URL}/agent/v1/${route}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.code || "AGENT_ERROR"), { code: data.code || "AGENT_ERROR" });
  return data;
}

// true when an enrolled agent answers on this PC
export const agentPresent = () => call("status", null, 2000).then((s) => !!s.ready, () => false);
export const agentScan = (token) => call("scan", { token });
export const agentPrint = (verifyId) => call("print", { verifyId });
export const agentPrintResult = (printId, completed) => call("print/result", { printId, completed });
