// What the specs of the game's sounds share.
import { expect } from "@playwright/test";
import { still } from "./helpers.js";
import { IDLE_BY } from "../../public/js/viewer/ui/dom.js";

/** Keep Sound effects on, as a visit before left it, from before the page loads. */
export const soundOn = (page) =>
  page.addInitScript(() => localStorage.setItem("kula.display", JSON.stringify({ sound: true })));

/** Keep Sound effects off, as a visit before left it, from before the page loads. */
export const soundOff = (page) =>
  page.addInitScript(() => localStorage.setItem("kula.display", JSON.stringify({ sound: false })));

/** Take Web Audio from the page before it loads, as a browser without it has none. */
export const unheard = (page) =>
  page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
  });

/** The landing of the US disc's bank, awaited from now: its response, and then the page's
    reading. */
export async function banked(page) {
  await page.waitForResponse((r) => r.url().endsWith("/sfx/HIRO.sfx") && r.ok());
  await page.evaluate(async () => {
    const { landing } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
    await landing();
  });
}

/** Wait out the idle time the page's own work leaves, or the longest the page waits on its idle, in
    which what it left for its idle would have run. */
export const idled = (page) =>
  page.evaluate(
    (by) =>
      new Promise((done) =>
        requestIdleCallback(() => requestIdleCallback(done, { timeout: by }), { timeout: by }),
      ),
    IDLE_BY,
  );

/** Count every source the page starts, from before it loads. */
export const listening = (page) =>
  page.addInitScript(() => {
    window.__started = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.__started += 1;
      return start.apply(this, args);
    };
  });

/** How many sources the page has started since it loaded. */
export const started = (page) => page.evaluate(() => window.__started);

/** Keep what the page asks of its audio's nodes, and tap each side it puts out, from before it
    loads. */
export const hearing = (page) =>
  page.addInitScript(() => {
    const SPAN = 32768;
    const FLOOR = 1e-4;
    const taps = [];
    const wired = (window.__wired = {
      edges: [],
      begun: new Map(),
      eased: new Map(),
      stopped: new Set(),
    });
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...rest) {
      const [output = 0, input = 0] = rest;
      wired.edges.push({ from: this, to, output, input });
      if (to instanceof AudioDestinationNode && !taps.length) {
        const sides = this.context.createChannelSplitter(2);
        connect.call(this, sides);
        for (const side of [0, 1]) {
          taps[side] = this.context.createAnalyser();
          taps[side].fftSize = SPAN;
          connect.call(sides, taps[side], side);
        }
      }
      return connect.call(this, to, ...rest);
    };
    const keeping = (proto, name, keep) => {
      const real = proto[name];
      proto[name] = function (...args) {
        keep(this, args);
        return real.apply(this, args);
      };
    };
    keeping(AudioBufferSourceNode.prototype, "start", (source, args) =>
      wired.begun.set(source, args),
    );
    keeping(AudioBufferSourceNode.prototype, "stop", (source) => wired.stopped.add(source));
    keeping(AudioParam.prototype, "setTargetAtTime", (param, [target, , constant]) =>
      wired.eased.set(param, { target, constant }),
    );
    const last = new Float32Array(SPAN);
    // each side's peak over the span's newest `samples`, left then right, nothing under the floor
    window.__heard = (samples = SPAN) =>
      taps.map((tap) => {
        tap.getFloatTimeDomainData(last);
        const newest = last.subarray(SPAN - samples);
        const peak = newest.reduce((most, s) => Math.max(most, Math.abs(s)), 0);
        return peak > FLOOR ? peak : 0;
      });
  });

