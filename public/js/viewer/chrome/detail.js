import { $, el, on, emit, escaped } from "../ui/dom.js";
import { state } from "../state.js";
import { current } from "../release.js";
import { cellKey, FACE_NAME, DIRECTION_NAME } from "../../format/lattice.js";
import {
  OFF_LATTICE,
  levelTitle,
  kindName,
  kindNote,
  blockHazard,
  farEnd,
  ownMarker,
  markerName,
  markerNote,
  markerHazard,
  markerColour,
  markerPoints,
  markerFacing,
  markerState,
  markerNow,
  markerCircuit,
  isSwitch,
  isExit,
  holdsKey,
  exitsOpen,
  LAST_KEY,
  flip,
  markerDestination,
  fieldName,
  fieldKey,
  VALUE_KEY,
  markerStats,
} from "../data.js";
import { kindMoments, momentsOf, pressedMoment } from "../sounds.js";
import { blockIcon, markerIcon } from "../draw/icons.js";
import { draw, clock } from "../draw/render.js";
import { canSound } from "../ui/audio.js";
import { aloud, preview } from "./sound.js";

const stats = new Map();
let folded = false;
const hooks = [];

/** Register a function the panel calls after it has drawn, with the box and the cell it shows. */
export function onShow(fn) {
  hooks.push(fn);
}

const row = (k, v) => `<tr><td>${k}</td><td class="mono">${v}</td></tr>`;
const STORED = `<tr><th colspan="2">raw data</th></tr>`;
const HAZARD = `<span class="tag">Hazard</span>`;
const ICON = 26;

const dot = (colour) =>
  el("span", {
    style: `display:inline-block;width:9px;height:9px;border-radius:50%;background:${colour}`,
  });

let icons = [];
const iconAt = (make) => `<span data-icon="${icons.push(make) - 1}"></span>`;
function drawIcons(box) {
  for (const at of box.querySelectorAll("[data-icon]")) {
    const icon = icons[at.dataset.icon]();
    icon.dataset.icon = at.dataset.icon;
    at.replaceWith(icon);
  }
}

const decoded = (m, c) => {
  let html = "";
  const points = markerPoints(m);
  if (points) html += row("points", points);
  const facing = markerFacing(m);
  if (facing !== null) html += row("facing", DIRECTION_NAME[facing]);
  const started = markerState(m);
  if (started !== null) html += row("starts", started);
  const to = markerDestination(m, state.lvl);
  if (to) html += row("leads to", destination(to, m, c));
  return html;
};

const destination = (to, m, c) => {
  if (to.x === c.x && to.y === c.y && to.z === c.z && to.face === m.face) return "itself";
  const where = `<span class="at">${to.x}, ${to.y}, ${to.z}</span> <span class="face">${FACE_NAME[to.face]}</span>`;
  const there = (state.idx.markers.get(cellKey(to.x, to.y, to.z)) || []).find(
    (n) => n.face === to.face,
  );
  const said = [markerName(there), FACE_NAME[to.face], `${to.x},${to.y},${to.z}`].join(", ");
  return `<button type="button" class="goto" data-to="${to.x},${to.y},${to.z}" data-said="${said}">${where}</button>`;
};

const label = (m, i) => {
  const name = fieldName(m, i);
  return `${fieldKey(i)}${name ? ` <span class="field-name">${name}</span>` : ""}`;
};

const fields = (m) => {
  let html = "";
  m.f.forEach((v, i) => {
    if (v !== -1) html += row(label(m, i), v);
  });
  if (m.v !== undefined && m.v !== -1) html += row(VALUE_KEY, m.v);
  const dead = m.f.filter((v) => v === -1).length;
  if (dead) html += row("unset", `${dead} of ${m.f.length} fields`);
  return html;
};

// The thing each press button turns, by its circuit and its face, which a press sounds as it turns.
let pressing = new Map();

const press = (m) => {
  const on = markerNow(m) === "on";
  pressing.set(`${markerCircuit(m)} ${m.face}`, m);
  return `<p class="press"><button type="button" data-circuit="${markerCircuit(m)}" data-at="${m.face}">
    <span class="lamp${on ? "" : " off"}" style="--lamp:${markerColour(m)}"></span>
    ${on ? "On" : "Off"} · press to turn ${on ? "off" : "on"}</button></p>`;
};

const exitPress = (m) => {
  const open = exitsOpen();
  pressing.set(`${LAST_KEY} ${m.face}`, m);
  return `<p class="press"><button type="button" data-circuit="${LAST_KEY}" data-at="${m.face}">
    <span class="lamp${open ? "" : " off"}" style="--lamp:${markerColour(m)}"></span>
    ${open ? "Open" : "Shut"} · press to ${open ? "shut" : "open"}</button></p>`;
};

