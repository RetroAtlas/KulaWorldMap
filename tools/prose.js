// Breaks the prose of the Markdown files named, or of every file held to it, a sentence to a line.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = new URL("../", import.meta.url);
const LONG_SENTENCE = 200;
const CODE_INDENT = 4;

const FENCE = /^ *(`{3,}(?!.*`)|~{3,})/;
const MARKER = /^ *(?:[-*+]|\d+[.)])(?: (?= {4})| +)/;
const HARD_BREAK = /(?: {2}|\\)$/;
const TABLE_RULE = /^(?=.*[|:]) *\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/;
const OPENINGS = {
  heading: "#{1,6} ",
  quote: ">",
  html: "<[A-Za-z/!?]",
  tableRow: "\\|",
  linkDefinition: "\\[[^\\]]+\\]:",
  ruleOrUnderline: "(?:=+ *|(?:- *)+|(?:\\* *){3,}|(?:_ *){3,})$",
  tab: "\\t",
};
const NO_PROSE = new RegExp(`^ *(?:${Object.values(OPENINGS).join("|")})`);
const HTML = new RegExp(`^${OPENINGS.html}`);
/** What ends the HTML that runs on over blank lines, by what opens it. */
const RAW = { "<!--": "-->", "<pre": "</pre>" };

const CODE = /(?<!`)(`+)(?!`)[^]*?(?<!`)\1(?!`)/g;
const LINK = /!?\[[^[\]]*\]\([^()\s]*\)/g;
const QUOTATION = /"[^"]*"/g;
const PARENTHESIS = /\((?:[^()]|\([^()]*\))*\)/g;
const STOP = /[.?!][)"*_]* (?=\S)/g;
const CLAUSE_END = /[;:] (?=\S)/g;
const NUMBERED_LABEL = /^\*\*\d+$/;
/** What follows a stop that ends no sentence, as the stop of a quoted sentence or of a name. */
const GOES_ON = /^(?:\p{Ll}|\((?!\p{Lu}))/u;

const isBlank = (line) => !line?.trim();
const continues = (line) =>
  !isBlank(line) && !FENCE.test(line) && !NO_PROSE.test(line) && !MARKER.test(line);

/** What tells the last line of the code, the HTML or the table that opens on `line`, if one does. */
const ending = (line, next) => {
  const mark = FENCE.exec(line)?.[1];
  if (mark) return (end) => end.trim() === FENCE.exec(end)?.[1] && end.trim().startsWith(mark);
  const raw = Object.keys(RAW).find((opening) => line.startsWith(opening));
  if (raw) return line.includes(RAW[raw]) ? undefined : (end) => end.includes(RAW[raw]);
  return HTML.test(line) || TABLE_RULE.test(next) ? isBlank : undefined;
};

/** Each paragraph and list item: its first line's number, its text's column, its lines unmarked. */
export function* paragraphs(text) {
  const lines = text.split("\n");
  const itemColumns = [];
  let ends;
  for (let i = 0; i < lines.length; i++) {
    let indent = lines[i].search(/[^ ]/);
    const column = itemColumns.at(-1) ?? 0;
    const opensFence = indent < column + CODE_INDENT && FENCE.test(lines[i]);
    if (!isBlank(lines[i]) && indent < column) ends = undefined;
    if (ends === isBlank && opensFence) ends = undefined;
    if (ends) {
      if (ends(lines[i])) ends = undefined;
      continue;
    }
    if (isBlank(lines[i])) continue;
    while (itemColumns.at(-1) > indent) itemColumns.pop();
    if (indent >= (itemColumns.at(-1) ?? 0) + CODE_INDENT) continue;
    let rest = lines[i].slice(indent);
    const isCode = () => rest.startsWith(" ");
    while (!isCode() && MARKER.test(rest) && !NO_PROSE.test(rest)) {
      indent += MARKER.exec(rest)[0].length;
      itemColumns.push(indent);
      rest = lines[i].slice(indent);
    }
    ends = ending(rest, lines[i + 1] ?? "");
    if (ends || isCode() || NO_PROSE.test(rest)) continue;
    const own = [rest];
    const at = i + 1;
    const runsOn = () => continues(lines[i + 1]) && !TABLE_RULE.test(lines[i + 2] ?? "");
    while (runsOn() && !HARD_BREAK.test(lines[i])) own.push(lines[++i]);
    yield { at, indent, own };
  }
}

const blank = (found) => "\0".repeat(found.length);
// what closes it is kept, with a stop just within, which may be the stop the sentence ends at
const blankWithin = (found) => {
  const [closers] = /[.?!]?[)"*_]+$/.exec(found.slice(1));
  return found[0] + blank(found.slice(1, -closers.length)) + closers;
};
const masked = (text) =>
  text
    .replace(CODE, blank)
    .replace(LINK, blank)
    .replace(QUOTATION, blankWithin)
    .replace(PARENTHESIS, blankWithin);

/** The lines of a paragraph given as one line. */
export const broken = (text) => {
  const mask = masked(text);
  const opensBlock = (at) => !continues(text.slice(at));
  const ends = [];
  let start = 0;
  const sentence = (end) => {
    const own = mask.slice(start, end);
    if (own.trimEnd().length > LONG_SENTENCE)
      for (const { index } of own.matchAll(CLAUSE_END))
        if (!opensBlock(start + index + 2)) ends.push(start + index + 2);
    ends.push(end);
    start = end;
  };
  for (const stop of mask.matchAll(STOP)) {
    const end = stop.index + stop[0].length;
    const numbers = NUMBERED_LABEL.test(mask.slice(start, stop.index));
    if (!numbers && !GOES_ON.test(text.slice(end)) && !opensBlock(end)) sentence(end);
  }
  sentence(text.length + 1);
  return ends.map((end, i) => text.slice(ends[i - 1] ?? 0, end - 1));
};

const joined = (own) =>
  own.map((line, k) => (k < own.length - 1 ? line.trim() : line.trimStart())).join(" ");

/** What is wrong with where a file's prose ends its lines, each opening on the number of a line. */
export const faults = (text) => {
  const found = [];
  for (const { at, indent, own } of paragraphs(text)) {
    const lines = own.map((line) => line.trimStart());
    for (let k = 1; k < own.length; k++)
      if (own[k].length - lines[k].length !== indent)
        found.push(`${at + k} is not indented to its paragraph's text, ${indent} spaces`);
    const want = broken(joined(own));
    const k = lines.findIndex((line, i) => line !== want[i]);
    if (k < 0) continue;
    found.push(
      lines[k].length > want[k].length
        ? `${at + k} runs on past "${want[k].slice(-40)}", where its line ends`
        : `${at + k} breaks after "${lines[k].slice(-40)}", where no line ends`,
    );
  }
  return found;
};

