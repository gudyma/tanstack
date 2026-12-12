import { definePlugin } from "nitro";
import { shutdownMqttBridge } from "../mqtt-bridge.server";
import { logRuntimeEnv } from "../mqtt-config.server";

export default definePlugin((app) => {
  // Print the settings at server start, but not while pages are prerendered
  // during the build. Nitro replaces import.meta.prerender at build time.
  if (!(import.meta as { prerender?: boolean }).prerender) logRuntimeEnv();
  app.hooks.hook("close", shutdownMqttBridge);
});