// A thing's sounds, each moment its button, named where it has more than one and said with its
// thing, and the moment pressed last by its cell, its thing and its name, on its way and then
// playing.
const MOMENT = {
  take: "taking",
  last: "last key",
  off: "turning off",
  on: "turning on",
  rise: "rising",
  retract: "retracting",
  sway: "swinging",
  bounce: "landing",
  dash: "dashing off",
  catch: "catching",
};
let moments = new Map();
let previewing = null;

const soundRow = (list, at, thing) => {
  if (!list.length || !canSound()) return "";
  const buttons = list.map((s) => {
    moments.set(`${at} ${s.name}`, s);
    const said = list.length > 1 ? `Play sound: ${MOMENT[s.name] ?? s.name}` : "Play sound";
    const named = escaped(`${said}, ${thing}`).replaceAll('"', "&quot;");
    return `<button type="button" data-sound="${s.name}" data-at="${at}" aria-label="${named}">${said}</button>`;
  });
  return `<p class="sound">${buttons.join("")}</p>`;
};

const pressed = (b) => ({ key: state.selected?.key, at: b.dataset.at, sound: b.dataset.sound });
const same = (a, b) => a.key === b.key && a.at === b.at && a.sound === b.sound;

/** Mark the panel's sound buttons as the moment pressed last stands, on its way or playing. */
function markSounds(box) {
  for (const b of box.querySelectorAll("button[data-sound]")) {
    const mine = previewing !== null && same(previewing, pressed(b));
    b.classList.toggle("busy", mine && previewing.busy);
    b.classList.toggle("playing", mine && !previewing.busy);
    if (mine && previewing.busy) b.setAttribute("aria-busy", "true");
    else b.removeAttribute("aria-busy");
  }
}

function playSound(b) {
  const asked = pressed(b);
  if (previewing?.busy && same(previewing, asked)) return;
  const mine = { ...asked, busy: true };
  previewing = mine;
  markSounds($("detail"));
  preview(moments.get(`${asked.at} ${asked.sound}`)).then((sound) => {
    if (previewing !== mine) return;
    if (sound === null) previewing = null;
    else {
      mine.busy = false;
      sound.ended.then(() => {
        if (previewing !== mine) return;
        previewing = null;
        markSounds($("detail"));
      });
    }
    markSounds($("detail"));
  });
}

const placed = (m) => {
  const s = stats.get(current()).get(m.id);
  if (!s) return "";
  let html = `<p class="sub" style="margin-top:6px">Placed ${s.total} times in ${s.levels} level${s.levels === 1 ? "" : "s"}`;
  if (s.only === s.levels) html += `, never more than once`;
  return `${html}.</p>`;
};

/** Select a cell and show it in the panel; with `raise` off a hidden panel is rebuilt but left
    down. */
