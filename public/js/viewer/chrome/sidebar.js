import { $, el, emit, focusShown, on } from "../ui/dom.js";
import { state, sliceZ } from "../state.js";
import { SIDE } from "../../format/lattice.js";
import {
  worldTint,
  worldName,
  levelTitle,
  levelMarkers,
  blockMarkers,
  markerGroup,
  markerLabel,
  markerColour,
} from "../data.js";
import { markerIcon } from "../draw/icons.js";
import { current, differs, discWord, levelOn } from "../release.js";
import { selectLevel, setSlice } from "./navigate.js";
import { draw, invalidatePick } from "../draw/render.js";
import { toast } from "../ui/toast.js";

const KEY = "kula.display";
const SHOWN = [
  ["showSkins", "skins"],
  ["showObjects", "objects"],
  ["showModels", "models"],
  ["showMotion", "motion"],
  ["showThrough", "through"],
  ["showLabels", "labels"],
  ["showOutlines", "outlines"],
  ["showBase", "base"],
  ["showFaces", "faces"],
  ["showHidden", "hidden"],
  ["showCamera", "camera"],
  ["showCompass", "compass"],
  ["showInvisible", "invisible"],
  ["showCourse", "course"],
  ["soundEffects", "sound"],
  ["showDust", "dust"],
  ["playPerspective", "perspective"],
  ["playFrom", "playfrom"],
  ["playOn", "playon"],
  ["playHold", "hold"],
];
// Switches that are never kept from one visit to the next.
const UNKEPT = new Set(["course"]);
const REDUCED = "(prefers-reduced-motion: reduce)";
const DEFAULTS = { ...state.show, motion: !matchMedia(REDUCED).matches };

export const sidebarOverlays = () => matchMedia("(max-width: 760px)").matches;

let keyboardFocus = false;
let keyedInside = false;
let pressedSince = null;

function onKeyDown(e) {
  if (!e.repeat) pressedSince?.add(e.code);
  keyedInside = keyboardFocus && $("sidebar").contains(document.activeElement);
}

export function setSidebar(open) {
  document.body.classList.toggle("sidebar-open", open);
  $("sidebar").inert = !open;
  const btn = $("menuBtn");
  const label = `${open ? "Hide" : "Show"} the sidebar`;
  btn.setAttribute("aria-expanded", String(open));
  btn.setAttribute("aria-label", label);
  btn.title = `${label} (s)`;
  queueMicrotask(handOn);
}

/** Give the menu button the keyboard's focus, held by a closed sidebar or fallen to the body. */
function handOn() {
  if (document.body.classList.contains("sidebar-open") || !keyedInside) return;
  const at = document.activeElement;
  if (!$("sidebar").contains(at) && at !== document.body) return;
  $("menuBtn").focus();
  pressedSince = new Set();
}

/** The swatch coloured as the world's blocks draw untextured on the disc shown. */
const tinted = (swatch, id) => {
  swatch.style.background = worldTint(id) ?? "#889";
  return swatch;
};

export function buildWorlds() {
  const box = $("worlds");
  box.textContent = "";
  for (const w of state.data.themes) {
    const d = el("details", { className: "world" });
    d.dataset.world = w.id;
    d.append(
      el(
        "summary",
        {},
        tinted(el("span", { className: "swatch" }), w.id),
        el("span", {}, worldName(w.id)),
        el("span", { className: "n" }, String(w.levels.length)),
      ),
    );
    const list = el("div", { className: "levels" });
    for (const i of w.levels) {
      const l = state.data.levels[i];
      const b = el("button", { type: "button" });
      b.dataset.i = i;
      b.onclick = () => selectLevel(i);
      entitle(b, l);
      list.append(b);
    }
    d.append(list);
    box.append(d);
  }
  titled = current();
  markLevel();
}

const short = (name) => {
  const m = /^([A-Z]+)\s*(\d+)?$/.exec(name);
  if (!m) return name;
  return m[2] ? (m[1] === "LEVEL" ? m[2] : `${m[1][0]}${m[2]}`) : m[1];
};

const slotOf = (l) => `${l.pack}#${l.index}`;
const listed = (words) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

function entitle(b, l) {
  const on = differs(slotOf(l));
  const name = levelTitle(levelOn(l));
  b.title = on.length
    ? `${name}, differs on the ${listed(on.map(discWord))} disc${on.length > 1 ? "s" : ""}`
    : name;
  b.replaceChildren(short(name));
  if (on.length) {
    const dot = el("span", { className: "diff" });
    dot.setAttribute("aria-hidden", "true");
    b.append(dot);
  }
}

