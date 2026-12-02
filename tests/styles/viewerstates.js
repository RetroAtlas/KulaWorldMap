// The interface states of the plain viewer and of the page for a missing path.
import { top } from "../browser/playhelpers.js";
import { keepingContext, unheard } from "../browser/soundhelpers.js";
import {
  LESSON,
  NARROW,
  NOTED,
  PHONE,
  SHORT,
  WIDE,
  click,
  missing,
  on,
  unnamed,
  visible,
} from "./statehelpers.js";

const FITTED = "#corner:not([hidden]) #fitBtn.fitted";
const PLAYING = "#detail:not([hidden]) .sound button.playing";

export const viewerStates = [
  ...on(WIDE, [
    { name: "the map", stands: FITTED },
    {
      name: "Sound effects kept off, the speaker struck through",
      seed: { "kula.display": '{"sound":false}' },
      stands: '#soundBtn[aria-pressed="false"]',
    },
    {
      name: "the map with no Web Audio, the speaker hidden",
      stub: unheard,
      stands: `:root:has(#soundBtn[hidden]) ${FITTED}`,
    },
    {
      name: "the settings with no Web Audio, Sound effects greyed",
      stub: unheard,
      steps: (page) => page.keyboard.press("Shift+s"),
      stands: "#settings:not([hidden]) .check:has(#soundEffects:disabled)",
    },
    {
      name: "a level's note, a kind switched off in the legend",
      link: NOTED,
      steps: (page) => page.locator("#kinds button.kind").first().click(),
      stands: '.app:has(#chipNote:not([hidden])) #kinds .kind[aria-pressed="false"]',
    },
    {
      name: "the sidebar closed",
      steps: (page) => page.keyboard.press("s"),
      stands: '#menuBtn[aria-expanded="false"] .bars',
    },
    {
      name: "the Japanese disc",
      link: "#HAZE/5/45,35/fit/33/d-jp",
      stands: '#release button[data-release="jp"][aria-pressed="true"]',
    },
    {
      name: "a search held to the world",
      async steps(page) {
        await page.fill("#search", "key, level, hiro");
        await page.locator("#scope button").nth(1).click();
      },
      stands: "#found .widen",
    },
    {
      name: "the panel on a switch",
      link: `${LESSON}/14,13,17`,
      stands: "#detail:not([hidden]) .press .lamp.off",
    },
    {
      name: "the panel on a pill, its sound playing",
      link: `${LESSON}/13,20,17`,
      stub: keepingContext,
      async steps(page) {
        await page.locator("#detail .sound button").first().click();
        await visible(page, PLAYING);
        // the mark leaves as the sound ends, and no sound ends in a suspended context
        await page.evaluate(() => window.__context.suspend());
      },
      stands: PLAYING,
    },
    {
      name: "the panel on a key, its sound on its way",
      link: `${LESSON}/21,17,17`,
      // a bank that never answers holds the press on its way
      stub: (page) => page.route("**/sfx/**", () => {}),
      steps: (page) => page.locator("#detail .sound button").first().click(),
      stands: '#detail:not([hidden]) .sound button.busy[aria-busy="true"]',
    },
    {
      name: "the panel on a teleporter beside the level's settings",
      link: `${LESSON}/29,14,17`,
      stands: "#detail:not([hidden]) .goto .at",
    },
    {
      name: "the panel folded on a hazard",
      link: `${LESSON}/16,16,17`,
      steps: (page) => page.click("#detail .fold"),
      stands: "#detail.folded:not([hidden]) h3 .tag",
    },
    {
      name: "the panel on a thing with no name, with Play from here",
      seed: { "kula.display": '{"playfrom":true}' },
      stub: unnamed,
      steps: async (page) => click(page, await top(page, [20, 15, 17])),
      stands: "#detail:not([hidden]):has(.unnamed) .put button",
    },
    {
      name: "the tooltip",
      async steps(page) {
        const point = await top(page, [20, 15, 17]);
        await page.mouse.move(point.x, point.y);
      },
      held: true,
      stands: "#tip:not([hidden])",
    },
    {
      name: "five notices at once",
      async steps(page) {
        // Objects off, then the keys of switches that need what is off, each raising a notice
        for (const key of "omxlnh") await page.keyboard.press(key);
      },
      stands: "#toastStack:has(.toast.show) .toast-more",
    },
    {
      name: "the keys",
      steps: (page) => page.keyboard.press("?"),
      stands: "#help:not([hidden]) section + section dl",
    },
    {
      name: "About",
      steps: (page) => page.click("#aboutBtn"),
      stands: "#help:not([hidden]) .box p a",
    },
    {
      name: "the settings with a key held",
      async steps(page) {
        await page.keyboard.press("Shift+s");
        await page.keyboard.down("c");
      },
      stands: "#settings kbd.held",
    },
    {
      name: "the planner's hint",
      steps: (page) => page.keyboard.press("r"),
      stands: "#course:not([hidden]) #courseStatus.hint",
    },
    {
      name: "a route with a jump refused and Clear armed",
      async steps(page) {
        await page.keyboard.press("r");
        await click(page, await top(page, [17, 15, 17]));
        await page.keyboard.down("Shift");
        await click(page, await top(page, [17, 14, 17]));
        await page.keyboard.up("Shift");
        await page.click("#courseClear");
      },
      stands: ".map:has(#toastStack .toast.show) #courseClear.warn",
    },
    { name: "the page for a missing path", open: missing, stands: "body > .box h1" },
  ]),
  ...on(PHONE, [
    { name: "the map on a phone", stands: FITTED },
    {
      name: "the drawer on a phone",
      steps: (page) => page.tap("#menuBtn"),
      stands: "body.sidebar-open #scrim",
    },
    { name: "a level's note on a phone", link: NOTED, stands: "#chipNote:not([hidden])" },
    {
      name: "the panel on a phone",
      link: `${LESSON}/14,13,17`,
      stands: "#detail:not([hidden]) .press button",
    },
    {
      name: "the planner on a phone",
      steps: (page) => page.keyboard.press("r"),
      stands: "#course:not([hidden]) #courseStatus.hint",
    },
    { name: "the page for a missing path on a phone", open: missing, stands: "body > .box h1" },
  ]),
  ...on(NARROW, [
    {
      name: "a level's note and the planner in a narrow window without touch",
      link: NOTED,
      steps: (page) => page.keyboard.press("r"),
      stands: ".map:has(#chipNote:not([hidden])) #course:not([hidden]) #courseStatus.hint",
    },
  ]),
  ...on(SHORT, [
    { name: "a level's note in a short window", link: NOTED, stands: "#chipNote:not([hidden])" },
    {
      name: "a level's note in a short window with no Web Audio, the speaker hidden",
      link: NOTED,
      stub: unheard,
      stands: ":root:has(#soundBtn[hidden]) #chipNote:not([hidden])",
    },
  ]),
];
