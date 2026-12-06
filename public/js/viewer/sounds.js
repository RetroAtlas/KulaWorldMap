// What the game sounds and how, read off the sound table of the disc shown: the sample a number
// names, its rate, how long a voice sounds it and what a draw does with a voice, a bank held to the
// table, the level of a moment and its sides from where it is heard, and the moments a thing
// sounds.
import { state } from "./state.js";
import { OFF_LATTICE, exitsOpen, isExit, markerNow, soundTable } from "./data.js";
import { parseBank, shapeOf } from "./adpcm.js";
import { TYPE, cellKey } from "../format/lattice.js";

/** Milliseconds a pick's or a press's sound may wait, on its bank and then on a context that
    neither runs nor is waking, before it is dropped. */
export const LATE = 500;

/** The sample the game plays for sound `number`, or null where it plays none. */
export function sampleOf(number, sound = soundTable()) {
  const { table } = sound;
  const sample = number < table.length ? table[number] : number;
  return sample < 0 ? null : sample;
}

/** The rate a sample of note word `note` plays at against its own, the pitch the table gives the
    note over the one it gives the sample note, a semitone lower under a tag past the table's
    tag. */
export function rateOf(note, tag = 0, sound = soundTable()) {
  const { pitch } = sound;
  const word = tag > sound.tag.over ? note - sound.tag.step : note;
  return pitch.notes[word >> 8] / pitch.notes[pitch.sample >> 8];
}

/** The seconds a voice sounds sample `sample` for under `tag`, a loop for ever. */
export function secondsOf(sample, tag = 0, sound = soundTable()) {
  const { note, heard, loop } = sound.samples[sample];
  return loop === null ? heard / (sound.rate * rateOf(note, tag, sound)) : Infinity;
}

/** The decoded sample a voice plays `seconds` after its call, a loop round its repeat, else
    null. */
export function heardAt(sample, seconds, tag = 0, sound = soundTable()) {
  const { note, heard, loop } = sound.samples[sample];
  const at = seconds * sound.rate * rateOf(note, tag, sound);
  if (at < heard) return at;
  return loop === null ? null : heard + ((at - heard) % (heard - loop));
}

/** The samples of a bank's bytes, held as it lands to the count, notes and shapes the table
    ships. */
export function bankOf(bytes, sound = soundTable()) {
  const samples = parseBank(bytes);
  const ships = sound.samples;
  if (samples.length !== ships.length)
    throw new Error(
      `the bank holds ${samples.length} samples where the table ships ${ships.length}`,
    );
  samples.forEach(({ at, end, note }, i) => {
    const { heard, loop } = shapeOf(bytes.subarray(at, end));
    if (note !== ships[i].note || heard !== ships[i].heard || loop !== ships[i].loop)
      throw new Error(`sample ${i} is not the one the table ships`);
  });
  return samples;
}

/** The deadline of a preview asked at `now` that may wait `within`, or `by` where one waits to
    later. */
export const deadlineOf = (now, within, by = -Infinity) => Math.max(by, now + within);

/** Whether a preview whose deadline is `by` starts at `now`, rather than be dropped as late. */
export const inTime = (by, now) => now <= by;

/** The milliseconds from `now` a preview begun under the deadline `by` gives a context that does
    not run to run in before it is dropped, or null where it has no such wait. */
export const graceOf = (by, now, running) =>
  running || by === Infinity ? null : Math.max(0, by - now);

/** The level a moment plays at, its volume times the options' level over the divisor. */
export const levelOf = (moment, sound = soundTable()) =>
  Math.trunc((moment.volume * sound.level.options) / sound.level.over);

/** A moment's level as a gain of the voice's full side, nothing for a level under nothing. */
export const gainOf = (moment, sound = soundTable()) =>
  Math.max(0, levelOf(moment, sound)) / sound.full;

/** The root the sound call takes of `sum`, libgte's root, by the figures and the table it ships. */
export function rootOf(sum, sound = soundTable()) {
  if (sum === 0) return 0;
  const { bits, from, shift, table } = sound.root;
  const zeros = Math.clz32(sum) & ~1;
  const lay = zeros + bits - 32;
  const top = lay < 0 ? sum >> -lay : sum << lay;
  return (table[top - from] << ((31 - zeros) >> 1)) >>> shift;
}

/** The left and the right side the sound call plays `moment` at, heard from `at`, whose x lies
    right. */
export function sidesOf(moment, [x, y, z], sound = soundTable()) {
  const level = levelOf(moment, sound);
  const off = Math.min(sound.falloff * rootOf(x * x + y * y + z * z, sound), level);
  if (off === 0) return [level, level];
  const left = level - off;
  const lean = Math.trunc((x * left) / off);
  return [left - lean, left + lean];
}

/** The sides a follow sets a voice of `moment` to, heard from `at`: the call's sides, shifted
    down. */
export const followedOf = (moment, at, sound = soundTable()) =>
  sidesOf(moment, at, sound).map((side) => side >> sound.follow.shift);

/** A voice's sides as gains of the full side, left then right, nothing for a side under nothing. */
export const gainsOf = ({ left, right }, sound = soundTable()) =>
  [left, right].map((side) => Math.max(0, side) / sound.full);

