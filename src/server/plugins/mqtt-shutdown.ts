import { definePlugin } from "nitro";
import { shutdownMqttBridge } from "../mqtt-bridge.server";

export default definePlugin((app) => {
  app.hooks.hook("close", shutdownMqttBridge);
});
