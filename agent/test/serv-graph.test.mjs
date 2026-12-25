import { test } from "node:test";
import assert from "node:assert/strict";
import { graphFetch } from "../src/serv-graph.js";

test("sends the graph id and input as a system message", async () => {
  let sent;
  const send = graphFetch("gr_abc123", async (url, init) => {
    sent = JSON.parse(init.body);
  });

  await send("https://example.test", {
    body: JSON.stringify({
      model: "x",
      messages: [{ role: "user", content: 'Header line.\n{"trustScore":82}' }],
    }),
  });

  assert.equal(sent.model, "gr_abc123");
  assert.deepEqual(sent.messages, [{ role: "system", content: '{"trustScore":82}' }]);
});

test("rejects a malformed graph id", () => {
  assert.throws(() => graphFetch("not-a-graph"));
});