// A cut voice the reaper's passes have silenced, though its entry may stand in the table on.
const silenced = (v) => v.cut !== null && v.cut <= 0;

// A voice no follow finds, having no tag, at sides that play nothing.
const mute = (v, sound) => v.tag === sound.tag.none && v.left <= 0 && v.right <= 0;

function startsAt(v, loops, table, sound) {
  const late = table.time - v.start;
  // begun whole this late, a one-shot still ends by the pass that frees its voice
  if (!loops && late < sound.passes.ended) return 0;
  return heardAt(v.sample, late / table.hz, v.tag, sound);
}

/** What a draw does with a game's voice table, `seen` keeping the gains each voice sounds at, or
    null. */
export function voiced(seen, table, { on, landed, running, waking, held }, sound = soundTable()) {
  const out = { starts: [], stops: [], fades: [], moves: [] };
  for (const [v, gains] of seen) {
    if (table?.voices.includes(v) && !silenced(v)) continue;
    if (gains) out.stops.push(v);
    seen.delete(v);
  }
  if (!table || !sound) return out;
  const can = on && landed && (running || waking);
  for (const v of table.voices) {
    if (!v || silenced(v)) continue;
    const loops = sound.samples[v.sample].loop !== null;
    const quiet = loops && held;
    const gains = seen.get(v);
    if (gains && (!on || quiet)) {
      (on ? out.fades : out.stops).push(v);
      seen.set(v, null);
    } else if (gains) {
      const now = gainsOf(v, sound);
      if (now[0] !== gains[0] || now[1] !== gains[1]) out.moves.push({ v, gains: now });
      seen.set(v, now);
    } else {
      const due = can && !quiet && v.cut === null && (loops || !seen.has(v)) && !mute(v, sound);
      const at = due ? startsAt(v, loops, table, sound) : null;
      const now = at === null ? null : gainsOf(v, sound);
      if (now)
        out.starts.push({
          v,
          at,
          rate: rateOf(sound.samples[v.sample].note, v.tag, sound),
          gains: now,
        });
      seen.set(v, now);
    }
  }
  return out;
}

/** The seconds a draw fades a sounding voice `v` over as it stops it, `fade` where nothing says
    otherwise: nothing where the voice is `unheard`, its context not having run since it began; and
    null, no stop at all, for a voice begun `late`, on a context that did not run, once the reaper
    has freed it past its sound's end, since its source began with the context and ends itself by
    that clock. */
export function stopOf(v, fade, late, unheard, sound = soundTable()) {
  if (unheard) return 0;
  return late && v.passes >= sound?.passes.ended ? null : fade;
}

/** Whether level `l` holds a lethargy pill, whose take alone sends a game's voices to the hall. */
export const ringsHall = (l) =>
  l.records.some((r) => r.on.some((o) => o.type === TYPE.LETHARGY_PILL));

const audible = (entry, sound) =>
  Object.entries(entry ?? {})
    .map(([name, moment]) => ({ name, ...moment }))
    .filter((m) => sampleOf(m.number, sound) !== null && levelOf(m, sound) > 0);

/** The moments a kind of block sounds, in the table's order, leaving out any it plays silent. */
export const kindMoments = (kind, sound = soundTable()) =>
  sound ? audible(sound.kinds[String(kind)], sound) : [];

/** The moments marker `m` sounds, in the table's order, the first the one its meeting with the ball
    plays. */
export function momentsOf(m, sound = soundTable()) {
  if (!sound) return [];
  if (m.face === null) return kindMoments(m.kind, sound);
  return audible(sound.types[String(m.type)], sound);
}

/** The moment a pick or a press of marker `m` plays: its first, a thing on or off now its next
    press's throw. */
export function meetingOf(m, sound = soundTable()) {
  const moments = momentsOf(m, sound);
  const now = markerNow(m);
  const next = now && moments.find((s) => s.name === (now === "on" ? "off" : "on"));
  return next || moments[0] || null;
}

/** The moment a pick of cell `c` on its face plays, read off the index the panel reads: the first
    of the thing standing on that face, else the first of the block's kind, else null. */
export function pickedMoment(c, sound = soundTable()) {
  const key = cellKey(c.x, c.y, c.z);
  const marks = state.idx.markers.get(key) ?? [];
  const thing = c.face == null ? null : marks.find((m) => m.face === c.face);
  const kind =
    c.v === OFF_LATTICE
      ? null
      : c.v < state.data.firstRecord
        ? c.v
        : state.idx.records.get(key)?.[0]?.kind;
  return (thing && meetingOf(thing, sound)) ?? kindMoments(kind, sound)[0] ?? null;
}

/** The moment a press of the panel's button for marker `m` plays: a switch's throw from the state
    it stands in, and the exits' opening as the last key opens them, their shutting none. */
export function pressedMoment(m, sound = soundTable()) {
  if (!sound || !m) return null;
  if (!isExit(m)) return meetingOf(m, sound);
  if (exitsOpen()) return null;
  return audible(sound.types[String(TYPE.KEY)], sound).find((s) => s.name === "last") ?? null;
}
