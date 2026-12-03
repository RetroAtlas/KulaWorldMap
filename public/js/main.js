import { $, dialogOpen, el, on, typing } from "./viewer/ui/dom.js";
import { state } from "./viewer/state.js";
import { loadJson, setAnnotations, setObjects, ballFor } from "./viewer/data.js";
import { setReleases } from "./viewer/release.js";
import { iconFor } from "./viewer/draw/icons.js";
import { carriesLevel, parseHash, slotOf } from "./viewer/permalink.js";
import { probeOf } from "./viewer/walk.js";
import { FACE_NAME } from "./format/lattice.js";
import { openModal } from "./viewer/ui/modal.js";
import { named } from "./viewer/ui/keys.js";
import { toast } from "./viewer/ui/toast.js";
import { address } from "./viewer/ui/address.js";
import { KEY, heldIn } from "./format/held.js";
import { warm } from "./viewer/draw/atlas.js";
import { wireCompass } from "./viewer/draw/compass.js";
import { resize, onResize, wireRender } from "./viewer/draw/render.js";
import { onShow, refreshDetail, wireDetail } from "./viewer/chrome/detail.js";
import { applyHash, selectLevel, wireNavigate, writeHash } from "./viewer/chrome/navigate.js";
import {
  buildWorlds,
  buildKinds,
  wireDisplay,
  wireSidebar,
  restore,
  setSidebar,
} from "./viewer/chrome/sidebar.js";
import { wireInteraction } from "./viewer/chrome/interaction.js";
import { wireA11y } from "./viewer/chrome/a11y.js";
import { wireSearch } from "./viewer/chrome/search.js";
import { wireSettings } from "./viewer/ui/settings.js";
import { wireRelease } from "./viewer/chrome/release.js";
import { wireCourse } from "./viewer/chrome/course.js";
import { soundDue, wireSound } from "./viewer/chrome/sound.js";

// The page is wired here, a module at a time: listeners on one target hear an event in the
// order they were registered, which is the order of these calls.
wireCompass();
wireRender();
wireDetail();
wireNavigate();
wireSidebar();
wireInteraction();
wireA11y();
wireSearch();
setSidebar(innerWidth > 860);
restore();
wireSettings();
for (const node of document.querySelectorAll("[title]")) node.title = named(node.title);

on("help", showHelp);
$("aboutBtn").onclick = () => showAbout($("aboutBtn"));

const HELP = [
  {
    title: "The map",
    rows: [
      ["drag", "turn the level"],
      ["`Shift`+drag, right-drag, `←``↑``→``↓`", "pan"],
      ["wheel, pinch, `+` `−`", "zoom"],
      ["`q` `e`", "snap the turn to 45°"],
      ["`,` `.`", "lower and raise the slice"],
      ["`\\`", "put the whole level back"],
      ["`[` `]`", "previous and next level"],
      ["`f`", "fit the level to the window"],
      ["`/`", "search"],
      ["`s`", "show and hide the sidebar"],
      ["`Shift`+`s`", "settings"],
      ["`?`", "this list"],
      ["`Esc`", "close, or clear the selection"],
    ],
  },
  {
    title: "Display",
    rows: [
      ["`t` `o`", "textures, objects"],
      ["`m`", "objects as models"],
      ["`v`", "motion"],
      ["`x`", "see what stands on the far faces through the blocks"],
      ["`l`", "object labels"],
      ["`n`", "name in each label the face its object stands on"],
      [
        "`b`",
        "outlines: the blocks' edges, the broken outlines, the platforms' routes and the beams switched off",
      ],
      ["`g`", "ground grid"],
      ["`d`", "drag pans instead of turning"],
      ["`h`", "dim what the slice hides rather than take it off"],
      ["`c`", "start camera"],
    ],
  },
  {
    title: "Route planner",
    rows: [
      ["`r`", "plan a route: click the faces the ball should visit, in order"],
      ["`Shift`+click", "add a jump to the route"],
      ["`Backspace`", "take the last stop back, while nothing is selected"],
      ["`Ctrl`+`Z`", "undo"],
      ["`Ctrl`+`Shift`+`Z`", "redo"],
    ],
  },
  {
    title: "Play",
    rows: [
      ["`p`", "roll the ball through the level"],
      ["`↑`", "roll the ball while held"],
      ["`←` `→`", "turn the ball"],
      ["`Space`", "jump, or hop in place; after an ending, start again"],
      ["`Esc`", "leave"],
    ],
  },
  {
    title: "Editor",
    rows: [
      ["`w`", "edit the level, or make a copy of this one to edit"],
      ["`a` `z` `i`", "place, erase, select"],
      ["`Shift`+click", "erase, from any tool"],
      ["right-click, long press", "select, from any tool"],
      ["`Alt`+click", "take what is under the pointer as the brush"],
      ["tap, then tap the same face again", "on a touch screen: place or erase"],
      ["`j` `k`", "the next and the previous thing in the palette"],
      ["`1` to `9`", "a thing of the palette's shown group"],
      [
        "`r` `Shift`+`r`",
        "turn what is selected, or what the next placement faces, a quarter turn each way",
      ],
      ["`Ctrl`+`Z`", "undo"],
      ["`Ctrl`+`Shift`+`Z`", "redo"],
      ["`Delete` `Backspace`", "erase what is selected, its object first, or every selected block"],
      [
        "drag from empty space, with Select",
        "select the blocks in a rectangle; drag one of them to move them all, Shift-drag to lift",
      ],
      ["`Shift`+`←``↑``→``↓`", "with blocks selected: move them a cell along the ground"],
      ["`Shift`+`PageUp` `Shift`+`PageDown`", "with blocks selected: move them a cell up and down"],
      ["`,` `.`", "with the grid on, the height a floor is laid at"],
      ["`g`", "a floor to lay blocks on, at the slice where it is lowered"],
      ["`Esc`", "clear the selected blocks, or cancel a waiting run first"],
    ],
  },
];

