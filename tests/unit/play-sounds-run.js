import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { frame } from "../../public/js/play/rules.js";
import { gameView } from "../../public/js/play/eye.js";
import { sounded } from "../../public/js/play/sounds.js";
import { motion } from "./hazards-level.js";

export const SOUND = motion.sound;
export const { types, kinds, moments } = SOUND;

export const called = ({ number, volume }) => ({ number, volume });

/** What play hands a frame to build the game's view by, as the frame left the run. */
export const eyeOf = (live) => () => gameView(live);

/** The calls made on the frame just run: the voices begun at the table's time now. */
export const begun = (s) => s.voices.filter((v) => v?.start === s.time).map(called);

/** Up to `n` frames through the rules and then the sound, until `until`: events and calls a
    frame. */
export function stepped(live, s, n, pad = 0, until = () => false) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const events = frame(live, pad);
    sounded(s, live, events, eyeOf(live));
    out.push({ events, calls: begun(s) });
    if (until(events)) break;
  }
  return out;
}

export const calls = (frames) => frames.flatMap((f) => f.calls);
export const has = (name) => (events) => events.some((e) => e[name]);

/** A crumbling block's record at the row's cell at `y`, whole. */
export const crumbling = (y) => ({
  x: 17,
  y,
  z: 17,
  kind: KIND.CRUMBLING,
  type: 1,
  f: Array(11).fill(0),
});

export const FIRE = motion.kinds[String(KIND.FIRE)].standing;
export const { burn } = kinds[KIND.FIRE];

/** The voice standing under `tag`, not cut, or null. */
export const tagged = (s, tag) => s.voices.find((v) => v?.tag === tag && v.cut === null) ?? null;

export const sides = (v) => [v.left, v.right];

export const { clock: CLOCK } = moments;
export const PAL = releases[1].objects.motion.sound;
export const LETHARGY = TYPE.LETHARGY_PILL;
