import { test } from "node:test";
import assert from "node:assert/strict";
import { HIDES, level, nudged, plain, project, start } from "./project-doc.js";
import { NAMES } from "../../public/js/viewer/data.js";
import { fromLevel } from "../../public/js/format/project.js";
import { BUNDLE_FORMAT } from "../../public/js/format/bundle.js";
import { NOTES_MOST } from "../../public/js/format/catalogue.js";
import { bundleFaults } from "../../public/js/editor/sendcheck.js";
import { recordOf, shippedDigests, shippedShapes, shippedTitles } from "../../tools/community.js";

const LONG = "x".repeat(NOTES_MOST + 1);
const made = (more, faces = { 0: start() }) => project([plain([17, 17, 17], 0, faces)], more);
const bundle = (levels, more = {}) => ({
  format: BUNDLE_FORMAT,
  version: 1,
  title: "Spiral campaign",
  author: "Ada",
  notes: "",
  levels,
  ...more,
});
const STARTLESS = made({ title: "Tower" }, {});
const COPY = { ...nudged(fromLevel(level("LEVEL 42")), 3), title: "Ice run" };

test("a bundle with an author and levels of that author alone has nothing to put right, whether a level names its author or nobody and whatever the checks only warn of", () => {
  const warned = made({ author: "Ada" }, { 0: start(), 1: start() });
  const levels = [made({ author: "Ada" }), made({ author: "" }), made({ author: " Ada " }), warned];
  assert.deepEqual(bundleFaults(bundle(levels)), []);
});

test("each thing to put right is a sentence, those of the bundle first and then those of each level under its place and title", () => {
  const levels = [
    made({ author: "Ada" }),
    { ...STARTLESS, author: "Bob" },
    COPY,
    made({ title: "", notes: LONG }),
  ];
  assert.deepEqual(bundleFaults(bundle(levels, { notes: LONG })), [
    "The bundle's notes are over 320 characters.",
    "Level 2 (Tower) has errors.",
    "Level 2 (Tower) names another author, Bob.",
    "Level 3 (Ice run) is too close to LEVEL 42.",
    "Level 4 (Untitled level) has notes over 320 characters.",
  ]);
});

test("a bundle with no author is asked for one, and no level's author is held against it until then", () => {
  const levels = [made({ author: "Ada" }), made({ author: "Bob" })];
  for (const author of ["", " "])
    assert.deepEqual(bundleFaults(bundle(levels, { author })), [
      "The bundle has no author to credit.",
    ]);
});

test("notes are counted in whole characters, an emoji as one", () => {
  const notes = "😀".repeat(NOTES_MOST);
  assert.deepEqual(bundleFaults(bundle([made({ notes })], { notes })), []);
  assert.equal(bundleFaults(bundle([made({ notes: `${notes}😀` })])).length, 1);
});

test("the catalogue's tool takes the bundle the box offers to send in, and refuses one for each thing the box would have put right", () => {
  const deps = {
    hides: HIDES,
    names: NAMES,
    shipped: shippedDigests(),
    shapes: shippedShapes(),
    titles: shippedTitles(),
  };
  const good = bundle([made({})]);
  assert.deepEqual(bundleFaults(good), []);
  assert.equal(recordOf(good, deps).kind, "bundle");
  for (const [bad, sentence] of [
    [bundle([STARTLESS]), /no start/],
    [bundle([COPY]), /LEVEL 42/],
    [bundle([made({ author: "Bob" })]), /by Bob and not Ada/],
    [bundle([made({ notes: LONG })]), /321 characters/],
    [bundle([made({})], { notes: LONG }), /321 characters/],
    [bundle([made({})], { author: " " }), /no author to credit/],
  ]) {
    assert.equal(bundleFaults(bad).length, 1, String(sentence));
    assert.throws(() => recordOf(bad, deps), sentence);
  }
});
