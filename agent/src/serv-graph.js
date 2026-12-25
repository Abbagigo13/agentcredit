// Turns the normal SERV request into a SERV Graph request.
export function graphFetch(graphId, baseFetch = globalThis.fetch) {
  if (!/^gr_[A-Za-z0-9]+$/.test(graphId)) {
    throw new Error("SERV_GRAPH_ID must look like gr_...");
  }

  return async (url, init) => {
    const original = JSON.parse(init.body);
    const user = original.messages.find((message) => message.role === "user").content;
    const input = user.slice(user.indexOf("\n") + 1); // the JSON after the first line

    return baseFetch(url, {
      ...init,
      body: JSON.stringify({ model: graphId, messages: [{ role: "system", content: input }] }),
    });
  };
}