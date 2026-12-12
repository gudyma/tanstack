import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  describeEnv,
  MQTT_ENV_VARS,
  readMqttConfig,
  redactUrl,
} from "../src/server/mqtt-config.server";
import {
  decryptSecret,
  encryptSecret,
  generateKey,
  loadKeyFromEnv,
  parseKey,
} from "../src/server/secrets.server";

const keyHex = generateKey();
const key = parseKey(keyHex);

test("secrets: round trip, fresh IV, wrong key and tampering are rejected", () => {
  const a = encryptSecret("pässwörd 🔑", key);
  const b = encryptSecret("pässwörd 🔑", key);
  expect(a).toStartWith("enc:v1:");
  expect(a).not.toBe(b);
  expect(decryptSecret(a, key)).toBe("pässwörd 🔑");
  expect(() => decryptSecret(a, parseKey(generateKey()))).toThrow("wrong key");
  const packed = Buffer.from(a.slice("enc:v1:".length), "base64url");
  packed[packed.length - 1] ^= 1;
  expect(() => decryptSecret("enc:v1:" + packed.toString("base64url"), key)).toThrow("wrong key");
  expect(() => decryptSecret("enc:v1:abc", key)).toThrow("too short");
});

test("secrets: key formats and key file", () => {
  expect(parseKey(key.toString("base64"))).toEqual(key);
  expect(parseKey(`﻿${keyHex}\r\n`)).toEqual(key);
  expect(() => parseKey("short")).toThrow("32 bytes");

  const dir = mkdtempSync(join(tmpdir(), "mqtt-key-"));
  const utf16 = join(dir, "utf16.key");
  writeFileSync(utf16, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(keyHex + "\r\n", "utf16le")]));
  expect(loadKeyFromEnv({ K_FILE: utf16 }, "K")).toEqual(key);
  expect(loadKeyFromEnv({}, "K")).toBeNull();
  expect(() => loadKeyFromEnv({ K: keyHex, K_FILE: utf16 }, "K")).toThrow("not both");
  expect(() => loadKeyFromEnv({ K_FILE: join(dir, "missing") }, "K")).toThrow("K_FILE");
});

test("config: decrypts MQTT_PASSWORD, rejects plain text, explains failures", () => {
  const encrypted = encryptSecret("secret", key);
  const config = readMqttConfig({ MQTT_PASSWORD: encrypted, MQTT_PASSWORD_KEY: keyHex, MQTT_USERNAME: "mira" });
  expect(config).toMatchObject({
    password: "secret",
    passwordSource: "encrypted",
    username: "mira",
    url: "ws://localhost:8080/mqtt",
    topic: "calcdata/#",
    reconnectPeriod: 1000,
    rejectUnauthorized: false,
  });
  expect(() => readMqttConfig({ MQTT_PASSWORD: "plain" })).toThrow("MQTT_PASSWORD is in plain text");
  expect(() => readMqttConfig({ MQTT_URL: "mqtt://mira:secret@broker:1883" })).toThrow(
    "MQTT_URL contains a plain-text password",
  );
  expect(readMqttConfig({ MQTT_URL: "mqtt://mira@broker:1883" }).url).toBe("mqtt://mira@broker:1883");
  expect(readMqttConfig({})).toMatchObject({ password: undefined, passwordSource: "none" });
  expect(() => readMqttConfig({ MQTT_PASSWORD: encrypted })).toThrow("neither MQTT_PASSWORD_KEY");
  expect(() => readMqttConfig({ MQTT_PASSWORD: encrypted, MQTT_PASSWORD_KEY: generateKey() })).toThrow(
    "cannot decrypt MQTT_PASSWORD: wrong key",
  );
});

test("log output never contains the password or the key", () => {
  const env = {
    MQTT_URL: "mqtt://mira:urlpass@broker:1883",
    MQTT_USERNAME: "mira",
    MQTT_PASSWORD: encryptSecret("secret", key),
    MQTT_PASSWORD_KEY: keyHex,
  };
  const text = describeEnv(["PORT", "API_URL", ...MQTT_ENV_VARS], env).join("\n");
  for (const secret of ["urlpass", "secret", keyHex, env.MQTT_PASSWORD]) {
    expect(text).not.toContain(secret);
  }
  expect(text).toContain("MQTT_URL                 = mqtt://mira:***@broker:1883");
  expect(text).toContain("MQTT_PASSWORD            = <hidden, encrypted>");
  expect(text).toContain("MQTT_PASSWORD_KEY        = <hidden>");
  expect(text).toContain("MQTT_TOPIC               = (not set, default calcdata)");
  expect(text).toContain("PORT                     = (not set)");
  expect(redactUrl("ws://localhost:8080/mqtt")).toBe("ws://localhost:8080/mqtt");
  expect(redactUrl("not a url://u:p@h")).toBe("not a url://u:p@h");
});
