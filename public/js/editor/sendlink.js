// The addresses that send a level or a bundle of your own in to the community levels, with no DOM:
// a message to the map's makers and the repository's form for each. Those of a level carry its link;
// a bundle goes as its file, which its sender attaches, since no address can carry one.

/** The most characters the form's address is filled at; past it the form opens bare. */
export const ISSUE_MOST = 3500;

const NEW_ISSUE = "https://github.com/RetroAtlas/KulaWorldMap/issues/new?template=";
/** The form for a level with nothing filled in, which a longer link falls back to. */
export const ISSUE_FORM = `${NEW_ISSUE}level.yml`;
const BUNDLE_FORM = `${NEW_ISSUE}bundle.yml`;

const SUBJECT = "A level for the community levels: ";
const GRANT =
  "This level is my own, not an edit of one of the game's levels, and I share it under CC BY 4.0, credited to ";
const BUNDLE_SUBJECT = "A bundle for the community levels: ";
const BUNDLE_GRANT =
  "Every level in this bundle is my own, not an edit of one of the game's levels, and I share them under CC BY 4.0, credited to ";

const isSurrogate = (ch) => ch.length === 1 && ch >= "\ud800" && ch <= "\udfff";
// a lone surrogate, which a title read from a file can carry, is what encodeURIComponent throws on
const encoded = (text) =>
  encodeURIComponent([...text].map((ch) => (isSurrogate(ch) ? "\ufffd" : ch)).join(""));

function message(address, subject, paragraphs) {
  const body = [...paragraphs, "Anything else goes here."].join("\r\n\r\n");
  return `mailto:${address}?subject=${encoded(subject)}&body=${encoded(body)}`;
}

/** A message to `address` with `link`, the level's `title` and `author` and the author's grant. */
export const mailtoFor = ({ title, author, link, address }) =>
  message(address, SUBJECT + title, [`${title}, by ${author}.`, link, `${GRANT}${author}.`]);

/** A message to `address` with the bundle's `title` and `author`, the name of the `file` its sender
    attaches and the author's grant. */
export const bundleMailtoFor = ({ title, author, file, address }) =>
  message(address, BUNDLE_SUBJECT + title, [
    `${title}, by ${author}.`,
    `The bundle's file is attached: ${file}`,
    `${BUNDLE_GRANT}${author}.`,
  ]);

/** The form with `title` and `link` filled in, or bare where that would pass `ISSUE_MOST`. */
export function issueFor({ title, link }) {
  const filled = `${ISSUE_FORM}&title=${encoded(SUBJECT + title)}&link=${encoded(link)}`;
  return filled.length > ISSUE_MOST ? ISSUE_FORM : filled;
}

/** The form for a bundle with its `title` filled in. */
export const bundleIssueFor = ({ title }) =>
  `${BUNDLE_FORM}&title=${encoded(BUNDLE_SUBJECT + title)}`;