function showHelp() {
  const chord = (text) =>
    text.replace(/`(.+?)`/g, "<kbd>$1</kbd>").replace(/<\/kbd>\+/g, "</kbd><i>+</i>");
  const caps = (keys) => keys.replace(/\S*`\S*/g, (c) => `<span>${chord(c)}</span>`);
  const list = (rows) => rows.map(([k, v]) => `<dt>${caps(named(k))}</dt><dd>${v}</dd>`).join("");
  openModal(
    "Keyboard",
    HELP.map(
      ({ title, rows }) => `<section><h4>${title}</h4><dl>${list(rows)}</dl></section>`,
    ).join(""),
  );
}

function showAbout(opener) {
  openModal(
    "About this map",
    `<p>An unofficial fan project, unaffiliated with the rights holders in <em>Kula World</em>.
    Every level is read from the game's own data on the discs of its three releases,
    <em>Roll Away</em> in North America, <em>Kula World</em> in PAL territories and
    <em>Kula Quest</em> in Japan, which the US, EU and JP buttons beside the worlds switch
    between. Most levels are the same on all three discs, and a level that differs says so in
    its note.</p>
    <p>Blocks wear the game's own textures, painted face by face and shaded as the game does
    it, and the objects are the game's own models in its own colours, standing on the faces the
    game puts them on and moving at its pace. A thing's panel plays the sound the game makes for
    it, the game's own, at the game's pitch and volume.</p>
    <p>The game never names its objects; the names here were settled against the game's data and
    in play, with Syonyx's Roll Away walkthrough (GameFAQs, 2006) as a guide. The Cutting Room
    Floor's Roll Away page first named most of what the Japanese and PAL releases changed.</p>
    <p>You can make levels of your own: build them block by block on the map, keep them in this
    browser, save them as files, the map's own or the level the game loads, gather them into a
    bundle saved as one file, and put one on the game's disc as a patch an emulator applies. A
    level can also travel by a link that carries it whole, so it opens on any device. The
    community levels are levels other players made and sent in, shared under
    <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> with credit to their
    authors; the page reads them from this site when their panel is opened and sends nothing
    anywhere. A level is packed for the disc and for its link with pako's deflate, used under
    <a href="js/vendor/pako-LICENSE.txt">its licence</a>.</p>
    <p><a href="https://github.com/RetroAtlas/KulaWorldMap">Source and tooling</a> &middot;
    <a href="https://retroatlas.org/">RetroAtlas</a> &middot;
    <a href="mailto:${address()}">Get in touch</a></p>`,
    opener,
  );
}

// The editor, pako included, loads only when a level of your own is wanted:
// kept in this browser, linked to and held here, or asked for by the key or a
// control.
const UNLOADED = "The editor could not be loaded; reload the page to try again.";
const ELSEWHERE =
  "That link names a level kept in another browser. Open it there, or ask for the level file.";
let editor = null;
let loading = null;
let broken = false;
let toggling = false;

/** What the store holds, read off its text without the editor. */
function held() {
  let text = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    text = null;
  }
  return heldIn(text);
}

/** The draft a link names, or null. */
function linkedDraft(hash) {
  const m = /^#DRAFT\/(\d+)(?:\/|$)/i.exec(hash);
  return m ? Number(m[1]) : null;
}

function ready(module) {
  try {
    module.bootEditor();
  } catch {
    broken = true;
    return unloaded();
  }
  editor = module;
  return module;
}

function unloaded() {
  loading = null;
  toast(UNLOADED);
  return null;
}

// A fetch that failed is tried again; a boot that threw is not, since it may have half run.
const bootEditor = () =>
  broken
    ? Promise.resolve(unloaded())
    : (loading ??= import("./editor/editor.js").then(ready, unloaded));

// Until the editor is up, its controls load it and then do what they do.
function wireEntry() {
  const entry = (id, fire) => {
    const el = $(id);
    const pre = () => bootEditor().then((m) => m && el[fire] !== pre && el[fire]());
    el[fire] = pre;
  };
  if (!editor) {
    for (const id of ["draftNew", "draftCopy", "draftOpen", "draftPaste"]) entry(id, "onclick");
    entry("draftFile", "onchange");
  }
  document.addEventListener(
    "keydown",
    (e) => {
      if (editor || e.key !== "w" || e.metaKey || e.ctrlKey || e.altKey || !state.lvl) return;
      if (typing(e) || dialogOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      if (toggling) return;
      toggling = true;
      bootEditor().then((m) => {
        toggling = false;
        m?.toggleEditing();
      });
    },
    { capture: true },
  );
}

// Play loads only when the ball is asked for, by its key, the corner's button
// or a block's panel.
const UNPLAYABLE = "Play could not be loaded; reload the page to try again.";
let play = null;
let playLoading = null;
let playBroken = false;
let playToggling = false;

function playReady(module) {
  try {
    module.bootPlay();
  } catch {
    playBroken = true;
    return unplayable();
  }
  play = module;
  return module;
}

function unplayable() {
  playLoading = null;
  toast(UNPLAYABLE);
  return null;
}

const bootPlay = () => {
  const coming = playBroken
    ? Promise.resolve(unplayable())
    : (playLoading ??= import("./play/play.js").then(playReady, unplayable));
  // within the press that asks for the ball, the import on its way and nothing awaited
  soundDue();
  return coming;
};

// Until play is up, its key, its button and the panel's button load it and then do what they do.
function wirePlay() {
  const btn = $("playBtn");
  const icon = () => {
    const model = state.lvl && ballFor(state.lvl);
    btn.replaceChildren(model ? iconFor(model, 22) : "");
  };
  on("level-changed", icon);
  on("density-changed", icon);
  on("play-changed", (playing) => btn.setAttribute("aria-pressed", String(playing)));
  btn.onclick = () => bootPlay().then((m) => m?.togglePlay());
  onShow((box, c) => {
    if (!state.show.playfrom || c?.face == null || c.k !== undefined) return;
    if (!probeOf(state.idx).standable([c.x, c.y, c.z], c.face)) return;
    const put = el("button", {
      type: "button",
      textContent: "Play from here",
      title: `Stand the ball on the ${FACE_NAME[c.face]} of this block and play from there`,
    });
    put.onclick = () => bootPlay().then((m) => m?.playAt({ x: c.x, y: c.y, z: c.z, face: c.face }));
    $("detailBody").prepend(el("p", { className: "put" }, put));
  });
  on("show-changed", (key) => {
    if (key === "playfrom") refreshDetail();
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (play || e.key !== "p" || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (!state.lvl || typing(e) || dialogOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      if (playToggling) return;
      playToggling = true;
      bootPlay().then((m) => {
        playToggling = false;
        m?.togglePlay();
      });
    },
    { capture: true },
  );
}

// A level beyond the disc's levels, carried whole in its link or one of the community levels, is
// stood by the community layer, which loads only for such a link, with the data where the page
// opens on one and on the hashchange that brings one, and for the community levels' fold.
const UNSHARED =
  "The level in that link could not be loaded; open the link again to try once more.";
const CUT_SHORT = "That link was cut short on its way and carries no level. Ask for it again.";
let communityLoading = null;
let communityBroken = false;

// The layer boots as it arrives. A boot that threw is not run again, since it may have half
// run, and every arrival after it is said as a fetch that failed is.
function communityReady(module) {
  try {
    if (!communityBroken) module.bootCommunity();
  } catch {
    communityBroken = true;
  }
  return communityBroken ? Promise.reject() : module;
}
const fetchCommunity = () => import("./community/community.js").then(communityReady);

// A fetch that failed is tried again by the next link or the next opening of the fold, each
// saying so in its own way.
const bootCommunity = (failed = () => toast(UNSHARED)) =>
  (communityLoading ??= fetchCommunity().catch(() => {
    communityLoading = null;
    failed();
    return null;
  }));

// The community levels load when their fold is opened, or once the map has drawn where it was
// left open, and a module that could not be fetched is said in the fold.
function wireCommunity() {
  const fold = $("communityFold");
  const failed = () => {
    $("communityFailed").hidden = false;
  };
  const open = () => {
    if (fold.open) bootCommunity(failed).then((m) => m?.openPanel());
  };
  fold.addEventListener("toggle", open);
  open();
}

/** Decode the level `link` carries, saying once where it will not read; whether it did. */
const prepared = (m, link) =>
  m.prepare(link).then(
    () => true,
    (e) => {
      toast(e.message);
      return false;
    },
  );

/** Whether a link names the shared pack's slot yet carries no level: cut short on its way. */
const cutShort = (hash) => parseHash(hash).slot.startsWith("SHARED/") && !carriesLevel(hash);

// A link to a draft arriving after the boot is shown once the editor is up.
function followDraftLink() {
  const id = linkedDraft(location.hash);
  if (id === null || state.lvl?.draft === id) return;
  const { named, shaped } = held();
  if (!named.includes(id)) {
    toast(ELSEWHERE);
    return;
  }
  if (editor || !shaped.includes(id)) return;
  const link = location.hash;
  const shown = state.lvl;
  bootEditor().then((m) => {
    if (!m || state.lvl !== shown) return;
    if (location.hash !== link) history.replaceState(history.state, "", link);
    if (!applyHash()) writeHash();
  });
}

// A link that carries a level arriving after the boot is shown once its level is decoded,
// the last link asked for winning where another arrives within one decode.
let asked = 0;
function followCommunityLink() {
  const link = location.hash;
  if (!carriesLevel(link)) {
    if (cutShort(link)) toast(CUT_SHORT);
    return;
  }
  const shown = state.lvl;
  if (shown && parseHash(link).slot === slotOf(shown)) return;
  const turn = ++asked;
  bootCommunity().then(async (m) => {
    if (!m || !(await prepared(m, link))) return;
    if (turn !== asked || state.lvl !== shown) return;
    if (location.hash !== link) history.replaceState(history.state, "", link);
    if (!applyHash()) writeHash();
  });
}

const kept = held();
const linked = linkedDraft(location.hash);
const carried = carriesLevel(location.hash);
const cut = cutShort(location.hash);
const wanted = kept.shaped.length > 0;
// A link to a draft held here, or one that carries a level, has nothing to show
// before its module is up, so the boot waits for it; otherwise the editor comes
// once the map has drawn.
const awaited = linked !== null && kept.shaped.includes(linked);

Promise.all([
  loadJson("map_data.json"),
  loadJson("annotations.json", {}),
  loadJson("objects.json", {}),
  loadJson("releases/us.json", null),
  loadJson("releases/eu.json", null),
  loadJson("releases/jp.json", null),
  awaited ? import("./editor/editor.js").catch(() => null) : null,
  carried ? fetchCommunity().catch(() => null) : null,
]).then(async ([data, ann, objects, us, eu, jp, module, community]) => {
  if (!data) {
    $("chipLine").textContent = "The map's data could not be loaded.";
    return;
  }
  setAnnotations(ann);
  setObjects(objects);
  setReleases([us, eu, jp]);
  state.data = data;
  const decoded = community && prepared(community, location.hash);
  $("about").innerHTML =
    `All ${data.levels.length} levels across ${data.themes.length} worlds. ` +
    `Press <kbd style="margin:0">?</kbd> for the keys.`;
  wireRelease();
  buildWorlds();
  wireDisplay();
  wireCourse();
  wireSound();
  const up = module && ready(module);
  if (up) loading = Promise.resolve(up);
  else if (awaited && !module) toast(UNLOADED);
  if (community) communityLoading = Promise.resolve(community);
  else if (carried) toast(UNSHARED);
  wireEntry();
  wirePlay();
  onResize(() => {
    if (!state.framing) return;
    state.framing();
    writeHash();
  });
  resize();
  if (decoded) await decoded;
  if (!applyHash()) selectLevel(0);
  if (linked !== null && state.lvl?.draft !== linked && !kept.named.includes(linked))
    toast(ELSEWHERE);
  if (cut) toast(CUT_SHORT);
  addEventListener("hashchange", followDraftLink);
  addEventListener("hashchange", followCommunityLink);
  buildKinds();
  if (wanted && !awaited) bootEditor();
  wireCommunity();
  warmOthers();
});

// Once the shown world's textures have landed and the page is idle, the other
// worlds' textures are fetched ahead, from the next world on, unless the
// browser is set to save data.
function warmOthers() {
  if (navigator.connection?.saveData) return;
  const idle = globalThis.requestIdleCallback ?? ((fn) => setTimeout(fn, 2000));
  let started = false;
  on("atlas-loaded", (world) => {
    if (started || world !== state.lvl?.theme) return;
    started = true;
    const ids = state.data.themes.map((t) => t.id);
    const from = ids.indexOf(world) + 1;
    idle(() => warm([...ids.slice(from), ...ids.slice(0, from)]));
  });
}
