// The game's sounds on the page: a disc's bank fetched as first wanted, a sample decoded as first
// played, the previews of the panel, a pick and a press, one at a time, and a game's voices.
import { $, on } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import {
  bufferOf,
  canSound,
  hushSends,
  laySend,
  running,
  unlock,
  voice,
  wakeOver,
  waking,
  wantSound,
} from "../ui/audio.js";
import { state } from "../state.js";
import { decodeSample } from "../adpcm.js";
import { soundTable } from "../data.js";
import {
  LATE,
  bankOf,
  deadlineOf,
  gainOf,
  graceOf,
  inTime,
  pickedMoment,
  rateOf,
  ringsHall,
  sampleOf,
  stopOf,
  voiced,
} from "../sounds.js";
import { depthOf, responseAt, responseOf } from "../reverb.js";
import { landed as textured } from "../draw/atlas.js";

const PREVIEWS = "previews";
// seconds a preview fades over as the next cuts it, and a loop's one pass fades out over
const CUT = 0.03;
const LOOP_FADE = 0.1;
// seconds a game's voice ramps down over as it stops, against the click of a step to nothing, and
// a held loop fades over
const KEY_OFF = 0.005;
const HELD = 0.03;
// milliseconds the page is given to idle before the hall is laid whether it has or not
const HALL_BY = 50;
const UNLOADED = "The game's sounds could not be loaded.";
const SILENT = "This browser cannot play the game's sounds.";

const banks = new Map();
const landed = new Map();
// the paths of the banks lost, asked for again only by Play sound or the switch turned on
const failed = new Set();
let pending = null;
let playing = null;
let turn = 0;
let editing = false;
// each voice of a game's table a draw has seen, by the gains it sounds at, null where it is silent
const seen = new Map();
// each voice of a game's table that sounds, by its handle and what voices says of it
const games = new Map();
const sounding = new Set();
// each voice left to end by its source's own clock, as `games` keeps one
const ringing = new Set();
// the game's voice table, its bus and whether its frames are held, as the last draw handed them
let game = null;
// whether the hall is laid, or waits to be
let hallLaid = false;
// the index of the level last looked through for what rings in the hall, and whether it rings
let looked = null;
let rings = false;

/** Run `fn` once the page is idle, or in two seconds where the browser cannot say when. */
const idle = (fn) => (globalThis.requestIdleCallback ?? ((then) => setTimeout(then, 2000)))(fn);

/** Forget the bank at `path`, saying so once, until Play sound or the switch turned on asks
    again. */
function lost(path) {
  banks.delete(path);
  landed.delete(path);
  failed.add(path);
  toast(UNLOADED);
}

/** The bank `sound` names, fetched once, and lost where it does not land or hold to the table. */
function bankAt(sound, priority = "auto") {
  const path = sound.bank;
  if (!banks.has(path)) {
    const landing = fetch(path, { priority })
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer();
      })
      .then((b) => {
        const bytes = new Uint8Array(b);
        const samples = bankOf(bytes, sound);
        const bank = { path, rate: sound.rate, bytes, samples, buffers: new Map() };
        landed.set(path, bank);
        return bank;
      });
    landing.catch(() => {
      if (banks.get(path) === landing) lost(path);
    });
    banks.set(path, landing);
  }
  return banks.get(path);
}

/** Fetch the bank of the disc shown at the priority given, unless it was lost or nothing can sound
    it. */
function fetchBank(priority) {
  const sound = soundTable();
  if (sound && canSound() && !failed.has(sound.bank)) bankAt(sound, priority).catch(() => {});
}

/** Fetch the shown disc's bank ahead with the switch on, at the priority given, never in a browser
    set to save data. */
function fetchAhead(priority) {
  if (state.show.sound && !navigator.connection?.saveData) fetchBank(priority);
}

/** The landing of the shown disc's bank, read with its samples laid out, or null before it is asked
    for. */
export const landing = () => banks.get(soundTable()?.bank) ?? null;

/** A bank's sample decoded as first asked for, null with no context; one that fails loses the
    bank. */
function decoded(bank, sample) {
  if (!bank.buffers.has(sample)) {
    let pcm, loop;
    try {
      const at = bank.samples[sample];
      ({ pcm, loop } = decodeSample(bank.bytes.subarray(at.at, at.end)));
    } catch {
      if (landed.get(bank.path) === bank) lost(bank.path);
      return null;
    }
    const buffer = bufferOf(pcm, bank.rate);
    if (!buffer) return null;
    bank.buffers.set(sample, { buffer, loop, note: bank.samples[sample].note });
  }
  return bank.buffers.get(sample);
}

