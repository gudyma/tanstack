import { createFileRoute } from "@tanstack/react-router";
import {
  subscribeToTanks,
  type BridgeEvent,
} from "@/server/mqtt-bridge.server";

const HEARTBEAT_MS = 15_000;

/**
 * Server-Sent Events stream of tank measurements relayed from MQTT.
 *   event: tanks   data: <raw MQTT JSON payload>
 *   event: status  data: {"connected": boolean}   (server ↔ broker link)
 */
export const Route = createFileRoute("/api/tanks/stream")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const encoder = new TextEncoder();
        let cleanup = () => {};

        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            const send = (chunk: string) => {
              try {
                controller.enqueue(encoder.encode(chunk));
              } catch {
                cleanup(); // stream already closed
              }
            };
            const onEvent = (event: BridgeEvent) => {
              if (event.type === "tanks") {
                const data = event.payload
                  .split(/\r?\n/)
                  .map((line) => `data: ${line}`)
                  .join("\n");
                send(`event: tanks\n${data}\n\n`);
              } else {
                send(
                  `event: status\ndata: ${JSON.stringify({ connected: event.connected })}\n\n`,
                );
              }
            };

            // Tell EventSource how long to wait before reconnecting.
            send("retry: 2000\n\n");
            const unsubscribe = subscribeToTanks(onEvent);
            const heartbeat = setInterval(() => send(": ping\n\n"), HEARTBEAT_MS);

            let closed = false;
            cleanup = () => {
              if (closed) return;
              closed = true;
              clearInterval(heartbeat);
              unsubscribe();
              try {
                controller.close();
              } catch {
                // already closed
              }
            };
            request.signal.addEventListener("abort", cleanup);
          },
          cancel() {
            cleanup();
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no", // disable nginx buffering
          },
        });
      },
    },
  },
});
