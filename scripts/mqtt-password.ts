/**
 * Creates the key for MQTT_PASSWORD and encrypts the password with it.
 * The server decrypts MQTT_PASSWORD at runtime (src/server/mqtt-config.server.ts).
 *
 *   bun scripts/mqtt-password.ts keygen [file]
 *   bun scripts/mqtt-password.ts encrypt
 *
 * The release archive ships this tool as mqtt-password.mjs.
 * Bun loads .env from the current folder, so "encrypt" finds
 * MQTT_PASSWORD_KEY or MQTT_PASSWORD_KEY_FILE there.
 */
import { relative } from "node:path";
import { writeFileSync } from "node:fs";
import {
  encryptSecret,
  errorMessage,
  generateKey,
  loadKeyFromEnv,
} from "../src/server/secrets.server";

const self = `bun ${relative(process.cwd(), process.argv[1] ?? "mqtt-password.mjs")}`;

const usage = `Usage:
  ${self} keygen [file]
      Create a key. Prints it, or writes it to a new file.
  ${self} encrypt
      Encrypt the MQTT password with the key from MQTT_PASSWORD_KEY or
      MQTT_PASSWORD_KEY_FILE (shell or .env). Type the password (hidden)
      or pipe it on stdin.`;

function keygen(file: string | undefined) {
  const key = generateKey();
  if (!file) {
    console.log(key);
    console.error("Set it as MQTT_PASSWORD_KEY, or save it to a file named by MQTT_PASSWORD_KEY_FILE.");
    return;
  }
  try {
    // "wx": never overwrite a key that may already be in use.
    writeFileSync(file, key + "\n", { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw new Error(
        `${file} already exists. Replacing a key in use would make encrypted passwords unreadable.`,
      );
    }
    throw error;
  }
  console.error(`Key written to ${file}. Add to .env:\n  MQTT_PASSWORD_KEY_FILE=${file}`);
}

async function encrypt() {
  const key = loadKeyFromEnv(process.env, "MQTT_PASSWORD_KEY");
  if (!key) {
    throw new Error(
      `MQTT_PASSWORD_KEY or MQTT_PASSWORD_KEY_FILE is not set. Create a key with "${self} keygen".`,
    );
  }

  let password: string;
  if (process.stdin.isTTY) {
    password = await readHidden("MQTT password: ");
    if ((await readHidden("Repeat password: ")) !== password) {
      throw new Error("the passwords do not match");
    }
  } else {
    password = (await readStdin()).replace(/\r?\n$/, "");
  }
  if (!password) throw new Error("the password is empty");

  console.log(`MQTT_PASSWORD=${encryptSecret(password, key)}`);
  console.error("Put this line in .env (the server accepts only an encrypted MQTT_PASSWORD).");
}

async function readStdin(): Promise<string> {
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  return text;
}

/** Reads a line from the terminal without echoing it. */
function readHidden(question: string): Promise<string> {
  const stdin = process.stdin;
  process.stderr.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = "";
    const finish = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stderr.write("\n");
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          finish();
          resolve(value);
          return;
        }
        if (char === "\u0003") {
          // Ctrl+C
          finish();
          reject(new Error("cancelled"));
          return;
        }
        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
        } else {
          value += char;
        }
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const [command, arg] = process.argv.slice(2);
  switch (command) {
    case "keygen":
      return keygen(arg);
    case "encrypt":
      return encrypt();
    default:
      console.error(usage);
      process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`Error: ${errorMessage(error)}`);
  process.exitCode = 1;
});
