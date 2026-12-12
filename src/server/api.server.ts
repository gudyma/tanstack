import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { decryptSecret, isEncrypted, loadKeyFromEnv } from "./secrets.server";

export function readApiConfig(env: Record<string, string | undefined> = process.env) {
  const url = new URL(env.API_URL || "http://localhost:5000");
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("Set API_URL to an HTTP(S) base URL without credentials, query or fragment");
  }
  const baseUrl = url.href.replace(/\/$/, "");
  const { API_USERNAME: username, API_PASSWORD: encrypted } = env;
  if (!username && !encrypted) return { baseUrl };
  if (!username || username.includes(":") || !encrypted || !isEncrypted(encrypted)) {
    throw new Error("Basic auth requires API_USERNAME (without a colon) and an encrypted API_PASSWORD");
  }
  const key = loadKeyFromEnv(env, "API_PASSWORD_KEY");
  if (!key) throw new Error("Set API_PASSWORD_KEY or API_PASSWORD_KEY_FILE");
  const password = decryptSecret(encrypted, key);
  const authorization = "Basic " + Buffer.from(`${username}:${password}`, "utf8").toString("base64");
  return { baseUrl, authorization };
}

let config: ReturnType<typeof readApiConfig>;

export function fetchApi(path: string, method = "GET", params?: Record<string, string>) {
  config ??= readApiConfig();
  const url = new URL(config.baseUrl + path);
  if (params) url.search = new URLSearchParams(params).toString();
  setResponseHeader("Cache-Control", "no-store");
  return fetch(url, {
    method,
    signal: getRequest().signal,
    redirect: "error",
    cache: "no-store",
    headers: config.authorization ? { Authorization: config.authorization } : {},
  });
}

export async function readApiJson(path: string, params?: Record<string, string>) {
  const response = await fetchApi(path, "GET", params);
  if (!response.ok) throw new Error(`MIRA.PollMQTT ${path} returned HTTP ${response.status}`);
  return response.json();
}
