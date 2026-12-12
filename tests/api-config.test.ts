import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readApiConfig } from "../src/server/api.server";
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

  const dir = mkdtempSync(join(tmpdir(), "api-key-"));
  const utf16 = join(dir, "utf16.key");
  writeFileSync(utf16, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(keyHex + "\r\n", "utf16le")]));
  expect(loadKeyFromEnv({ K_FILE: utf16 }, "K")).toEqual(key);
  expect(loadKeyFromEnv({}, "K")).toBeNull();
  expect(() => loadKeyFromEnv({ K: keyHex, K_FILE: utf16 }, "K")).toThrow("not both");
  expect(() => loadKeyFromEnv({ K_FILE: join(dir, "missing") }, "K")).toThrow("K_FILE");
});

test("REST configuration supports anonymous access or a username and encrypted password", () => {
  const env = {
    API_USERNAME: "operator",
    API_PASSWORD: encryptSecret("päss:word", key),
    API_PASSWORD_KEY: keyHex,
  };
  expect(readApiConfig({}).authorization).toBeUndefined();
  expect(readApiConfig(env).authorization).toBe("Basic " + Buffer.from("operator:päss:word").toString("base64"));
  expect(() => readApiConfig({ ...env, API_PASSWORD: "plain" })).toThrow("encrypted");
  expect(() => readApiConfig({ ...env, API_USERNAME: "" })).toThrow("API_USERNAME");
  expect(() => readApiConfig({ ...env, API_PASSWORD_KEY: undefined })).toThrow("API_PASSWORD_KEY");
  expect(() => readApiConfig({ API_URL: "https://user:plain@example.com" })).toThrow("without credentials");
});
