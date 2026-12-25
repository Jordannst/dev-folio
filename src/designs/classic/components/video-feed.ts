// Project videos stream through Media Source in bounded Range requests, at most two chunks in flight.
// A plain <video src> sends one open-ended request, and the server keeps pushing that file onto the
// page's shared HTTP/2 connection after the pointer leaves; aborting cannot recall those bytes
// (dad61c4), so the next preview queued behind ~1 MB on Slow 4G. It also reads these fragmented files to
// the end before the first frame, which held the case study video back for seconds. Media Source only
// takes fragmented MP4: remux new files with `ffmpeg -i in.mp4 -c copy -movflags
// +frag_keyframe+empty_moov+default_base_moof -frag_duration 500000`, so the first 128 KB chunk already
// holds playable frames. Do not add an index (global_sidx) for <video src> instead: these fragments do
// not all start on a keyframe, and a seek through that index is a decode error in Chrome.
// Fetching also waits while AHEAD seconds sit buffered past the playhead and resumes on timeupdate, so a
// short hover over a full-length showcase costs about what a 10 s loop clip did instead of the whole file.
const CHUNK = 128 * 1024;
const AHEAD = 8;
const TYPE = 'video/mp4; codecs="avc1.640032"';
export type Feed = { next: number; size: number; active: boolean; running: boolean; closed: boolean; hold: number; held: Uint8Array<ArrayBuffer>[]; source?: MediaSource; buffer?: SourceBuffer };

// hold: bytes to gather before the first append. Media Source calls a few frames playable, so a video
// that starts by itself would crawl frame by frame while a slow first chunk trickles in.
export const createFeed = (hold = 0): Feed => ({ next: 0, size: Infinity, active: false, running: false, closed: false, hold, held: [] });

const request = (src: string, feed: Feed) => {
  const start = feed.next;
  feed.next += CHUNK;
  // One URL per chunk: Chrome refuses two overlapping requests on the same cached file
  // (ERR_CACHE_OPERATION_NOT_SUPPORTED), which hit about half of all repeat visits.
  const response = fetch(`${src}${src.includes("?") ? "&" : "?"}${start}`, { headers: { Range: `bytes=${start}-${feed.next - 1}` } });
  // pump() handles a failure once it awaits this chunk; until then it must not count as unhandled.
  response.catch(() => {});
  return response;
};

const ahead = ({ buffered, currentTime }: HTMLVideoElement) => buffered.length ? buffered.end(buffered.length - 1) - currentTime : 0;

const append = (buffer: SourceBuffer, data: BufferSource) => new Promise((resolve, reject) => {
  buffer.addEventListener("updateend", resolve, { once: true });
  buffer.addEventListener("error", reject, { once: true });
  buffer.appendBuffer(data);
});

const release = async (buffer: SourceBuffer, feed: Feed) => {
  if (feed.held.length) await append(buffer, await new Blob(feed.held.splice(0)).arrayBuffer());
};

export async function pump(element: HTMLVideoElement, src: string, feed: Feed) {
  const buffer = feed.buffer;
  if (feed.running || !buffer) return;
  feed.running = true;
  const wanted = () => feed.active && feed.next < feed.size && ahead(element) < AHEAD;
  try {
    let pending = wanted() ? request(src, feed) : null;
    while (pending) {
      const response = await pending;
      const size = Number(response.headers.get("content-range")?.split("/")[1]);
      if (response.status !== 206 || !size) throw new Error(`Unexpected ${response.status} for ${src}`);
      feed.size = size;
      // Ask for the next chunk while this one streams, so the link stays busy during playback.
      pending = wanted() ? request(src, feed) : null;
      const reader = response.body!.getReader();
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        if (feed.hold > 0) {
          feed.held.push(part.value);
          if ((feed.hold -= part.value.length) <= 0) await release(buffer, feed);
        } else await append(buffer, part.value);
      }
      pending ??= wanted() ? request(src, feed) : null;
    }
    if (feed.next < feed.size) return;
    // A file smaller than the hold still has to play. A pause keeps the hold, so the reserve is whole on resume.
    await release(buffer, feed);
    if (feed.source!.readyState === "open") feed.source!.endOfStream();
  } catch {
    if (feed.closed) return;
    // Fall back to the browser's own loader rather than leave the preview stuck.
    feed.buffer = undefined;
    element.src = src;
    if (feed.active) element.play().catch(() => {});
  } finally { feed.running = false; }
}

export function attach(element: HTMLVideoElement, src: string, feed: Feed) {
  if (!window.MediaSource?.isTypeSupported(TYPE)) { element.src = src; return; }
  const source = feed.source = new MediaSource();
  element.src = URL.createObjectURL(source);
  source.addEventListener("sourceopen", () => {
    URL.revokeObjectURL(element.src);
    feed.buffer = source.addSourceBuffer(TYPE);
    void pump(element, src, feed);
  }, { once: true });
}
