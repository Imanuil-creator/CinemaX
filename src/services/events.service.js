const subscribers = new Map();

export function subscribeToScreening(screeningId, response) {
  response.status(200);
  response.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  response.flushHeaders();
  response.write(`event: connected\ndata: ${JSON.stringify({ screeningId })}\n\n`);

  if (!subscribers.has(screeningId)) subscribers.set(screeningId, new Set());
  const group = subscribers.get(screeningId);
  group.add(response);
  const heartbeat = setInterval(() => {
    try { response.write(': keep-alive\n\n'); }
    catch { remove(); }
  }, 25_000);

  function remove() {
    clearInterval(heartbeat);
    group.delete(response);
    if (!group.size) subscribers.delete(screeningId);
  }
  response.once('close', remove);
}

export function publishScreeningAvailability(screeningId) {
  const id = Number(screeningId);
  const group = subscribers.get(id);
  if (!group) return;
  const message = `event: seats-updated\ndata: ${JSON.stringify({ screeningId: id })}\n\n`;
  for (const response of group) {
    try { response.write(message); }
    catch { group.delete(response); }
  }
  if (!group.size) subscribers.delete(id);
}
