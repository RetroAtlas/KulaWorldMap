// A button that asks to be pressed again within a moment before it acts.
const CONFIRM_MS = 4000;

/** Have `button` ask for a second press before `act` where `asks` says so: its disarm and name. */
export function twice(button, label, title, act, asks = () => true) {
  let armed = 0;
  const rest = () => {
    clearTimeout(armed);
    armed = 0;
    button.textContent = label;
    button.title = title;
    button.classList.remove("warn");
  };
  button.onclick = () => {
    if (!armed && asks()) {
      button.textContent = `${label}?`;
      button.title = `Press again to ${title.charAt(0).toLowerCase()}${title.slice(1)}`;
      button.classList.add("warn");
      armed = setTimeout(rest, CONFIRM_MS);
      return;
    }
    if (armed) rest();
    act();
  };
  return {
    disarm() {
      if (armed) rest();
    },
    name(word, tip) {
      if (word === label && tip === title) return;
      [label, title] = [word, tip];
      rest();
    },
  };
}