// The titles and the swatches follow the release shown, whichever way it changed.
let titled = null;
function follow() {
  if (current() === titled) return;
  titled = current();
  for (const b of $("worlds").querySelectorAll(".levels button"))
    entitle(b, state.data.levels[Number(b.dataset.i)]);
  for (const d of $("worlds").querySelectorAll(".world"))
    tinted(d.querySelector(".swatch"), d.dataset.world);
}

function markLevel() {
  for (const b of $("worlds").querySelectorAll(".levels button")) {
    const on = Number(b.dataset.i) === state.li;
    b.setAttribute("aria-current", on ? "true" : "false");
    if (on) {
      b.closest("details").open = true;
      b.scrollIntoView({ block: "nearest" });
    }
  }
}

const SECTIONS = [
  ["Objects", ["object"]],
  ["Blocks and faces", ["block", "face"]],
  [null, ["settings"]],
];
const COUNT_ONLY = new Set(["block"]);
const byName = new Intl.Collator("en", { numeric: true }).compare;

export function buildKinds() {
  const box = $("kinds");
  const focused = box.contains(document.activeElement) ? document.activeElement.dataset.kind : null;
  box.textContent = "";
  const counts = new Map();
  const first = new Map();
  for (const m of [...levelMarkers(state.lvl), ...blockMarkers(state.lvl)]) {
    counts.set(m.id, (counts.get(m.id) || 0) + 1);
    if (!first.has(m.id)) first.set(m.id, m);
  }
  if (!counts.size) {
    box.append(el("p", { className: "about", textContent: "This level places no objects." }));
    return;
  }
  const keys = [...counts.keys()].sort(
    (a, b) =>
      counts.get(b) - counts.get(a) ||
      byName(markerLabel(first.get(a)), markerLabel(first.get(b))) ||
      byName(a, b),
  );
  const toggled = keys.filter((k) => !COUNT_ONLY.has(markerGroup(first.get(k))));
  for (const [title, groups] of SECTIONS) {
    const mine = keys.filter((k) => groups.includes(markerGroup(first.get(k))));
    if (!mine.length) continue;
    // Safari drops the list role from a list whose bullets are styled away.
    const list = el("ul");
    list.setAttribute("role", "list");
    if (title) {
      const head = el("h3", { id: `kinds-${groups[0]}`, textContent: title });
      list.setAttribute("aria-labelledby", head.id);
      box.append(head);
    } else box.append(el("hr"));
    for (const k of mine) {
      const [m, n] = [first.get(k), counts.get(k)];
      list.append(
        COUNT_ONLY.has(markerGroup(m))
          ? el("li", { className: "kind" }, rowOf(m, n))
          : el("li", {}, kindButton(k, m, n, toggled)),
      );
    }
    box.append(list);
  }
  if (focused) [...box.querySelectorAll("button")].find((b) => b.dataset.kind === focused)?.focus();
}

const iconOf = (m) =>
  markerIcon(m, state.lvl) ??
  el("span", { className: "dot", style: `background:${markerColour(m)}` });

const rowOf = (m, n) => [
  iconOf(m),
  el("span", {}, markerLabel(m)),
  el("span", { className: "n" }, String(n)),
];

function kindButton(k, m, n, keys) {
  const b = el("button", { className: "kind", type: "button" }, rowOf(m, n));
  b.dataset.kind = k;
  b.setAttribute("aria-pressed", state.hiddenKinds.has(k) ? "false" : "true");
  b.onclick = (e) => {
    if (e.shiftKey) {
      const only = state.hiddenKinds.size === keys.length - 1 && !state.hiddenKinds.has(k);
      state.hiddenKinds = new Set(only ? [] : keys.filter((x) => x !== k));
    } else if (state.hiddenKinds.has(k)) state.hiddenKinds.delete(k);
    else state.hiddenKinds.add(k);
    buildKinds();
    invalidatePick();
    draw();
  };
  return b;
}

export function wireDisplay() {
  for (const [id, key] of SHOWN) {
    const box = $(id);
    box.defaultChecked = DEFAULTS[key];
    box.checked = state.show[key];
    box.addEventListener("change", () => {
      state.show[key] = box.checked;
      emit("show-changed", key);
      syncNeeds();
      invalidatePick();
      draw();
    });
  }
  $("panMode").checked = !!state.panMode;
  $("panMode").addEventListener("change", (e) => {
    state.panMode = e.target.checked;
    choose("panMode", state.panMode, false);
  });
  $("slice").addEventListener("input", (e) => setSlice(Number(e.target.value)));
  $("resetDisplay").onclick = () => {
    for (const [id, key] of SHOWN) {
      if (!$("display").contains($(id))) continue;
      state.show[key] = $(id).checked = DEFAULTS[key];
      delete chosen[key];
    }
    state.panMode = $("panMode").checked = false;
    delete chosen.panMode;
    setSlice(SIDE - 1);
    save();
    syncNeeds();
    invalidatePick();
    draw();
  };
  for (const box of document.querySelectorAll("input[data-needs]"))
    box.closest("label").addEventListener("click", () => {
      if (box.disabled) toast(`${held(box)}.`);
    });
  syncNeeds();
  $("resetKinds").onclick = () => {
    state.hiddenKinds.clear();
    buildKinds();
    invalidatePick();
    draw();
  };

  $("menuBtn").onclick = () => setSidebar(!document.body.classList.contains("sidebar-open"));
  $("scrim").onclick = () => setSidebar(false);
}

