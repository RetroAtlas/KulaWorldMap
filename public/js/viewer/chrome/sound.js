// The game's sounds on the page: a disc's bank fetched as first wanted, a sample decoded as first
// played, and the previews of the panel, a pick and a press, one at a time.
import { on } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import { bufferOf, unlock, voice, wantSound } from "../ui/audio.js";
import { state } from "../state.js";
import { decodeSample, parseBank } from "../adpcm.js";
import { soundTable } from "../data.js";
import { gainOf, pickedMoment, rateOf, sampleOf } from "../sounds.js";

const PREVIEWS = "previews";
// seconds a preview fades over as the next cuts it, and a loop's one pass fades out over
const CUT = 0.03;
const LOOP_FADE = 0.1;
// milliseconds a pick's or a press's sound may wait on its bank before it is dropped
const LATE = 500;
const UNLOADED = "The game's sounds could not be loaded; press Play sound again to try once more.";

const banks = new Map();
let pending = null;
let playing = null;
let turn = 0;
let editing = false;

/** The bank at `path`, its bytes, samples and decoded buffers, fetched once at the priority given
    and forgotten where it does not land or read, so the next sound wanted fetches it again. */
function bankAt(path, priority = "auto") {
  if (!banks.has(path)) {
    const landing = fetch(path, { priority })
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

/** Fetch the bank of the disc shown, at the priority given, saying nothing where it fails. */
function fetchBank(priority) {
  const sound = soundTable();
  if (sound) bankAt(sound.bank, priority).catch(() => {});
}

/** The landing of the shown disc's bank, read with its samples laid out, or null before it is asked
    for. */
export const landing = () => banks.get(soundTable()?.bank) ?? null;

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

/** Play `moment` of the disc shown centred, a loop its first pass alone, dropped where its bank
    keeps it waiting past `within` milliseconds; a promise of its seconds, or of null where it plays
    nothing, the same promise for the moment pressed again on its way. Run it within the press. */
export function preview(moment, within = Infinity) {
  const ready = unlock();
  const sound = soundTable();
  const key = `${sound?.bank} ${moment.number} ${moment.volume}`;
  if (pending?.key === key) return pending.promise;
  if (!ready || !sound) return Promise.resolve(null);
  const mine = ++turn;
  const by = performance.now() + within;
  const promise = bankAt(sound.bank)
    .then((bank) => (mine === turn && performance.now() <= by ? start(bank, moment, sound) : null))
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

/** Play `moment` as a pick or a press sounds it while Sound effects is on, and nothing while it is
    off. Run it within the press. */
export function aloud(moment) {
  if (state.show.sound && moment) preview(moment, LATE);
}

/** Cut what the previews' bus plays, and drop a preview on its way. */
function hush() {
  turn++;
  pending = null;
  playing?.handle.stop(CUT);
  playing = null;
}

/** What sounds now, each voice by its bus, the number it plays, its sample, whether that loops,
    and its left and right gains. */
export const voices = () => (playing ? [{ ...playing.now }] : []);

export function wireSound() {
  on("show-changed", (key) => {
    if (key !== "sound") return;
    wantSound(state.show.sound);
    if (!state.show.sound) return hush();
    unlock();
    fetchBank();
  });
  on("editing-changed", (now) => (editing = now));
  on("picked", (c) => {
    if (!editing) aloud(pickedMoment(c));
  });
  on("release-changed", () => {
    if (state.show.sound) fetchBank();
  });
  if (!state.show.sound) return;
  wantSound(true);
  // a switch kept on fetches its bank behind what the page asks for itself, once the map has drawn
  if (navigator.connection?.saveData) return;
  const idle = globalThis.requestIdleCallback ?? ((fn) => setTimeout(fn, 2000));
  let started = false;
  on("atlas-loaded", (world) => {
    if (started || world !== state.lvl?.theme) return;
    started = true;
    idle(() => state.show.sound && fetchBank("low"));
  });
}