/** Each voice the page has made of sample `sample`, in the order made, as `hearing` kept it. */
export const voicesOf = (page, sample) =>
  page.evaluate(async (sample) => {
    const { landing } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
    const buffer = (await landing())?.buffers.get(sample)?.buffer;
    const { edges, stopped, begun, eased } = window.__wired;
    const held = (gain) => Math.fround(eased.get(gain.gain)?.target ?? gain.gain.value);
    const into = (node, kind) => edges.filter((e) => e.from === node && e.to instanceof kind);
    const next = (node, kind) => into(node, kind).map((e) => e.to);
    const sources = new Set(edges.map((e) => e.from).filter((n) => buffer && n.buffer === buffer));
    return [...sources].map((source) => {
      const sides = next(source, GainNode).flatMap((gain) => into(gain, ChannelMergerNode));
      const side = (input) => sides.filter((e) => e.input === input).map((e) => e.from)[0];
      const outs = sides.length ? next(sides[0].to, GainNode) : [];
      const bus = outs.find((gain) => !next(gain, ConvolverNode).length);
      const halls = outs.flatMap((gain) => next(gain, ConvolverNode));
      const wet = halls.flatMap((hall) => next(hall, GainNode))[0];
      const joined =
        wet && bus && next(wet, AudioNode).some((to) => next(bus, AudioNode).includes(to));
      return {
        rate: source.playbackRate.value,
        from: begun.get(source)?.[1] ?? null,
        loop: source.loop ? [source.loopStart, source.loopEnd] : null,
        stopped: stopped.has(source),
        sides: [0, 1].map((input) => (side(input) ? held(side(input)) : null)),
        eases: [0, 1].map((input) => eased.get(side(input)?.gain)?.constant ?? null),
        hall: joined ? held(wet) : null,
      };
    });
  }, sample);

/** Keep the page's audio context as it is made, as `window.__context`, from before it loads. */
export const keepingContext = (page) =>
  page.addInitScript(() => {
    const make = BaseAudioContext.prototype.createGain;
    BaseAudioContext.prototype.createGain = function () {
      window.__context ??= this;
      return make.call(this);
    };
  });

/** Keep the type of the event each audio context is made within, null outside any, and when its
    making began, before load. */
export const makingContexts = (page) =>
  page.addInitScript(() => {
    window.__made = [];
    window.__began = [];
    window.AudioContext = class extends window.AudioContext {
      constructor(...args) {
        window.__began.push(performance.now());
        super(...args);
        window.__made.push(window.event?.type ?? null);
      }
    };
  });

/** When the page asked for play's first module and when the making of its first audio context
    began, as `makingContexts` kept it, both on the page's own clock. */
export const askedAndBegun = (page) =>
  page.evaluate(() => {
    const asks = performance.getEntriesByType("resource");
    const asked = asks.find((e) => e.name.endsWith("/js/play/play.js"));
    return [asked.startTime, window.__began[0]];
  });

/** The event each audio context the page has made was made within, as `makingContexts` kept it. */
export const contextsMade = (page) => page.evaluate(() => window.__made);

const firstOn = (page, bus, ms = 3000) =>
  page.evaluate(
    async ([bus, ms]) => {
      const { voices } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
      const heard = () => voices().filter((v) => !bus || v.bus === bus);
      const deadline = Date.now() + ms;
      while (!heard().length && Date.now() < deadline) await new Promise(requestAnimationFrame);
      return heard();
    },
    [bus, ms],
  );

/** What sounds on the first frame on which anything does, as the page's sound reads it, or
    nothing where nothing has sounded within `ms`. Begin it before what starts the sound it is to
    read. */
export const firstSounds = (page, ms) => firstOn(page, null, ms);

/** What `firstSounds` reads on the previews' bus alone, whatever sounds on another meanwhile. */
export const firstPreviews = (page, ms) => firstOn(page, "previews", ms);

/** Sound `number`'s voice on play's bus on the first held frame it sounds within `most`, and a
    frame on. */
export async function firstTwo(page, number, most) {
  const [first, next] = await page.evaluate(
    async ([number, most]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ voices }, { draw }, { motionTable }] = await Promise.all(
        ["viewer/chrome/sound.js", "viewer/draw/render.js", "viewer/data.js"].map(at),
      );
      const mine = () => voices().find((v) => v.bus === "play" && v.number === number) ?? null;
      const step = () => {
        window.__step(1000 / motionTable().hz);
        draw();
      };
      for (let i = 0; i < most && !mine(); i++) step();
      const first = mine();
      step();
      return [first, mine()];
    },
    [number, most],
  );
  expect(first, `sound ${number} within ${most} frames`).not.toBeNull();
  return [first, next];
}