const relaid = (text, linesOf) => {
  const lines = text.split("\n");
  const out = [];
  let kept = 0;
  for (const { at, indent, own } of paragraphs(text)) {
    const [first, ...rest] = linesOf(joined(own));
    out.push(...lines.slice(kept, at - 1), lines[at - 1].slice(0, indent) + first);
    out.push(...rest.map((line) => " ".repeat(indent) + line));
    kept = at - 1 + own.length;
  }
  return [...out, ...lines.slice(kept)].join("\n");
};
/** A file's text with every fault of its prose mended, and nothing else of it changed. */
export const mended = (text) => relaid(text, broken);
/** A file's text with each paragraph and list item on one line, and nothing else of it changed. */
export const unbroken = (text) => relaid(text, (whole) => [whole]);

const within = (dir) =>
  readdirSync(new URL(dir, ROOT))
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => dir + name);
/** The files held to it, each by its path from the repository's root. */
export const files = () => ["", "docs/", "backlog/"].flatMap(within);

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const named = process.argv.slice(2);
  const rewritten = (named.length ? named : files()).filter((file) => {
    const where = named.length ? file : new URL(file, ROOT);
    const text = readFileSync(where, "utf8");
    if (mended(text) === text) return false;
    writeFileSync(where, mended(text));
    return true;
  });
  console.log(
    rewritten.length ? `rewrote ${rewritten.join(", ")}` : "every line ends where it should",
  );
}
