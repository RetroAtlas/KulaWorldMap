import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { docText } from "./fixtures.js";
import { broken, faults, files, mended, paragraphs, unbroken } from "../../tools/prose.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const docs = files();
const lines = (path) => readFileSync(root + path, "utf8").split("\n");

test("a line of prose ends with its sentence, and with each clause of a long one", () => {
  const sized = (length, end) => `${"a".repeat(length - end.length - 1)} ${end}`;
  for (const lines of [
    "One.\nTwo?\nThree!\n`four` is.\n[Five](5.md) is.\n6 are.",
    '**One.**\nTwo (and a half.)\n"Three."\n_Four._\n(Five.)\nSix.',
    '(It says "one.")\nTwo (*three.*)\n"*Four.*"\nFive.',
    'It says "One." where it is, "Two!" (`0x2`) where not, and why? nobody knows.',
    "In `a. B; c: d`, [**1.** One: two](1.md) and (3. Four (5. Six) seven) nothing ends.",
    'Neither "" nor () holds a word.\nOne.',
    "In ``a ` b`. C`` nothing ends.",
    "**1. One.**\n**22. Two**: three.\nIt is **4.**\nFive.",
    "One: two; three.",
    `${sized(200, "b; c.")}\nOne.`,
    sized(201, "b;\nc."),
    `${sized(201, "b:\nc;\nd.")}\nOne: two; three.`,
    sized(201, "b, at 12:30 and `c; d`:\ne."),
    sized(201, 'b "c: d", [e; f](g.md) and (h; i (j; k); l):\nm.'),
    "It ends. - one",
    "It ends. 1.\nOne",
    "It ends. # One",
    "It ends. > one",
    "It ends. <b>one</b>",
    "It ends. | one",
    "It ends. [one]: two",
    "It ends. ---",
    "It ends.\n```one``` is no fence.",
    sized(201, "b: ``` c; | d:\ne."),
  ])
    assert.deepEqual(broken(lines.replaceAll("\n", " ")), lines.split("\n"));
});

test("only a paragraph and a list item's text are prose", () => {
  const text = [
    "# One. Two.",
    "Three.",
    "Four.",
    "| five. six. |",
    "",
    "```",
    "~~~",
    "Seven. Eight.",
    "```js",
    "```",
    "- Nine.",
    "  Ten.",
    "  - Eleven.",
    "",
    "    twelve.",
    "    ~~~js",
    "    - Thirteen.",
    "    ~~~",
    "1. Fourteen.",
    "",
    "---",
    "> Fifteen. Sixteen.",
    "<p>Seventeen. Eighteen.</p>",
    "",
    "[19]: nineteen.md",
    "Twenty.",
    "==",
    "- - -",
    "* * *",
    "___",
    "",
    "    Twenty-one. Twenty-two.",
    "",
    "- Twenty-three.",
    "",
    "      Twenty-four. Twenty-five.",
    "",
    "  Twenty-six.  ",
    "  Twenty-seven.\\",
    "  Twenty-eight.",
    "",
    "Twenty-nine.",
    "",
    "   Thirty.",
    "",
    "```Thirty-one``` opens no fence.",
    "Thirty-two. | Thirty-three.",
    "--- | ---",
    "Thirty-four. | Thirty-five.",
    "",
    "Thirty-six.",
    "---",
  ].join("\n");
  assert.deepEqual(
    [...paragraphs(text)].map(({ at, indent, own }) => [at, indent, ...own]),
    [
      [2, 0, "Three.", "Four."],
      [11, 2, "Nine.", "  Ten."],
      [13, 4, "Eleven."],
      [15, 4, "twelve."],
      [19, 3, "Fourteen."],
      [26, 0, "Twenty."],
      [34, 2, "Twenty-three."],
      [38, 2, "Twenty-six.  "],
      [39, 2, "Twenty-seven.\\"],
      [40, 2, "Twenty-eight."],
      [42, 0, "Twenty-nine."],
      [44, 3, "Thirty."],
      [46, 0, "```Thirty-one``` opens no fence."],
      [51, 0, "Thirty-six."],
    ],
  );
  assert.deepEqual(faults(text), []);
});

test("a heading, a quote, a link's address, a table, code and HTML keep their lines, in a list item too", () => {
  for (const block of [
    "### One. Two.",
    "> One. Two.",
    "[one]: two. Three.",
    "| One. Two. |",
    "One. Two. | Three.\n:--- | ---:\nFour. | Five. Six.",
    "One. Two.\n:---\nThree. Four.",
    "```sh\nOne. Two.\n\nThree. Four.\n```",
    "\tOne. Two.\n\tThree. Four.",
    "    - One. Two.\n    Three. Four.",
    "<details>\nOne. Two.\n</details>",
    "<!-- One. Two. -->",
    "<!-- One. Two.\n\nThree. Four. -->",
    "<pre>\nOne. Two.\n\nThree. Four.\n</pre>",
    "| One. Two. |\n| --- |\n```sh\nThree. Four.\n\nFive. Six.\n```",
    "<b>One.</b> Two.\n```sh\nThree. Four.\n\nFive. Six.\n```",
    "<div>\n    ```\nOne. Two.\n</div>",
  ])
    for (const marker of ["", "-   ", "- 12. "]) {
      const indent = " ".repeat(marker.length);
      const text = `${marker}${block}\n\nSeven.\nEight.`.replaceAll(/\n(?=.)/g, `\n${indent}`);
      assert.deepEqual(
        [...paragraphs(text)].map(({ own }) => own.map((line) => line.trim())),
        [["Seven.", "Eight."]],
        text,
      );
      assert.equal(mended(text), text);
    }
});