/** What first sounds, and what sounds just as Sound effects turns off, read in the same task. */
export const hushing = (page) =>
  page.evaluate(async () => {
    const { voices } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
    const deadline = Date.now() + 3000;
    while (!voices().length && Date.now() < deadline) await new Promise(requestAnimationFrame);
    const playing = voices();
    document.getElementById("soundEffects").click();
    return [playing, voices()];
  });

/** Wait until nothing sounds, failing where something still does after `ms`. */
export const quiet = (page, ms = 3000) =>
  page.evaluate(async (ms) => {
    const { voices } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
    const deadline = Date.now() + ms;
    while (voices().length) {
      if (Date.now() > deadline) throw new Error(`still sounding after ${ms} ms`);
      await new Promise(requestAnimationFrame);
    }
  }, ms);

/** Keep each toast the page says from before it loads, again as one still showing is said anew. */
export const keepingToasts = (page) =>
  page.addInitScript(() => {
    window.__toasts = [];
    new MutationObserver((records) => {
      for (const r of records) {
        const made = [...r.addedNodes].filter((n) => n.classList?.contains("toast"));
        const bar = r.target.classList?.contains("toast-bar");
        const again = bar && r.oldValue?.includes("animation") ? [r.target.parentElement] : [];
        for (const el of [...made, ...again]) window.__toasts.push(el.textContent);
      }
    }).observe(document, {
      childList: true,
      subtree: true,
      attributeFilter: ["style"],
      attributeOldValue: true,
    });
  });

/** The toasts the page has said, as `keepingToasts` kept them. */
export const toastsSaid = (page) => page.evaluate(() => window.__toasts);

/** The moment `name` of a thing of `type` on the disc shown, by its number, the sample the table
    takes it to, its gain and the rate of its sample's note, as the page's model reads them. */
export const momentOf = (page, type, name) =>
  page.evaluate(
    async ([type, name]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ soundTable }, { gainOf, rateOf, sampleOf }] = await Promise.all(
        ["viewer/data.js", "viewer/sounds.js"].map(at),
      );
      const moment = soundTable().types[type][name];
      const sample = sampleOf(moment.number);
      const rate = rateOf(soundTable().samples[sample].note);
      return { number: moment.number, sample, gain: gainOf(moment), rate };
    },
    [type, name],
  );

/** The page's point over the middle of the face of the first thing of `type` the pick reads there,
    with its cell, or null where the pick reads no such face, read once the page stands still. */
export async function pickable(page, type) {
  await still(page);
  return page.evaluate(async (type) => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state, screen }, { cellAt }, { FACE_NORMAL }] = await Promise.all(
      ["viewer/state.js", "viewer/draw/render.js", "format/lattice.js"].map(at),
    );
    const box = document.getElementById("cv").getBoundingClientRect();
    for (const r of state.lvl.records)
      for (const o of r.on.filter((o) => o.type === type)) {
        const n = FACE_NORMAL[o.face];
        const [x, y] = screen(...[r.x, r.y, r.z].map((v, i) => v + 0.5 + n[i] / 2));
        const c = cellAt(x, y);
        if (c?.x === r.x && c.y === r.y && c.z === r.z && c.face === o.face)
          return { x: box.left + x, y: box.top + y, cell: [r.x, r.y, r.z] };
      }
    return null;
  }, type);
}

/** Open the panel on the first block of the level shown that holds a thing of `type` alone. */
export const panelOn = (page, type) =>
  page.evaluate(async (type) => {
    const at = (p) => import(new URL(`js/${p}`, location.href).href);
    const [{ state }, { showCell }] = await Promise.all(
      ["viewer/state.js", "viewer/chrome/detail.js"].map(at),
    );
    const i = state.lvl.records.findIndex((r) => r.on.length === 1 && r.on[0].type === type);
    const { x, y, z } = state.lvl.records[i];
    showCell({ x, y, z, v: state.data.firstRecord + i });
  }, type);
