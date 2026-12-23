// The secret alarm on the pages without the running round (art/alarm.astro): ideas, extras and the other game host. While a
// round with dice goes on somewhere else, a bar at the bottom says so, rings here when the time is up and leads back.
import { alarmOf, audible, ring, saveGame, unlock } from "./lib.js";

const bar = document.getElementById("alarm");
if (bar) watch(bar, ["junk", "backpack"].filter((theme) => theme !== bar.dataset.here));

function watch(bar, themes) {
  let timer = 0;
  document.body.append(bar); // out of the header, so nothing covers it

  const show = (part) => bar.querySelectorAll("p").forEach((p) => (p.hidden = p.dataset.part !== part));

  function check() {
    const theme = themes.find(alarmOf);
    bar.hidden = !theme;
    if (!theme) return clearInterval(timer);
    const game = alarmOf(theme);
    bar.querySelector("a").href = bar.dataset[theme];
    // Browsers only allow sounds after a tap on this page.
    if (Date.now() < game.end) return show(audible() ? "run" : "tap");
    clearInterval(timer);
    saveGame(theme, { ...game, step: "end", roll: null });
    show("rang");
    ring();
  }

  // Also when the browser brings the page back as it was ("back" button).
  window.addEventListener("pageshow", () => {
    clearInterval(timer);
    timer = setInterval(check, 400);
    check();
    if (!bar.hidden) for (const type of ["click", "touchend", "keydown"]) document.addEventListener(type, unlock);
  });
}
