// Filter buttons on the Guide overview (guide.njk): one type at a time (data-type, "" = all).
// The choice is mirrored in the address (?t=list) and read from it on load.
const root = document.querySelector(".guide");
const buttons = root ? [...root.querySelectorAll("[data-type].fbtn")] : [];

if (buttons.length) {
  const cards = [...root.querySelectorAll(".gcards > li")];
  const wanted = new URLSearchParams(location.search).get("t");
  let type = buttons.some((b) => b.dataset.type === wanted) ? wanted : "";

  function render() {
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.type === type));
    for (const li of cards) li.hidden = Boolean(type) && li.dataset.type !== type;
    history.replaceState(null, "", type ? `?t=${type}` : location.pathname);
  }

  for (const b of buttons) b.addEventListener("click", () => ((type = b.dataset.type), render()));
  render();
}
