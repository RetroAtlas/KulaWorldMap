// What the specs of the game's sounds share: a spy on the sources the page starts, what the page's
// sound says is sounding, a moment as the page's model reads it, and the panel opened on a thing.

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

/** What sounds on the first frame on which anything does, as the page's sound reads it, or
    nothing where nothing has sounded within `ms`. */
export const heard = (page, ms = 3000) =>
  page.evaluate(async (ms) => {
    const { voices } = await import(new URL("js/viewer/chrome/sound.js", location.href).href);
    const deadline = Date.now() + ms;
    while (!voices().length && Date.now() < deadline) await new Promise(requestAnimationFrame);
    return voices();
  }, ms);

/** The moment `name` of a thing of `type` on the disc shown, by its number, the sample the table
    takes it to and the gain it plays at, as the page's model reads them. */
export const momentOf = (page, type, name) =>
  page.evaluate(
    async ([type, name]) => {
      const at = (p) => import(new URL(`js/${p}`, location.href).href);
      const [{ soundTable }, { gainOf, sampleOf }] = await Promise.all(
        ["viewer/data.js", "viewer/sounds.js"].map(at),
      );
      const moment = soundTable().types[type][name];
      return { number: moment.number, sample: sampleOf(moment.number), gain: gainOf(moment) };
    },
    [type, name],
  );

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
