import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const docs = ["", "docs/", "backlog/"].flatMap((dir) =>
  readdirSync(root + dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => dir + f),
);
const lines = (path) => readFileSync(root + path, "utf8").split("\n");

// What may follow a line directly; any other line that does is a wrapped paragraph.
const OPENS = /^(#{1,6} |\||```|!\[|\s*([-*+]|\d+\.) )/;

test("a paragraph of the docs is one line, never wrapped", () => {
  for (const path of docs) {
    let fenced = false;
    lines(path).forEach((line, i, all) => {
      if (line.startsWith("```")) fenced = !fenced;
      if (fenced || i === 0 || !line.trim() || !all[i - 1].trim()) return;
      if (OPENS.test(line) || /^(#{1,6} |\||!\[)/.test(all[i - 1])) return;
      assert.fail(`${path}:${i + 1} runs on from the line before it`);
    });
  }
});

const LONGEST_LINE = 1000;

test("every line of the docs is short enough to diff whole", () => {
  const long = [];
  for (const path of docs)
    lines(path).forEach((line, i) => {
      if (line.length > LONGEST_LINE) long.push(`${path}:${i + 1} (${line.length})`);
    });
  assert.deepEqual(long, [], "cut each where its sentences or clauses join, a point to a line");
});

// A possessive with no noun after it: one that meets a stop, a verb or a word that opens a clause.
const OWNER = String.raw`(?<![\w'-])(?!(?:it|that|there|here|what|who|let|one)'s)[\w-]+(?:'s|s')`;
const LISTED = String.raw`(?:and |or )?(?:[\w-]+ ){0,3}[\w-]+(?:'s|s')(?![\w-])`;
const VERB = "does|do|did|is|are|was|were|has|have|had|would|will|can|could|cannot|stands|stood";
const OPENER =
  "too|alone|apart|alike|instead|otherwise|never|unless|once|where|while|when|as|than|among|by|at|on|in|to|from|with|under|over|through";
const END = String.raw`(?:[.;:)]|,(?! ${LISTED})|$| (?:${VERB}|${OPENER})(?![\w-]))`;
const OF = String.raw`(?<!\bof (?:(?:the|a|an|that|this|each|every) )?)`;
const BARE = new RegExp(`(?:${OWNER}|${OF}${OWNER} own)${END}`, "g");
// A code span or a quoted title may be the noun, and what either holds is not the docs' own prose.
const prose = (line) =>
  line.replace(/`[^`]*`|"[^"]*"/g, (m) => m[0] + "x".repeat(m.length - 2) + m[0]);
const bare = (line) => [...prose(line).matchAll(BARE)].map((m) => m[0]);

test("the possessives' pattern names one that meets a stop, a verb or a clause, and passes a list's shared noun, a code span and the idiom", () => {
  const faults = [
    "The roll runs on past its drop as the game's does.",
    "Play's clock starts where the game's stands at its first read.",
    "The pick's never while editing.",
    "It is kept in a word of the level's, the first frame.",
    "The sound bank, the US disc's unless another is named.",
    "A thing's panel plays the game's own, at its pitch.",
    "The HUD's title, the level's as the level line names it.",
    "The jump's, a platform or a block.",
  ];
  for (const line of faults) assert.equal(bare(line).length, 1, line);
  const right = [
    "The roll runs on past its drop as the game's roll does.",
    "The key's, the fruit's and the hourglass's HUD effects stand there.",
    "It's a level of the map's own, and that's all.",
    "A release's own `note` stands in for the entry's `note`.",
    'The sidebar\'s "Your levels" lists them.',
  ];
  for (const line of right) assert.deepEqual(bare(line), [], line);
});

test("a possessive of the docs keeps its noun", () => {
  const left = [];
  for (const path of docs) {
    let fenced = false;
    lines(path).forEach((line, i) => {
      if (line.startsWith("```")) fenced = !fenced;
      if (!fenced) for (const found of bare(line)) left.push(`${path}:${i + 1} ${found}`);
    });
  }
  assert.deepEqual(left, [], "give each its noun, or recast the sentence");
});
