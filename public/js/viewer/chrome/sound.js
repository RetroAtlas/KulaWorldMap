// The game's sounds on the page: a disc's bank fetched as a press first wants one of its sounds, a
// sample decoded as it is first played, and the panel's previews, one at a time.
import { toast } from "../ui/toast.js";
import { bufferOf, unlock, voice } from "../ui/audio.js";
import { decodeSample, parseBank } from "../adpcm.js";
import { soundTable } from "../data.js";
import { gainOf, rateOf, sampleOf } from "../sounds.js";

const PREVIEWS = "previews";
// seconds a preview fades over as the next cuts it, and a loop's one pass fades out over
const CUT = 0.03;
const LOOP_FADE = 0.1;
const UNLOADED = "The game's sounds could not be loaded; press Play sound again to try once more.";

const banks = new Map();
let pending = null;
let playing = null;
let turn = 0;

/** The bank at `path`, its bytes, its samples and the buffers decoded of them, fetched once; a
    bank that does not land, or does not read, is forgotten, so the next press fetches it again. */
function bankAt(path) {
  if (!banks.has(path)) {
    const landing = fetch(path)
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer();
      })
      .then((b) => {
        const bytes = new Uint8Array(b);
        return { bytes, samples: parseBank(bytes), buffers: new Map() };
      });
    landing.catch(() => {
      if (banks.get(path) === landing) banks.delete(path);
    });
    banks.set(path, landing);
  }
  return banks.get(path);
}

/** The buffer of a bank's sample with where its repeat lies, decoded as it is first asked for. */
function decoded(bank, sample) {
  if (!bank.buffers.has(sample)) {
    const at = bank.samples[sample];
    if (!at) throw new Error(`the bank holds no sample ${sample}`);
    const { pcm, loop } = decodeSample(bank.bytes.subarray(at.at, at.end));
    bank.buffers.set(sample, { buffer: bufferOf(pcm), loop, note: at.note });
  }
  return bank.buffers.get(sample);
}

/** Start `moment` centred on the previews' bus, cutting the preview before it; its seconds. */
function start(bank, moment, sound) {
  const sample = sampleOf(moment.number, sound);
  const { buffer, loop, note } = decoded(bank, sample);
  const rate = rateOf(note, 0, sound);
  const gain = gainOf(moment, sound);
  const first = loop ? loop.start / buffer.sampleRate : buffer.duration;
  playing?.handle.stop(CUT);
  const handle = voice(buffer, {
    bus: PREVIEWS,
    rate,
    left: gain,
    right: gain,
    length: loop ? first : undefined,
  });
  if (!handle) return null;
  const seconds = first / rate;
  if (loop) handle.stop(LOOP_FADE, handle.at + Math.max(0, seconds - LOOP_FADE));
  const now = {
    bus: PREVIEWS,
    number: moment.number,
    sample,
    loop: !!loop,
    left: gain,
    right: gain,
  };
  playing = { handle, now };
  handle.ended.then(() => {
    if (playing?.handle === handle) playing = null;
  });
  return seconds;
}

/** Play `moment` of the disc shown as the panel previews it, a loop its first pass alone; a promise
    of the seconds it plays, or of null where it plays nothing. A press of the moment on its way is
    that one, and a press of another starts that one alone. Run it within the press. */
export function preview(moment) {
  const ready = unlock();
  const sound = soundTable();
  const key = `${sound?.bank} ${moment.number} ${moment.volume}`;
  if (pending?.key === key) return pending.promise;
  if (!ready || !sound) return Promise.resolve(null);
  const mine = ++turn;
  const promise = bankAt(sound.bank)
    .then((bank) => (mine === turn ? start(bank, moment, sound) : null))
    .catch(() => {
      toast(UNLOADED);
      return null;
    })
    .finally(() => {
      if (pending?.promise === promise) pending = null;
    });
  pending = { key, promise };
  return promise;
}

/** What sounds now, each voice by its bus, the number it plays, its sample, whether that loops,
    and its left and right gains. */
export const voices = () => (playing ? [{ ...playing.now }] : []);
