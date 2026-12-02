// The SPU's reverb by psx-spx's formula over the registers the game lays, and the hall's response.

/** The factor the SPU runs its reverb at under its own rate, a reverb's pass every other sample. */
export const DOWN = 2;
/** A volume's and a sample's full scale, by which the formula divides every product. */
export const FULL = 0x8000;
const MOST = 0x7fff / FULL;
/** The least step of a 16-bit sample, of full scale, under which the hall has ended. */
export const FLOOR = 1 / FULL;
/** The bytes of a sample, which the ring's address steps each pass. */
export const SAMPLE = 2;
// psx-spx's taps the SPU interpolates its reverb to its own rate by, outward from the middle
const MIDDLE = 0x4000;
const TAPS = [0x2806, -0x0b90, 0x0534, -0x0268, 0x010a, -0x0067, 0x0023, -0x000a, 0x0002, -0x0001];

const held = (v) => (v > MOST ? MOST : v < -1 ? -1 : v);

/** The formula's figures for the hall: places in samples past the ring's address, volumes of full
    scale. */
function figuresOf({ registers: r, unit, area }) {
  const size = area / SAMPLE;
  const per = unit / SAMPLE;
  const at = (name, less = 0) => (((r[name] * per - less) % size) + size) % size;
  const of = (name) => r[name] / FULL;
  const side = (own, other) => ({
    input: of(`v${own}IN`),
    same: at(`m${own}SAME`),
    last: at(`m${own}SAME`, 1),
    echo: at(`d${own}SAME`),
    diff: at(`m${own}DIFF`),
    before: at(`m${own}DIFF`, 1),
    across: at(`d${other}DIFF`),
    combs: [1, 2, 3, 4].map((k) => at(`m${own}COMB${k}`)),
    apfs: [1, 2].map((k) => at(`m${own}APF${k}`)),
    backs: [1, 2].map((k) => at(`m${own}APF${k}`, r[`dAPF${k}`] * per)),
  });
  return {
    size,
    sides: [side("L", "R"), side("R", "L")],
    iir: of("vIIR"),
    wall: of("vWALL"),
    combs: [1, 2, 3, 4].map((k) => of(`vCOMB${k}`)),
    apfs: [1, 2].map((k) => of(`vAPF${k}`)),
  };
}

/** The hall's ring at nothing, whose `pass` takes a sample in on each side and gives one out on
    each. */
function ringOf(hall) {
  const f = figuresOf(hall);
  const mem = new Float64Array(f.size);
  let address = 0;
  const place = (off) => (address + off < f.size ? address + off : address + off - f.size);
  // a side's reflections, then its comb taps, then its all-pass filters
  const side = (s, input) => {
    const lin = s.input * input;
    const last = mem[place(s.last)];
    mem[place(s.same)] = held((lin + mem[place(s.echo)] * f.wall - last) * f.iir + last);
    const before = mem[place(s.before)];
    mem[place(s.diff)] = held((lin + mem[place(s.across)] * f.wall - before) * f.iir + before);
    let out = 0;
    for (let k = 0; k < 4; k++) out += f.combs[k] * mem[place(s.combs[k])];
    for (let k = 0; k < 2; k++) {
      const back = mem[place(s.backs[k])];
      out -= f.apfs[k] * back;
      mem[place(s.apfs[k])] = held(out);
      out = out * f.apfs[k] + back;
    }
    return out;
  };
  return {
    size: f.size,
    pass(left, right, out) {
      out[0] = side(f.sides[0], left);
      out[1] = side(f.sides[1], right);
      address = address + 1 < f.size ? address + 1 : 0;
    },
  };
}

/** What the hall gives out on each side over `samples` passes to an impulse of `left` and
    `right`. */
export function ring(hall, [left, right], samples) {
  const r = ringOf(hall);
  const out = [new Float64Array(samples), new Float64Array(samples)];
  const now = [0, 0];
  for (let t = 0; t < samples; t++) {
    r.pass(t === 0 ? left : 0, t === 0 ? right : 0, now);
    [out[0][t], out[1][t]] = now;
  }
  return out;
}

/** The hall's response at its rate, the SPU's `spu` over DOWN: left to left, left to right, right
    to left and right to right. */
export function responseOf(hall, spu) {
  const rings = [ringOf(hall), ringOf(hall)];
  const { size } = rings[0];
  const sides = [
    [0, 0],
    [0, 0],
  ];
  let channels = [0, 1, 2, 3].map(() => new Float32Array(4 * size));
  let end = 0;
  // a turn of the ring at a time until one gives nothing at the floor, cut after the last that did
  for (let turn = 0, loud = true; loud; turn++) {
    loud = false;
    if ((turn + 1) * size > channels[0].length)
      channels = channels.map((c) => {
        const more = new Float32Array(2 * c.length);
        more.set(c);
        return more;
      });
    for (let t = turn * size; t < (turn + 1) * size; t++) {
      rings[0].pass(t === 0 ? 1 : 0, 0, sides[0]);
      rings[1].pass(0, t === 0 ? 1 : 0, sides[1]);
      for (let from = 0; from < 2; from++)
        for (let to = 0; to < 2; to++) {
          const v = sides[from][to];
          if (Math.abs(v) < FLOOR) continue;
          channels[2 * from + to][t] = v;
          loud = true;
          end = t + 1;
        }
    }
  }
  return { rate: spu / DOWN, channels: channels.map((c) => c.slice(0, end)) };
}

// A channel interpolated to the SPU's rate by psx-spx's taps, at the level a convolution there
// keeps.
function doubled(c) {
  const reach = TAPS.length;
  // nothing laid either side, so that every tap reads a sample
  const wide = new Float32Array(c.length + 2 * reach);
  wide.set(c, reach);
  const out = new Float32Array(2 * c.length);
  for (let n = 0; n < c.length; n++) {
    out[2 * n] = (MIDDLE * c[n]) / FULL;
    let between = 0;
    for (let k = 0; k < reach; k++)
      between += TAPS[k] * (wide[n + reach - k] + wide[n + reach + 1 + k]);
    out[2 * n + 1] = between / FULL;
  }
  return out;
}

/** The response's channels at `rate`, by the SPU's interpolation and then linearly, at the hall's
    level. */
export function responseAt(response, rate) {
  const step = (DOWN * response.rate) / rate;
  return response.channels.map((c) => {
    const spu = doubled(c);
    if (step === 1) return spu;
    const out = new Float32Array(Math.floor((spu.length - 1) / step) + 1);
    for (let m = 0; m < out.length; m++) {
      const at = m * step;
      const i = Math.floor(at);
      out[m] = (spu[i] + (at - i) * ((spu[i + 1] ?? 0) - spu[i])) * step;
    }
    return out;
  });
}

/** The hall's depth as a gain of full scale. */
export const depthOf = (hall) => hall.depth / FULL;
