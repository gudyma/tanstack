/**
 * Server-only MQTT bridge.
 *
 * The Nitro server holds the single connection to the MQTT broker, using
 * credentials from runtime environment variables, and fans messages out to
 * browsers over Server-Sent Events (see src/routes/api/tanks/stream.ts).
 * Broker credentials therefore never reach the client bundle.
 *
 * Environment (read at runtime, not at build time):
 *   MQTT_URL                  broker URL, e.g. mqtt://broker:1883 or ws://broker:8080/mqtt
 *                             (default ws://localhost:8080/mqtt)
 *   MQTT_USERNAME             broker user (optional)
 *   MQTT_PASSWORD             broker password (optional)
 *   MQTT_TOPIC                topic prefix, subscribed as "<topic>/#" (default calcdata)
 *   MQTT_RECONNECT_PERIOD     ms between reconnect attempts (default 1000)
 *   MQTT_REJECT_UNAUTHORIZED  "true" to verify the broker's TLS certificate (default false)
 */
import mqtt, { type MqttClient } from "mqtt";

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

function stopClient() {
  const client = bridge.client;
  bridge.client = null;
  // Force-close even when the initial connection never succeeded.
  client?.end(true);
  setConnected(false);
}

export function shutdownMqttBridge() {
  bridge.stopping = true;
  stopClient();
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

  const env = process.env;
  const url = env.MQTT_URL || "ws://localhost:8080/mqtt";
  const topic = (env.MQTT_TOPIC || "calcdata") + "/#";

  const client = mqtt.connect(url, {
    clientId: "mira_web_server_" + Math.random().toString(16).slice(2, 10),
    username: env.MQTT_USERNAME || undefined,
    password: env.MQTT_PASSWORD || undefined,
    reconnectPeriod: Number(env.MQTT_RECONNECT_PERIOD) || 1000,
    rejectUnauthorized: env.MQTT_REJECT_UNAUTHORIZED === "true",
  });
  bridge.client = client;

  client.on("connect", () => {
    if (bridge.client !== client) return;
    setConnected(true);
    client.subscribe(topic, (error) => {
      if (error) console.error("[mqtt-bridge] subscription error:", error);
    });
  });
  client.on("message", (_topic, message) => {
    if (bridge.client !== client) return;
    const payload = message.toString();
    bridge.lastPayload = payload;
    emit({ type: "tanks", payload });
  });
  const disconnected = () => {
    if (bridge.client === client) setConnected(false);
  };
  client.on("close", disconnected);
  client.on("offline", disconnected);
  client.on("error", (error) => {
    if (bridge.client === client) {
      console.error("[mqtt-bridge] MQTT error:", error);
    }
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
    if (bridge.listeners.size === 0) stopClient();
  };
}
