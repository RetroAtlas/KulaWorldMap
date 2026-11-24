// The game's sound bank as the SPU reads it: a count, each sample's first byte and note word, and
// the samples end to end, each a run of sixteen-byte blocks of four-bit ADPCM.

const BLOCK = 16;
const PER_BLOCK = 28;
// the weights of the last sample and the one before it, by the block's filter
const FILTERS = [
  [0, 0],
  [60, 0],
  [115, -52],
  [98, -55],
  [122, -60],
];
const RANGES = 12;
const END = 1;
const REPEAT = 2;
const START = 4;
const FLAGS = END | REPEAT | START;
const NOTES = 0x8000;
const FULL = 32768;

/** Each sample of a bank's bytes as its first byte, the byte after its last and its note word,
    or an error naming the first that does not hold. */
export function parseBank(bytes) {
  if (bytes.length < 4) throw new Error(`the bank is ${bytes.length} bytes, too few for its count`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(0, true);
  const head = 4 + 8 * count;
  if (!count) throw new Error("the bank counts no samples");
  if (head > bytes.length) throw new Error(`the bank counts ${count} samples, past its end`);
  const pairs = Array.from({ length: count }, (_, i) => [
    view.getUint32(4 + 8 * i, true),
    view.getUint32(8 + 8 * i, true),
  ]);
  pairs.forEach(([at], i) => {
    if (i === 0 && at !== head) throw new Error(`sample 0 opens at ${at}, not where the pairs end`);
    if (i && at <= pairs[i - 1][0]) throw new Error(`sample ${i} opens before sample ${i - 1}`);
    if (at >= bytes.length) throw new Error(`sample ${i} opens past the bank's end`);
  });
  return pairs.map(([at, note], i) => {
    const end = i + 1 < count ? pairs[i + 1][0] : bytes.length;
    if ((end - at) % BLOCK) throw new Error(`sample ${i} is not a whole number of blocks`);
    if (note >= NOTES) throw new Error(`sample ${i}'s note word is ${note}, not under ${NOTES}`);
    return { at, end, note };
  });
}

/** The 16-bit samples of whole blocks decoded from the history given, the last sample and the
    one before it, with the history they leave. */
export function decodeBlocks(bytes, old = 0, older = 0) {
  const pcm = new Int16Array((bytes.length / BLOCK) * PER_BLOCK);
  let n = 0;
  for (let at = 0; at < bytes.length; at += BLOCK) {
    const shift = bytes[at] & 15;
    const [f0, f1] = FILTERS[bytes[at] >> 4];
    const step = (t) => {
      const s = ((((t ^ 8) - 8) << 12) >> shift) + ((old * f0) >> 6) + ((older * f1) >> 6);
      older = old;
      old = Math.max(-FULL, Math.min(FULL - 1, s));
      pcm[n++] = old;
    };
    for (let k = at + 2; k < at + BLOCK; k++) {
      step(bytes[k] & 15);
      step(bytes[k] >> 4);
    }
  }
  return { pcm, old, older };
}

/** The last block a voice plays a sample through and the block a loop goes back to, null for a
    one-shot, or an error naming the first block out of its shape. */
function shape(body) {
  const flag = (k) => body[k * BLOCK + 1];
  const last = body.length / BLOCK - 1;
  const loops = flag(last) === (END | REPEAT);
  const ends = flag(last) === FLAGS;
  for (let k = 0; k <= last; k++) {
    const header = body[k * BLOCK];
    const fault = (what) => new Error(`block ${k} ${what}`);
    if (k === 0 && body.subarray(0, BLOCK).some((b) => b)) throw fault("is not nothing");
    if (header >> 4 >= FILTERS.length) throw fault(`names filter ${header >> 4}`);
    if ((header & 15) > RANGES) throw fault(`names range ${header & 15}`);
    if (flag(k) > FLAGS) throw fault(`is flagged ${flag(k)}`);
    if (loops && k === 1) {
      if (flag(k) !== (START | REPEAT)) throw fault("does not start the loop");
    } else if (k === last) {
      if (!loops && !ends) throw fault("ends neither a one-shot nor a loop");
    } else if (loops || ends) {
      if (ends && k === last - 1) {
        if (flag(k) !== END) throw fault("is the one-shot's last heard but not flagged its end");
      } else if (flag(k) & END) throw fault("ends the sample early");
      else if (loops && flag(k) & START) throw fault("starts the loop past block 1");
    }
  }
  return loops ? { heard: last, loop: 1 } : { heard: last - 1, loop: null };
}

/** A sample's samples through its last block heard and its loop's start, read off its blocks
    undecoded. */
export function shapeOf(body) {
  if (!body.length || body.length % BLOCK) throw new Error("the sample is not whole blocks");
  const { heard, loop } = shape(body);
  return { heard: (heard + 1) * PER_BLOCK, loop: loop === null ? null : loop * PER_BLOCK };
}

/** A sample as a voice plays it, in samples of full scale: a one-shot through its last block
    heard, and a loop's first pass then one repeat decoded from the history the first leaves,
    with where the repeat begins and ends. */
export function decodeSample(body) {
  if (!body.length || body.length % BLOCK) throw new Error("the sample is not whole blocks");
  const { heard, loop } = shape(body);
  const first = decodeBlocks(body.subarray(0, (heard + 1) * BLOCK));
  const repeat =
    loop === null
      ? null
      : decodeBlocks(body.subarray(loop * BLOCK, (heard + 1) * BLOCK), first.old, first.older);
  // a repeat left on another history would make each repeat after it decode otherwise
  if (repeat && (repeat.old !== first.old || repeat.older !== first.older))
    throw new Error("its repeat leaves another history than its first pass");
  const n = first.pcm.length;
  const pcm = new Float32Array(n + (repeat?.pcm.length ?? 0));
  first.pcm.forEach((s, i) => (pcm[i] = s / FULL));
  repeat?.pcm.forEach((s, i) => (pcm[n + i] = s / FULL));
  return { pcm, loop: repeat ? { start: n, end: pcm.length } : null };
}
