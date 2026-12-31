// What is to be put right in a level or a bundle before it can be sent in to the community levels,
// with no page in it.
import { NAMES, skinsTable } from "../viewer/data.js";
import { otherAuthor } from "../format/bundle.js";
import { NOTES_MOST } from "../format/catalogue.js";
import { ERROR, validate } from "../format/checks.js";
import { UNTITLED } from "../format/project.js";
import { kinName } from "./shipped.js";

/** Whether the notes of a level or a bundle are longer than the community levels show. */
export const overlong = ({ notes }) => [...(notes ?? "")].length > NOTES_MOST;

function levelFaults(bundle, level) {
  const faults = [];
  if (validate(level, skinsTable()?.hides, NAMES).some((f) => f.level === ERROR))
    faults.push("has errors");
  const kin = kinName(level);
  if (kin !== null) faults.push(`is too close to ${kin}`);
  const other = otherAuthor(bundle, level);
  if (other) faults.push(`names another author, ${other}`);
  if (overlong(level)) faults.push(`has notes over ${NOTES_MOST} characters`);
  return faults;
}

/** A sentence for each thing that keeps `bundle`, the document its file holds, from being sent in:
    those of the bundle, then those of each level under its place and title. */
export function bundleFaults(bundle) {
  const faults = [];
  if (!bundle.author.trim()) faults.push("The bundle has no author to credit.");
  if (overlong(bundle)) faults.push(`The bundle's notes are over ${NOTES_MOST} characters.`);
  for (const [i, level] of bundle.levels.entries())
    for (const fault of levelFaults(bundle, level))
      faults.push(`Level ${i + 1} (${level.title || UNTITLED}) ${fault}.`);
  return faults;
}
