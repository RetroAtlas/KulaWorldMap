import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const BINARY = new Set([".png", ".ico", ".bin", ".cue", ".sfx"]);
const GENERATED = new Set(["public/map_data.json", "public/objects.json", "package-lock.json"]);
const VENDORED = "public/js/vendor/";

// A run of hex with a letter and a digit in it, standing alone: an address
// keeps its 0x and a colour its #, or the % that encodes one, so neither
// reads as one.
const HASH = /(?<![\w#./%-])(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,40}(?!\w)/;

test("nothing in the repo cites a commit by its hash", () => {
  const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
  for (const path of tracked) {
    if (BINARY.has(extname(path)) || GENERATED.has(path) || path.startsWith(VENDORED)) continue;
    const hit = HASH.exec(readFileSync(join(root, path), "utf8"));
    assert.ok(!hit, `${path}: "${hit?.[0]}"`);
  }
});