test("code, HTML or a table in a list item ends where the item does", () => {
  for (const block of ["```\n  One. Two.", "<details>\n  One. Two.", "One. | Two.\n  --- | ---"])
    assert.deepEqual([...paragraphs(`- ${block}\nThree.`)].at(-1).own, ["Three."], block);
});

test("a line that ends elsewhere, or is not indented to its paragraph, is a fault", () => {
  const text = [
    "One. Two.",
    "",
    "- Three,",
    "  four.",
    "- Five.",
    "Six.",
    "  - Seven.",
    "      Eight.",
    "",
    "    Nine.",
    "    Ten: eleven.",
    "",
    "Twelve. ",
    "Thirteen.",
  ].join("\n");
  assert.deepEqual(faults(text), [
    '1 runs on past "One.", where its line ends',
    '3 breaks after "Three,", where no line ends',
    "6 is not indented to its paragraph's text, 2 spaces",
    "8 is not indented to its paragraph's text, 4 spaces",
    '13 runs on past "Twelve.", where its line ends',
  ]);
  assert.deepEqual(faults(text.replace("Ten:", "Ten:\n   ")).slice(4, -1), [
    '11 breaks after "Ten:", where no line ends',
  ]);
});

test("the tool mends every fault of a file's prose and changes nothing else", () => {
  const text = [
    "One. Two.",
    "",
    "- Three,",
    "  four.",
    "- Five.",
    "Six.",
    "  - Seven.",
    "      Eight.",
    "",
    "    Nine. ",
    "    Ten.  ",
    "    Eleven. Twelve.",
    "",
    "> Thirteen. Fourteen.",
    "",
    "```",
    "Fifteen. Sixteen.",
    "```",
  ].join("\n");
  const want = [
    "One.",
    "Two.",
    "",
    "- Three, four.",
    "- Five.",
    "  Six.",
    "  - Seven.",
    "    Eight.",
    "",
    "    Nine.",
    "    Ten.  ",
    "    Eleven.",
    "    Twelve.",
    "",
    "> Thirteen. Fourteen.",
    "",
    "```",
    "Fifteen. Sixteen.",
    "```",
  ].join("\n");
  assert.equal(mended(text), want);
  assert.equal(mended(want), want);
  assert.deepEqual(faults(want), []);
});

test("a file read a paragraph a line keeps every other line of its own", () => {
  const text = [
    "# One. Two.",
    "Three.",
    "Four:",
    "- five;",
    "  six.",
    "",
    "      Seven.",
    "      Eight.",
    "",
    "  Nine.  ",
    "  Ten,",
    "eleven.",
    "| twelve. |",
    "| thirteen. |",
  ].join("\n");
  assert.equal(
    unbroken(text),
    [
      "# One. Two.",
      "Three. Four:",
      "- five; six.",
      "",
      "      Seven.",
      "      Eight.",
      "",
      "  Nine.  ",
      "  Ten, eleven.",
      "| twelve. |",
      "| thirteen. |",
    ].join("\n"),
  );
});

test("run on a file, the tool rewrites it once and says so", () => {
  const dir = mkdtempSync(join(tmpdir(), "prose-"));
  const file = join(dir, "one.md");
  const run = () =>
    execFileSync(process.execPath, [join(root, "tools/prose.js"), file], { encoding: "utf8" });
  try {
    writeFileSync(file, "One. Two.\n");
    assert.equal(run(), `rewrote ${file}\n`);
    assert.equal(readFileSync(file, "utf8"), "One.\nTwo.\n");
    assert.equal(run(), "every line ends where it should\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the README, CLAUDE.md, docs/ and backlog/ are as the tool leaves them", () => {
  for (const path of ["README.md", "CLAUDE.md", "docs/testing.md", "backlog/README.md"])
    assert.ok(docs.includes(path), `${path} is held`);
  for (const path of docs) {
    const text = readFileSync(root + path, "utf8");
    const found = faults(text).map((fault) => `${path}:${fault}`);
    assert.equal(found.length, 0, `${found.join("\n")}\n\`node tools/prose.js ${path}\` mends it`);
    assert.equal(mended(text), text, path);
  }
});

test("from a paragraph a line, the tool breaks each file as it stands", () => {
  for (const path of docs) {
    const text = readFileSync(root + path, "utf8");
    assert.equal(mended(unbroken(text)), text, path);
  }
});

const LONGEST = 1000;

test("every paragraph and table row of the docs is short enough to make one point", () => {
  const long = docs.flatMap((path) =>
    docText(path)
      .split("\n")
      .filter((whole) => whole.length > LONGEST)
      .map((whole) => `${path}: ${whole.slice(0, 60)} (${whole.length})`),
  );
  assert.deepEqual(long, [], "cut each where its sentences or clauses join, a point to each");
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