export function showCell(c, { raise = true } = {}) {
  const l = state.lvl;
  const key = cellKey(c.x, c.y, c.z);
  const focused = document.activeElement;
  const voiced =
    state.selected?.key === key && focused?.matches("#detail button[data-sound]")
      ? pressed(focused)
      : null;
  state.selected = { ...c, key };
  moments = new Map();
  pressing = new Map();
  const records = state.idx.records.get(key) || [];
  const marks = state.idx.markers.get(key) || [];
  const release = current();
  if (!stats.has(release)) stats.set(release, markerStats(release));
  const box = $("detail");
  const off = c.v === OFF_LATTICE;
  const plain = c.v < state.data.firstRecord;
  const kind = off ? null : plain ? c.v : records[0]?.kind;
  const own = ownMarker(marks, kind);
  const what = kind === null ? "Laser end" : kindName(kind) || `Block, kind ${kind}`;
  let html = `<button class="x" title="Close (Esc)">×</button>`;
  html += `<button class="fold" type="button" aria-controls="detailBody">
    <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg></button>`;
  const end = state.idx.beamEnds.has(key);
  icons = [];
  const plate = [...(state.idx.plates.get(key)?.values() ?? [])][0];
  // A laser's end the lattice leaves empty is a plain block the game stands there.
  const block = () => blockIcon(l, kind ?? 0, { size: ICON, r: records[0] ?? null, plate });
  html += `<h3>${iconAt(block)}${what}${blockHazard(kind, end) ? HAZARD : ""}</h3>`;
  html += `<p class="sub">${escaped(levelTitle(l))} · cell ${c.x},${c.y},${c.z}</p><div id="detailBody">`;
  if (off)
    html += `<p class="sub">The level leaves this cell empty, and the game puts a block here as
      the level loads, as one end of a laser.</p>`;
  else if (kindNote(kind)) html += `<p class="sub">${kindNote(kind)}</p>`;
  if (farEnd(kind, end)) html += `<p class="sub">One end of a laser.</p>`;
  if (kind !== null) html += soundRow(kindMoments(kind), `k${kind}`, what);
  html += `<table>${own ? decoded(own, c) : ""}${STORED}`;
  html += `${row("cell", `${c.x}, ${c.y}, ${c.z}`)}${row("cell value", off ? "empty" : c.v)}`;
  if (!plain && !off) html += row("record", c.v - state.data.firstRecord);
  if (kind !== null) html += row("kind", kind);
  if (own) html += row("type", own.type) + fields(own);
  html += "</table>";
  if (own) html += placed(own);

  for (const m of marks) {
    if (m === own) continue;
    const name = markerName(m);
    const unnamed = m.face === null ? `kind ${m.kind}` : `type ${m.type}`;
    const mark = iconAt(() => markerIcon(m, l, ICON) ?? dot(markerColour(m)));
    html += `<h3 style="margin-top:12px">${mark}
      ${name ? name : `<span class="unnamed">${unnamed}</span>`}${markerHazard(m) ? HAZARD : ""}</h3>`;
    html += `<p class="sub">${m.face === null ? `kind ${m.kind} · type ${m.type}` : `type ${m.type} · on the ${FACE_NAME[m.face]}`}</p>`;
    const note = markerNote(m);
    if (note) html += `<p class="sub">${note}</p>`;
    if (isSwitch(m)) html += press(m);
    else if (isExit(m) && holdsKey(l)) html += exitPress(m);
    html += soundRow(momentsOf(m), m.face ?? `k${m.kind}`, name || unnamed);
    html += `<table>${decoded(m, c)}${STORED}${fields(m)}</table>${placed(m)}`;
  }
  const folding = document.activeElement === box.querySelector(".fold");
  box.innerHTML = `${html}</div>`;
  drawIcons(box);
  for (const fn of hooks) fn(box, c);
  fold(box);
  if (raise) box.hidden = false;
  box.querySelector(".fold").onclick = () => {
    folded = !folded;
    fold(box);
  };
  if (folding) box.querySelector(".fold").focus();
  for (const b of box.querySelectorAll(".press button[data-circuit]")) {
    b.onclick = () => {
      aloud(pressedMoment(pressing.get(`${b.dataset.circuit} ${b.dataset.at}`)));
      flip(Number(b.dataset.circuit), clock());
      showCell(state.selected);
      box.querySelector(`.press button[data-circuit="${b.dataset.circuit}"]`)?.focus();
      draw();
    };
  }
  for (const b of box.querySelectorAll("button[data-sound]")) b.onclick = () => playSound(b);
  markSounds(box);
  if (voiced)
    box.querySelector(`button[data-sound="${voiced.sound}"][data-at="${voiced.at}"]`)?.focus();
  for (const b of box.querySelectorAll(".goto")) {
    const [x, y, z] = b.dataset.to.split(",").map(Number);
    b.onclick = () => {
      emit("go-to", { x, y, z, said: b.dataset.said });
      box.querySelector(".x")?.focus();
    };
  }
  box.querySelector(".x").onclick = () => {
    clearDetail();
    draw();
  };
  emit("selection-changed");
}

/** Rebuild the panel for the cell it shows, a hidden panel left down, so what it says of the cell
    holds. */
export function refreshDetail() {
  if (state.selected) showCell(state.selected, { raise: false });
}

function fold(box) {
  const btn = box.querySelector(".fold");
  btn.setAttribute("aria-expanded", String(!folded));
  btn.title = folded ? "Show the panel" : "Fold the panel to its title";
  btn.setAttribute("aria-label", btn.title);
  box.classList.toggle("folded", folded);
  $("detailBody").hidden = folded;
}

export function clearDetail() {
  const box = $("detail");
  if (box.contains(document.activeElement)) $("cv").focus();
  box.hidden = true;
  state.selected = null;
  emit("selection-changed");
}

export function wireDetail() {
  on("atlas-loaded", (world) => {
    const box = $("detail");
    if (!box.hidden && world === state.lvl?.theme) drawIcons(box);
  });
  on("density-changed", () => {
    const box = $("detail");
    if (!box.hidden) drawIcons(box);
  });
  on("sound-refused", () => {
    for (const row of $("detail").querySelectorAll(".sound")) row.remove();
  });
}
