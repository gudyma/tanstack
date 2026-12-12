/**
 * Server-only MQTT bridge.
 *
 * The Nitro server holds the single connection to the MQTT broker, using
 * credentials from runtime environment variables, and fans messages out to
 * browsers over Server-Sent Events (see src/routes/api/tanks/stream.ts).
 * Broker credentials therefore never reach the client bundle.
 *
 * Settings: see src/server/mqtt-config.server.ts. Connection attempts, status
 * changes and errors are written to the server log, without the password.
 */
import mqtt, { type MqttClient } from "mqtt";
import { readMqttConfig, redactUrl } from "./mqtt-config.server";
import { errorMessage } from "./secrets.server";

export type BridgeEvent =
  | { type: "tanks"; payload: string }
  | { type: "status"; connected: boolean };

type Listener = (event: BridgeEvent) => void;

interface Bridge {
  client: MqttClient | null;
  connected: boolean;
  stopping?: boolean;
  shutdownRegistered?: boolean;
  lastPayload: string | null;
  listeners: Set<Listener>;
}

// Kept on globalThis so dev-server hot reloads reuse one broker connection.
const globalKey = Symbol.for("mira-web.mqtt-bridge");
const bridge: Bridge = ((globalThis as Record<symbol, unknown>)[globalKey] ??= {
  client: null,
  connected: false,
  lastPayload: null,
  listeners: new Set<Listener>(),
}) as Bridge;

function emit(event: BridgeEvent) {
  for (const listener of bridge.listeners) {
    try {
      listener(event);
    } catch (error) {
      console.error("[mqtt-bridge] listener failed:", error);
    }
  }
}

function setConnected(connected: boolean) {
  if (bridge.connected === connected) return;
  bridge.connected = connected;
  emit({ type: "status", connected });
}

function log(message: string) {
  console.log(`[mqtt-bridge] ${message}`);
}

/** During an outage, log the first reconnect attempts and then every 60th. */
const LOG_EVERY_NTH_ATTEMPT = 60;
function isLoggedAttempt(attempt: number) {
  return attempt <= 3 || attempt % LOG_EVERY_NTH_ATTEMPT === 0;
}

const PASSWORD_STATE = {
  none: "(none)",
  plain: "<hidden, plain text>",
  encrypted: "<hidden, decrypted>",
} as const;

function stopClient(reason: string) {
  const client = bridge.client;
  bridge.client = null;
  if (client) log(`closing the broker connection (${reason})`);
  // Force-close even when the initial connection never succeeded.
  client?.end(true);
  setConnected(false);
}

export function shutdownMqttBridge() {
  bridge.stopping = true;
  stopClient("server is shutting down");
  bridge.listeners.clear();
}

function ensureConnected() {
  if (bridge.client || bridge.stopping) return;

  if (!bridge.shutdownRegistered) {
    bridge.shutdownRegistered = true;
    for (const signal of ["SIGINT", "SIGTERM"] as const) {
      process.once(signal, () => {
        shutdownMqttBridge();
        // Preserve normal signal termination when no server handler owns it.
        if (process.listenerCount(signal) === 0) process.kill(process.pid, signal);
      });
    }
  }

  let config;
  try {
    config = readMqttConfig();
  } catch (error) {
    console.error(`[mqtt-bridge] not connecting: ${errorMessage(error)}`);
    return;
  }
  const { topic } = config;
  const url = redactUrl(config.url);
  const clientId = "mira_web_server_" + Math.random().toString(16).slice(2, 10);

  log(
    `connecting to ${url} (clientId=${clientId}` +
      `, username=${config.username ?? "(none)"}` +
      `, password=${PASSWORD_STATE[config.passwordSource]}` +
      `, topic=${topic}` +
      `, reconnectPeriod=${config.reconnectPeriod} ms` +
      `, rejectUnauthorized=${config.rejectUnauthorized})`,
  );

  const client = mqtt.connect(config.url, {
    clientId,
    username: config.username,
    password: config.password,
    reconnectPeriod: config.reconnectPeriod,
    rejectUnauthorized: config.rejectUnauthorized,
  });
  bridge.client = client;

  let attempt = 0; // reconnect attempts since the last successful connection
  let lastError = "";

  client.on("connect", (connack) => {
    if (bridge.client !== client) return;
    attempt = 0;
    lastError = "";
    log(
      `connected to ${url} (clientId=${clientId}` +
        `, sessionPresent=${connack.sessionPresent}` +
        `, returnCode=${connack.reasonCode ?? connack.returnCode ?? 0})`,
    );
    setConnected(true);
    client.subscribe(topic, (error, granted) => {
      if (bridge.client !== client) return;
      if (error) {
        console.error(`[mqtt-bridge] cannot subscribe to ${topic}: ${errorMessage(error)}`);
        return;
      }
      const grants = (granted ?? []).map((grant) => `${grant.topic} (qos ${grant.qos})`);
      log(`subscribed to ${grants.join(", ") || topic}`);
    });
  });
  client.on("message", (_topic, message) => {
    if (bridge.client !== client) return;
    const payload = message.toString();
    bridge.lastPayload = payload;
    emit({ type: "tanks", payload });
  });
  client.on("close", () => {
    if (bridge.client !== client) return;
    if (bridge.connected) log(`connection to ${url} closed`);
    setConnected(false);
  });
  client.on("offline", () => {
    if (bridge.client !== client) return;
    // mqtt.js emits "offline" before our "close" handler runs.
    if (bridge.connected) log(`connection to ${url} lost`);
    setConnected(false);
    log(`offline, retrying every ${config.reconnectPeriod} ms`);
  });
  client.on("reconnect", () => {
    if (bridge.client !== client) return;
    attempt += 1;
    if (!isLoggedAttempt(attempt)) return;
    const note =
      attempt === 3 ? `; from now on every ${LOG_EVERY_NTH_ATTEMPT}th attempt is logged` : "";
    log(`reconnecting to ${url} (attempt ${attempt}${note})`);
  });
  client.on("disconnect", (packet) => {
    if (bridge.client !== client) return;
    log(`broker sent DISCONNECT (reasonCode=${packet.reasonCode ?? 0})`);
  });
  client.on("error", (error) => {
    if (bridge.client !== client) return;
    const text = errorMessage(error);
    // The same error repeating during an outage is logged like the attempts.
    if (text === lastError && !isLoggedAttempt(attempt)) return;
    lastError = text;
    const during = attempt ? ` (attempt ${attempt})` : "";
    console.error(`[mqtt-bridge] MQTT error${during}: ${text}`);
  });
}

/**
 * Subscribes to broker events. The listener immediately receives the current
 * connection status and, if available, the latest payload.
 * Returns an unsubscribe function.
 */
export function subscribeToTanks(listener: Listener): () => void {
  if (bridge.stopping) {
    listener({ type: "status", connected: false });
    return () => {};
  }
  ensureConnected();
  bridge.listeners.add(listener);
  listener({ type: "status", connected: bridge.connected });
  if (bridge.lastPayload !== null) {
    listener({ type: "tanks", payload: bridge.lastPayload });
  }
  return () => {
    bridge.listeners.delete(listener);
    if (bridge.listeners.size === 0) stopClient("no open streams");
  };
}