// Only the switches set away from their defaults, so a default that changes
// reaches whoever left that switch alone.
let chosen = {};

function choose(key, value, fallback) {
  if (value === fallback) delete chosen[key];
  else chosen[key] = value;
  save();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(chosen));
  } catch {
    /* ignore */
  }
}

export function restore() {
  Object.assign(state.show, DEFAULTS);
  restoreFolds();
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && typeof v === "object") {
      for (const k of Object.keys(DEFAULTS))
        if (!UNKEPT.has(k) && typeof v[k] === typeof DEFAULTS[k]) state.show[k] = chosen[k] = v[k];
      if (typeof v.panMode === "boolean") state.panMode = chosen.panMode = v.panMode;
    }
  } catch {
    /* ignore */
  }
}

const slicing = () => sliceZ() > (state.lvl?.min[2] ?? 0);
const isOn = (el) => (el.type === "range" ? slicing() : el.checked);

function holder(box) {
  const up = box.dataset.needs && $(box.dataset.needs);
  if (!up) return null;
  return isOn(up) ? holder(up) : up;
}

function nameOf(box) {
  const label = box.closest("label").cloneNode(true);
  for (const aside of label.querySelectorAll("kbd, .def")) aside.remove();
  return label.textContent.replace(/\s+/g, " ").trim();
}

export function held(box) {
  const up = holder(box);
  if (!up) return null;
  return `“${nameOf(box)}” needs ${up.type === "range" ? "the slice lowered" : `“${nameOf(up)}” on`}`;
}

function syncNeeds() {
  for (const box of document.querySelectorAll("input[data-needs]")) {
    const why = held(box);
    box.disabled = !!why;
    box.title = box.closest("label").title = why ? `${why}.` : "";
  }
}

function syncSlice() {
  $("slice").max = SIDE - 1;
  $("slice").value = state.slice;
  $("sliceVal").textContent = slicing() ? `z \u2265 ${sliceZ()}` : "off";
  syncNeeds();
}

// The sidebar's folds, closed until opened, each keep the way they were left from one visit to
// the next under a key of their own.
const FOLDS = [
  ["yoursFold", "kula.yours"],
  ["communityFold", "kula.community"],
];
function foldKept(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function restoreFolds() {
  for (const [id, key] of FOLDS) if (foldKept(key) === "open") $(id).open = true;
}
/** Whether "Your levels" was folded away by a press, rather than never opened. */
export const yoursClosed = () => foldKept(FOLDS[0][1]) === "closed";

export function wireSidebar() {
  // Read as the focus lands: by a keydown a click's focus can look like the keyboard's focus too.
  addEventListener("focusin", (e) => (keyboardFocus = focusShown(e.target)), true);
  addEventListener("keydown", onKeyDown, true);
  addEventListener("pointerdown", () => (keyedInside = false), true);
  // A key still held as the menu button is handed the focus would go on to press it.
  $("menuBtn").addEventListener("keydown", (e) => {
    const held = e.repeat && pressedSince && !pressedSince.has(e.code);
    if (held && (e.key === "Enter" || e.key === " ")) e.preventDefault();
  });
  on("show-changed", (key) => {
    if (!UNKEPT.has(key)) choose(key, state.show[key], DEFAULTS[key]);
  });
  on("slice-changed", syncSlice);
  on("density-changed", () => state.data && buildKinds());
  on("atlas-loaded", (world) => {
    if (world === state.lvl?.theme) buildKinds();
  });
  on("level-changed", () => {
    markLevel();
    state.hiddenKinds.clear();
    buildKinds();
    syncSlice();
  });
  for (const [id, key] of FOLDS)
    $(id).addEventListener("toggle", () => {
      try {
        localStorage.setItem(key, $(id).open ? "open" : "closed");
      } catch {
        /* ignore */
      }
    });
  on("level-updated", () => {
    buildKinds();
    syncSlice();
  });
  on("release-changed", follow);
  on("link-opening", follow);
}
