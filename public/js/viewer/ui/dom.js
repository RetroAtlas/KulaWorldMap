export const $ = (id) => document.getElementById(id);

const bus = new EventTarget();
export const on = (name, fn) => bus.addEventListener(name, (e) => fn(e.detail));
export const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));

// milliseconds the page is given to idle before what waits on its idle runs whether it has or not
export const IDLE_BY = 2000;

/** Run `fn` once the page is idle, or `by` milliseconds on where that is sooner. */
export const idle = (fn, by = IDLE_BY) =>
  globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: by }) : setTimeout(fn, by);

export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  for (const k of kids.flat()) n.append(k);
  return n;
}

/** Text made safe for the page's markup. */
export const escaped = (text) =>
  text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

/** Whether a key event came from a form field, which keeps the browser's own keys. */
export const typing = (e) =>
  /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "checkbox";

/** Whether the browser marks the focus on `node` as one to show, never in one that has no such
    mark. */
export function focusShown(node) {
  try {
    return node.matches(":focus-visible");
  } catch {
    return false;
  }
}

/** Whether a dialog stands open over the page. */
export const dialogOpen = () => document.querySelector(".modal:not([hidden])") !== null;
