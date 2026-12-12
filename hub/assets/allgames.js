// Filter buttons on "All games A–Z" (hub/pages/games-a-z.astro). Each game tile's <li> carries its tags
// (data-tags, from game.json via @hostelgames/core gameTags). One category at a time
// (data-cat, "" = all) plus any number of tags (data-tag); a game must match all of them.
// The choice is mirrored in the address (?c=dice&f=two,quick) and read from it on load.
const root = document.querySelector(".az");

if (root) {
  const catButtons = [...root.querySelectorAll("[data-cat]")];
  const tagButtons = [...root.querySelectorAll("[data-tag]")];
  const items = [...root.querySelectorAll(".games > li")];
  const letters = [...root.querySelectorAll(".az-letter")];
  const count = root.querySelector(".fcount");
  const empty = root.querySelector(".fempty");
  const known = (list, value) => list.some((b) => (b.dataset.cat ?? b.dataset.tag) === value);

  const params = new URLSearchParams(location.search);
  let cat = known(catButtons, params.get("c")) ? params.get("c") : "";
  let tags = new Set((params.get("f") ?? "").split(",").filter((tag) => known(tagButtons, tag)));

  function render() {
    for (const b of catButtons) b.setAttribute("aria-pressed", String(b.dataset.cat === cat));
    for (const b of tagButtons) b.setAttribute("aria-pressed", String(tags.has(b.dataset.tag)));
    let shown = 0;
    for (const li of items) {
      const own = li.dataset.tags.split(" ");
      const match = (!cat || own.includes(cat)) && [...tags].every((tag) => own.includes(tag));
      li.hidden = !match;
      if (match) shown++;
    }
    for (const letter of letters) letter.hidden = !letter.querySelector(".games > li:not([hidden])");
    count.textContent = (shown === 1 ? root.dataset.countOne : root.dataset.count).replace("{n}", shown);
    empty.hidden = shown > 0;

    const query = new URLSearchParams();
    if (cat) query.set("c", cat);
    if (tags.size) query.set("f", [...tags].join(","));
    const search = query.toString();
    history.replaceState(null, "", search ? `?${search}` : location.pathname);
  }

  for (const b of catButtons) b.addEventListener("click", () => ((cat = b.dataset.cat), render()));
  for (const b of tagButtons) {
    b.addEventListener("click", () => {
      tags.has(b.dataset.tag) ? tags.delete(b.dataset.tag) : tags.add(b.dataset.tag);
      render();
    });
  }
  root.querySelector(".js-reset").addEventListener("click", () => ((cat = ""), (tags = new Set()), render()));
  render();
}