/** Silence a preview from where its clock stands, and say it no more. */
function dropped(handle) {
  handle.stop(0);
  if (playing?.handle === handle) playing = null;
}

/** Start `moment` centred on the previews' bus, cutting the preview before it, and dropped where
    the context still does not run at the deadline `by` and once no press's wait on it is on; its
    end, done or cut. */
function start(bank, moment, sound, by) {
  const sample = sampleOf(moment.number, sound);
  const made = decoded(bank, sample);
  if (!made) return null;
  const { buffer, loop, note } = made;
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
    reverb: false,
    left: gain,
    right: gain,
  };
  playing = { handle, now };
  handle.ended.then(() => {
    if (playing?.handle === handle) playing = null;
  });
  const grace = graceOf(by, performance.now(), running());
  if (grace !== null) setTimeout(() => wakeOver().then(() => running() || dropped(handle)), grace);
  return { ended: handle.ended };
}

/** Play `moment` of the disc shown centred, a loop its first pass alone, dropped where its bank or
    a context that does not run keeps it waiting past `within` milliseconds; a promise of the sound,
    whose `ended` settles as it stops, or of null, the same one, its deadline raised, for the moment
    asked again on its way. Run it within the press. */
export function preview(moment, within = Infinity) {
  const ready = unlock();
  const sound = soundTable();
  const key = `${sound?.bank} ${moment.number} ${moment.volume}`;
  const now = performance.now();
  if (pending?.key === key) {
    pending.by = deadlineOf(now, within, pending.by);
    return pending.promise;
  }
  if (!ready || !sound) return Promise.resolve(null);
  failed.delete(sound.bank);
  const mine = ++turn;
  const waiting = { key, by: deadlineOf(now, within) };
  waiting.promise = bankAt(sound)
    .then((bank) =>
      mine === turn && inTime(waiting.by, performance.now())
        ? start(bank, moment, sound, waiting.by)
        : null,
    )
    .catch(() => null)
    .finally(() => {
      if (pending === waiting) pending = null;
    });
  pending = waiting;
  return waiting.promise;
}

/** Play `moment` as a pick or a press sounds it while Sound effects is on, and nothing while it is
    off or its bank was lost. Run it within the press. */
export function aloud(moment) {
  const sound = soundTable();
  if (state.show.sound && moment && sound && !failed.has(sound.bank)) preview(moment, LATE);
}

/** Within a press whose sounds come on later draws, unlock the sound while Sound effects is on. */
export function soundDue() {
  if (state.show.sound) unlock();
}

// The hall of the disc shown at the context's rate and its depth, every disc's response the same,
// laid once.
function hall(rate) {
  const sound = soundTable();
  return {
    channels: responseAt(responseOf(sound.reverb, sound.rate), rate),
    gain: depthOf(sound.reverb),
  };
}

/** Whether the level shown rings in the hall, looked for once as each level is installed. */
function levelRings() {
  if (looked !== state.idx) {
    looked = state.idx;
    rings = ringsHall(state.lvl);
  }
  return rings;
}

/** Lay the hall while sound is on, at the page's idle or `HALL_BY` on, whichever is sooner, so the
    first voice sent to it does not build it in its frame. */
function layHall() {
  hallLaid = true;
  const lay = () => (hallLaid = Boolean(state.show.sound) && laySend(hall));
  if (globalThis.requestIdleCallback) requestIdleCallback(lay, { timeout: HALL_BY });
  else setTimeout(lay, HALL_BY);
}

/** Start a game's voice as the draw decided, on `bus` and into the hall where it rings there,
    `late` where the context does not run; whether it sounds. */
function begun(bank, { v, at, rate, gains: [left, right] }, bus, late) {
  try {
    const made = decoded(bank, v.sample);
    if (!made) return false;
    const { buffer, loop } = made;
    const offset = at / buffer.sampleRate;
    const send = v.reverb ? hall : undefined;
    const handle = voice(buffer, { bus, rate, left, right, offset, loop, send });
    if (!handle) return false;
    const { number, sample, reverb } = v;
    const now = { bus, number, sample, loop: !!loop, reverb, left, right };
    const mine = { handle, now, late };
    games.set(v, mine);
    sounding.add(now);
    handle.ended.then(() => {
      sounding.delete(now);
      ringing.delete(mine);
    });
    return true;
  } catch {
    return false;
  }
}

function cut({ handle, now }, fade) {
  handle.stop(fade);
  sounding.delete(now);
}

