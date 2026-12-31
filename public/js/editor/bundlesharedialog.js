// The box that shares a bundle of your levels: its file, which holds every level, and the ways to
// send it in to the community levels, or what is to be put right before it can be.
import { el } from "../viewer/ui/dom.js";
import { address } from "../viewer/ui/address.js";
import { closeDialog, openDialog } from "../viewer/ui/dialog.js";
import { bundleDocument, bundleName, saveBundle } from "./levelcard.js";
import { bundleFaults } from "./sendcheck.js";
import { bundleIssueFor, bundleMailtoFor } from "./sendlink.js";
import * as drafts from "./drafts.js";

const NOTE =
  "The file holds every level as it is now, so share it again after a change. Anyone who has it can open it from Your levels.";
const SEND_NOTE =
  "Shared under CC BY 4.0, credited to its author. A person checks every level before it appears. Every level must be your own, not an edit of one of the game's levels.";
const ATTACH = "Either button saves the file first. Attach it to the email or the form.";
const FIX = "Fix these before you send it in:";

let ui = null;

/** Save the bundle and open what `addressOf` makes for it, the box staying up to say what to
    attach and `where`. */
function send(addressOf, where) {
  const b = drafts.bundle(ui.id);
  const file = saveBundle(ui.id);
  if (file === null) {
    closeDialog();
    return;
  }
  const url = addressOf({
    title: bundleName(b),
    author: b.author.trim(),
    file,
    address: address(),
  });
  window.open(url, "_blank", "noopener");
  ui.how.textContent = `Saved ${file}. Attach it to ${where}.`;
}

function build() {
  const button = (textContent, title, onclick) =>
    el("button", { type: "button", textContent, title, onclick });
  const x = el("button", {
    className: "x",
    type: "button",
    title: "Close (Esc)",
    textContent: "×",
  });
  x.setAttribute("aria-label", "Close");
  const u = {
    id: 0,
    save: button(
      "save the bundle",
      "Save the bundle, every level of it in order, as one file",
      () => {
        closeDialog();
        saveBundle(u.id);
      },
    ),
    how: el("p", { id: "shareBundleHow" }),
    ways: el(
      "div",
      { className: "row" },
      button(
        "send it in by email",
        "Write an email to the map's makers that carries your grant",
        () => send(bundleMailtoFor, "the email"),
      ),
      button(
        "send it in as a GitHub issue (needs an account)",
        "Open the repository's form for sending a bundle in",
        () => send(bundleIssueFor, "the form"),
      ),
    ),
    fix: el("p", { textContent: FIX }),
    faults: el("ul"),
  };
  u.how.setAttribute("aria-live", "polite");
  const box = el(
    "div",
    { className: "box settings share" },
    x,
    el("h3", { id: "shareBundleTitle", textContent: "Share this bundle" }),
    el("p", { textContent: NOTE }),
    el("div", { className: "row" }, u.save, button("cancel", "", closeDialog)),
    el(
      "section",
      {},
      el("h4", { textContent: "Send it to the community levels" }),
      el("p", { textContent: SEND_NOTE }),
      u.how,
      u.ways,
      u.fix,
      u.faults,
    ),
  );
  u.overlay = el("div", { id: "shareBundle", className: "modal", hidden: true }, box);
  u.overlay.setAttribute("role", "dialog");
  u.overlay.setAttribute("aria-modal", "true");
  u.overlay.setAttribute("aria-labelledby", "shareBundleTitle");
  document.body.append(u.overlay);
  return u;
}

/** Open the box for bundle `id`, `opener` the button that gets the focus back: its save, and under
    it the ways to send it in where nothing is to be put right, else what is. */
export function shareBundle(id, opener) {
  const b = drafts.bundle(id);
  if (!b) return;
  ui ??= build();
  const u = ui;
  u.id = id;
  const faults = bundleFaults(bundleDocument(b));
  u.faults.replaceChildren(...faults.map((textContent) => el("li", { textContent })));
  u.fix.hidden = u.faults.hidden = !faults.length;
  u.how.hidden = u.ways.hidden = faults.length > 0;
  u.how.textContent = ATTACH;
  openDialog(u.overlay, opener);
  u.save.focus();
}
