// Dedicated workers keep accurate timers while the page is hidden; page timers are throttled.
let timer: ReturnType<typeof setTimeout> | undefined;

self.onmessage = (event: MessageEvent<{ id: number; delay: number } | null>) => {
  clearTimeout(timer);
  if (event.data) {
    const { id, delay } = event.data;
    timer = setTimeout(() => self.postMessage(id), delay);
  }
};
