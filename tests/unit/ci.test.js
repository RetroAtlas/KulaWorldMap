import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const text = (path) => readFileSync(new URL(path, root), "utf8");
const workflow = text(".github/workflows/ci.yml");
const pin = JSON.parse(text("package.json")).devDependencies["@playwright/test"];
const jobs = new Map(
  workflow
    .slice(workflow.indexOf("\njobs:\n"))
    .split(/^ {2}(?=[\w-]+:$)/m)
    .slice(1)
    .map((job) => [job.slice(0, job.indexOf(":")), job]),
);
const needs = jobs
  .get("deploy")
  .match(/^ {4}needs: \[(.+)\]$/m)[1]
  .split(/,\s*/);

// Only the image of the pinned version is sure to hold its browsers, so the tag moves with the pin.
test("the workflow names Playwright's image once, at the version package.json pins @playwright/test to", () => {
  assert.match(pin, /^\d+\.\d+\.\d+$/, "@playwright/test is pinned to an exact version");
  const tags = Array.from(
    workflow.matchAll(/mcr\.microsoft\.com\/playwright:([^\s"']+)/g),
    (m) => m[1],
  );
  assert.equal(tags.length, 1, "the workflow names Playwright's image once");
  assert.equal(tags[0], `v${pin}-noble`, "the image is tagged with the pinned version");
});

test("no step of the workflow installs a browser, which the image carries", () => {
  const installs = workflow.split("\n").filter((line) => /playwright install/.test(line));
  assert.deepEqual(installs, [], "no step runs playwright install");
});

test("every job the deploy waits on is stopped at a count of minutes, so a check that never ends fails its job", () => {
  assert.ok(needs.length > 0, "the deploy waits on the checks");
  const unstopped = needs.filter((job) => !/^ {4}timeout-minutes: [1-9]\d*$/m.test(jobs.get(job)));
  assert.deepEqual(unstopped, [], "each names its timeout-minutes");
});

test("the site is uploaded once, in a job of its own the deploy waits on, so a deploy run again uploads nothing", () => {
  const uploads = Array.from(jobs)
    .filter(([, job]) => job.includes("actions/upload-pages-artifact@"))
    .map(([name]) => name);
  assert.deepEqual(uploads, ["upload"], "one job uploads the site");
  assert.ok(needs.includes("upload"), "the deploy waits on the upload");
});
