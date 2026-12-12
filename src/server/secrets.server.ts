/**
 * Encryption for secrets kept in environment variables (MQTT_PASSWORD).
 *
 * An encrypted value looks like "enc:v1:<base64url>" and holds the output of
 * AES-256-GCM: 12-byte IV | 16-byte authentication tag | ciphertext.
 * The 256-bit key is stored apart from the value, either inline in
 * <NAME> or in a file named by <NAME>_FILE (e.g. MQTT_PASSWORD_KEY and
 * MQTT_PASSWORD_KEY_FILE). Use scripts/mqtt-password.ts to create a key and
 * to encrypt a password.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

export const ENCRYPTED_PREFIX = "enc:v1:";

const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

type Env = Record<string, string | undefined>;

export function isEncrypted(value: string | undefined): boolean {
  return Boolean(value?.startsWith(ENCRYPTED_PREFIX));
}

/** A new random key as 64 hex characters. */
export function generateKey(): string {
  return randomBytes(KEY_BYTES).toString("hex");
}

/** Parses a key written as 64 hex characters or as base64 / base64url. */
export function parseKey(text: string): Buffer {
  const trimmed = text.replace(/^﻿/, "").trim();
  const key = /^[0-9a-f]{64}$/i.test(trimmed)
    ? Buffer.from(trimmed, "hex")
    : Buffer.from(trimmed, "base64");
  if (key.length !== KEY_BYTES) {
    throw new Error(
      `the key must be ${KEY_BYTES} bytes, written as 64 hex characters or as base64`,
    );
  }
  return key;
}

/**
 * Reads a key file. Accepts UTF-8 and UTF-16 LE, which Windows PowerShell 5
 * writes for "> file" redirection.
 */
export function readKeyFile(path: string): Buffer {
  const bytes = readFileSync(path);
  const text =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? bytes.toString("utf16le")
      : bytes.toString("utf8");
  return parseKey(text);
}

/**
 * Loads the key from <name> (the key itself) or <name>_FILE (path to a file
 * holding it). Returns null when neither is set.
 */
export function loadKeyFromEnv(env: Env, name: string): Buffer | null {
  const inline = env[name];
  const file = env[`${name}_FILE`];
  if (inline && file) {
    throw new Error(`set either ${name} or ${name}_FILE, not both`);
  }
  try {
    if (inline) return parseKey(inline);
    if (file) return readKeyFile(file);
  } catch (error) {
    const source = inline ? name : `${name}_FILE (${file})`;
    throw new Error(`${source}: ${errorMessage(error)}`);
  }
  return null;
}

export function encryptSecret(plaintext: string, key: Buffer): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const packed = Buffer.concat([iv, cipher.getAuthTag(), data]);
  return ENCRYPTED_PREFIX + packed.toString("base64url");
}

export function decryptSecret(value: string, key: Buffer): string {
  if (!isEncrypted(value)) {
    throw new Error(`the value does not start with "${ENCRYPTED_PREFIX}"`);
  }
  const packed = Buffer.from(value.slice(ENCRYPTED_PREFIX.length).trim(), "base64url");
  if (packed.length < IV_BYTES + TAG_BYTES) {
    throw new Error("the encrypted value is too short");
  }
  const decipher = createDecipheriv(ALGORITHM, key, packed.subarray(0, IV_BYTES));
  decipher.setAuthTag(packed.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  try {
    const data = packed.subarray(IV_BYTES + TAG_BYTES);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("wrong key, or the encrypted value was changed");
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