/** Stop a game's voice as `stopOf` decides, `running` whether the context runs. */
function stopped(v, fade, running, sound) {
  const mine = games.get(v);
  if (!mine) return;
  games.delete(v);
  const over = stopOf(v, fade, mine.late, !running && mine.handle.stands(), sound);
  if (over === null) ringing.add(mine);
  else cut(mine, over);
}

function sided(v, [left, right]) {
  const { handle, now } = games.get(v) ?? {};
  if (!handle) return;
  handle.level(left, right);
  Object.assign(now, { left, right });
}

/** Sound a game's voice table on `bus` once a draw as `voiced` decides, its loops held with its
    `held` frames. */
export function voicing(table, bus, held = false) {
  const sound = soundTable();
  const on = Boolean(state.show.sound);
  const bank = sound && landed.get(sound.bank);
  if (table && on && !bank) fetchBank();
  const same = Boolean(game) && game.table === table;
  if (same) {
    game.bus = bus;
    game.held = held;
  } else game = table && { table, bus, held };
  const now = { on, landed: Boolean(bank), running: running(), waking: waking(), held };
  // what is left to ring belongs to the table it began in, while the switch is on
  if (ringing.size && !(on && table && same)) {
    for (const mine of ringing) cut(mine, KEY_OFF);
    ringing.clear();
  }
  const { starts, stops, fades, moves } = voiced(seen, table, now, sound);
  for (const v of stops) stopped(v, KEY_OFF, now.running, sound);
  for (const v of fades) stopped(v, HELD, now.running, sound);
  for (const { v, gains } of moves) sided(v, gains);
  for (const start of starts) if (!begun(bank, start, bus, !now.running)) seen.set(start.v, null);
  if (!hallLaid && table && on && bank && now.running && levelRings()) layHall();
}

/** Cut the previews' bus, a game's every voice and the hall, and drop a preview on its way. */
function hush() {
  turn++;
  pending = null;
  playing?.handle.stop(CUT);
  playing = null;
  if (game) voicing(game.table, game.bus, game.held);
  hushSends();
}

/** What sounds now, each voice by its bus, the number it plays, its sample, whether that loops and
    whether it rings in the hall, and its left and right gains. */
export const voices = () => [...(playing ? [playing.now] : []), ...sounding].map((v) => ({ ...v }));

/** Grey Sound effects in Settings as it stands, its line saying why. */
function greyed() {
  $("soundEffects").disabled = true;
  $("soundEffectsSays").textContent = SILENT;
}

export function wireSound() {
  const speaker = $("soundBtn");
  const pressed = () => speaker.setAttribute("aria-pressed", String(state.show.sound));
  speaker.hidden = !canSound();
  if (speaker.hidden) greyed();
  on("sound-refused", () => {
    speaker.hidden = true;
    greyed();
  });
  // the switch's own click, so its listener sets, keeps and says it within the speaker's press
  speaker.onclick = () => $("soundEffects").click();
  pressed();
  on("show-changed", (key) => {
    if (key !== "sound") return;
    pressed();
    wantSound(state.show.sound);
    if (!state.show.sound) return hush();
    unlock();
    failed.delete(soundTable()?.bank);
    fetchBank();
  });
  on("editing-changed", (now) => (editing = now));
  on("picked", (c) => {
    if (!editing) aloud(pickedMoment(c));
  });
  // the bank of the disc last shown, from a visit's first level on, so that the link a visit opens
  // on fetches none
  let shownBank;
  // whether a link's bank waits on the textures of the link's level
  let waits = false;
  const behind = () => {
    waits = state.show.skins && !textured(state.lvl?.theme);
    if (!waits) idle(() => fetchAhead("low"));
  };
  on("level-changed", () => (shownBank ??= soundTable()?.bank));
  on("release-changed", () => {
    shownBank = soundTable()?.bank;
    fetchAhead();
  });
  on("link-opening", () => {
    const last = shownBank;
    shownBank = soundTable()?.bank;
    if (shownBank !== last) behind();
  });
  on("atlas-loaded", (world) => waits && world === state.lvl?.theme && behind());
  if (!state.show.sound) return;
  wantSound(true);
  // a switch on as the page opens fetches its bank behind what the page asks for itself, once the
  // map has drawn
  if (navigator.connection?.saveData) return;
  let started = false;
  on("atlas-loaded", (world) => {
    if (started || world !== state.lvl?.theme) return;
    started = true;
    idle(() => state.show.sound && fetchBank("low"));
  });
}
