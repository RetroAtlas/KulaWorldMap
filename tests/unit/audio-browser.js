/** The presses the module is to listen for, in the order `presses` gives them. */
export const PRESSES = ["click", "keydown", "pointerup", "touchend"];

let walks = 0;

const node = () => new Proxy({ connect() {} }, { get: (t, k) => (t[k] ??= { value: 0 }) });

// What listens on a target as a browser keeps it, a listener once a type and a phase.
function target() {
  const listening = [];
  const at = (type, heard, capture) =>
    listening.findIndex((l) => l.type === type && l.heard === heard && l.capture === capture);
  return {
    listening,
    addEventListener(type, heard, capture = false) {
      if (at(type, heard, capture) < 0) listening.push({ type, heard, capture });
    },
    removeEventListener(type, heard, capture = false) {
      const i = at(type, heard, capture);
      if (i >= 0) listening.splice(i, 1);
    },
    say(type) {
      for (const { heard } of listening.filter((l) => l.type === type)) heard({ type });
    },
  };
}

/** A browser of the test's own and the audio imported afresh, since it makes its context once. */
export async function browser({ under = "AudioContext", born = "suspended" } = {}) {
  const contexts = [];
  const window = target();
  const page = Object.assign(target(), { hidden: false });
  globalThis.addEventListener = window.addEventListener;
  globalThis.removeEventListener = window.removeEventListener;
  globalThis.document = page;
  Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
  performance.now = () => 0;
  class Context {
    state = born;
    destination = node();
    asked = [];
    constructor() {
      contexts.push(this);
    }
    addEventListener(type, heard) {
      this[type] = heard;
    }
    createGain() {
      return node();
    }
    createDynamicsCompressor() {
      return node();
    }
    resume() {
      return this.ask("resume");
    }
    suspend() {
      return this.ask("suspend");
    }
    ask(what) {
      this.asked.push(what);
      return new Promise((_, refuse) => (this.refuse = refuse));
    }
    turn(state) {
      this.state = state;
      this.statechange();
    }
  }
  delete globalThis.AudioContext;
  delete globalThis.webkitAudioContext;
  if (under) globalThis[under] = Context;
  const visible = (shown) => {
    page.hidden = !shown;
    page.say("visibilitychange");
  };
  return {
    audio: await import(`../../public/js/viewer/ui/audio.js?walk=${++walks}`),
    contexts,
    presses: () =>
      window.listening
        .filter((l) => l.capture)
        .map((l) => l.type)
        .sort(),
    press: (type) => window.say(type),
    hide: () => visible(false),
    show: () => visible(true),
    leave: () => window.say("pagehide"),
  };
}
