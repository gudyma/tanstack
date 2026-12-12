/**
 * Runtime settings of the MQTT bridge, read from environment variables, and
 * their description for the server log. Secrets are never printed: the
 * password and its key show as <hidden>, and a password inside MQTT_URL as ***.
 *
 * Environment (read at runtime, not at build time):
 *   MQTT_URL                  broker URL, e.g. mqtt://broker:1883 or ws://broker:8080/mqtt
 *                             (default ws://localhost:8080/mqtt)
 *   MQTT_USERNAME             broker user (optional)
 *   MQTT_PASSWORD             broker password (optional). Must be encrypted ("enc:v1:...",
 *                             see scripts/mqtt-password.ts): with a plain-text password,
 *                             or a password inside MQTT_URL, the bridge does not connect
 *   MQTT_PASSWORD_KEY         key that decrypts MQTT_PASSWORD (64 hex characters), or
 *   MQTT_PASSWORD_KEY_FILE    path to a file holding that key
 *   MQTT_TOPIC                topic prefix, subscribed as "<topic>/#" (default calcdata)
 *   MQTT_RECONNECT_PERIOD     ms between reconnect attempts (default 1000)
 *   MQTT_REJECT_UNAUTHORIZED  "true" to verify the broker's TLS certificate (default false)
 */
import {
  decryptSecret,
  errorMessage,
  isEncrypted,
  loadKeyFromEnv,
} from "./secrets.server";

type Env = Record<string, string | undefined>;

export const MQTT_ENV_VARS = [
  "MQTT_URL",
  "MQTT_TOPIC",
  "MQTT_USERNAME",
  "MQTT_PASSWORD",
  "MQTT_PASSWORD_KEY",
  "MQTT_PASSWORD_KEY_FILE",
  "MQTT_RECONNECT_PERIOD",
  "MQTT_REJECT_UNAUTHORIZED",
] as const;

/** Values used when a variable is not set. */
const DEFAULTS: Record<string, string> = {
  API_URL: "http://localhost:5000",
  MQTT_URL: "ws://localhost:8080/mqtt",
  MQTT_TOPIC: "calcdata",
  MQTT_RECONNECT_PERIOD: "1000",
  MQTT_REJECT_UNAUTHORIZED: "false",
};

export interface MqttConfig {
  url: string;
  /** Subscription filter: "<MQTT_TOPIC>/#". */
  topic: string;
  username?: string;
  password?: string;
  /** Whether MQTT_PASSWORD was set (it is always encrypted when set). */
  passwordSource: "none" | "encrypted";
  reconnectPeriod: number;
  rejectUnauthorized: boolean;
}

/**
 * Reads the MQTT settings and decrypts MQTT_PASSWORD.
 * Throws when a password is given in plain text (in MQTT_PASSWORD or inside
 * MQTT_URL) or when the encrypted password cannot be decrypted.
 */
export function readMqttConfig(env: Env = process.env): MqttConfig {
  const url = env.MQTT_URL || DEFAULTS.MQTT_URL;
  if (redactUrl(url) !== url) {
    throw new Error(
      "MQTT_URL contains a plain-text password; remove it and set MQTT_PASSWORD, encrypted, instead",
    );
  }

  const rawPassword = env.MQTT_PASSWORD || "";
  let password: string | undefined;
  let passwordSource: MqttConfig["passwordSource"] = "none";

  if (rawPassword && !isEncrypted(rawPassword)) {
    throw new Error(
      'MQTT_PASSWORD is in plain text; only an encrypted password ("enc:v1:...") is accepted. ' +
        "Encrypt it with the mqtt-password tool (see .env.example)",
    );
  }
  if (rawPassword) {
    let key: Buffer | null;
    try {
      key = loadKeyFromEnv(env, "MQTT_PASSWORD_KEY");
    } catch (error) {
      throw new Error(`cannot load the key for MQTT_PASSWORD: ${errorMessage(error)}`);
    }
    if (!key) {
      throw new Error(
        "MQTT_PASSWORD is encrypted, but neither MQTT_PASSWORD_KEY nor MQTT_PASSWORD_KEY_FILE is set",
      );
    }
    try {
      password = decryptSecret(rawPassword, key);
    } catch (error) {
      throw new Error(`cannot decrypt MQTT_PASSWORD: ${errorMessage(error)}`);
    }
    passwordSource = "encrypted";
  }

  return {
    url,
    topic: (env.MQTT_TOPIC || DEFAULTS.MQTT_TOPIC) + "/#",
    username: env.MQTT_USERNAME || undefined,
    password,
    passwordSource,
    reconnectPeriod: Number(env.MQTT_RECONNECT_PERIOD) || 1000,
    rejectUnauthorized: env.MQTT_REJECT_UNAUTHORIZED === "true",
  };
}

/** Replaces a password embedded in a URL ("mqtt://user:pass@host") with ***. */
export function redactUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (!parsed.password) return url;
    parsed.password = "***";
    return parsed.toString();
  } catch {
    return url.replace(/^([a-z][a-z0-9+.-]*:\/\/[^:@/]*):[^@/]*@/i, "$1:***@");
  }
}

/** One "NAME=value" line per variable, with secrets hidden. */
export function describeEnv(names: readonly string[], env: Env = process.env): string[] {
  const width = Math.max(...names.map((name) => name.length));
  return names.map((name) => `${name.padEnd(width)} = ${describeValue(name, env[name])}`);
}

function describeValue(name: string, value: string | undefined): string {
  if (!value) {
    const fallback = DEFAULTS[name];
    return fallback ? `(not set, default ${fallback})` : "(not set)";
  }
  switch (name) {
    case "MQTT_PASSWORD":
      return isEncrypted(value) ? "<hidden, encrypted>" : "<hidden, NOT encrypted>";
    case "MQTT_PASSWORD_KEY":
      return "<hidden>";
    case "MQTT_URL":
      return redactUrl(value);
    default:
      return value;
  }
}

/**
 * Logs the runtime environment the server uses (secrets hidden) and checks
 * the MQTT settings, so a plain-text password or a bad key shows up at startup.
 */
export function logRuntimeEnv(env: Env = process.env) {
  const lines = describeEnv(["PORT", "API_URL", ...MQTT_ENV_VARS], env);
  console.log(
    "[config] runtime environment (secrets hidden):\n" +
      lines.map((line) => "  " + line).join("\n"),
  );
  try {
    const config = readMqttConfig(env);
    if (config.passwordSource === "encrypted") {
      console.log("[config] MQTT_PASSWORD decrypted successfully");
    }
  } catch (error) {
    console.error(`[config] ${errorMessage(error)}; the MQTT bridge will not connect`);
  }
}
