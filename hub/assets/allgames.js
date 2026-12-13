// Filter buttons on "All games A–Z" (hub/pages/games-a-z.astro). Each game tile's <li> carries its tags
// (data-tags, from game.json via @hostelgames/core gameTags). One category at a time
// (data-cat, "" = all) plus any number of tags (data-tag); a game must match all of them.
// Sort buttons (data-sort): "az" keeps the letters; "short" / "long" move the tiles into one list without
// letters (.az-sorted), in the order of their rank (data-short / data-long, hub/lib/view.js gamesAZ).
// The choice is mirrored in the address (?c=dice&f=two,quick&s=short) and read from it on load.
const root = document.querySelector(".az");

if (root) {
  const catButtons = [...root.querySelectorAll("[data-cat]")];
  const tagButtons = [...root.querySelectorAll("[data-tag]")];
  const sortButtons = [...root.querySelectorAll("[data-sort]")];
  const items = [...root.querySelectorAll(".az-letter .games > li")];
  const homes = new Map(items.map((li) => [li, li.parentElement]));
  const sorted = root.querySelector(".az-sorted");
  const letters = [...root.querySelectorAll(".az-letter")];
  const count = root.querySelector(".fcount");
  const empty = root.querySelector(".fempty");
  const known = (list, value) => list.some((b) => (b.dataset.cat ?? b.dataset.tag) === value);

  const params = new URLSearchParams(location.search);
  let cat = known(catButtons, params.get("c")) ? params.get("c") : "";
  let tags = new Set((params.get("f") ?? "").split(",").filter((tag) => known(tagButtons, tag)));
  let sort = ["short", "long"].includes(params.get("s")) ? params.get("s") : "az";

  // Move the tiles: back to their letter (in A–Z order, as built) or into the one sorted list
  function arrange() {
    if (sort === "az") for (const li of items) homes.get(li).append(li);
    else for (const li of [...items].sort((a, b) => a.dataset[sort] - b.dataset[sort])) sorted.append(li);
  }

  function render() {
    for (const b of catButtons) b.setAttribute("aria-pressed", String(b.dataset.cat === cat));
    for (const b of tagButtons) b.setAttribute("aria-pressed", String(tags.has(b.dataset.tag)));
    for (const b of sortButtons) b.setAttribute("aria-pressed", String(b.dataset.sort === sort));
    let shown = 0;
    for (const li of items) {
      const own = li.dataset.tags.split(" ");
      const match = (!cat || own.includes(cat)) && [...tags].every((tag) => own.includes(tag));
      li.hidden = !match;
      if (match) shown++;
    }
    for (const letter of letters) letter.hidden = sort !== "az" || !letter.querySelector(".games > li:not([hidden])");
    sorted.hidden = sort === "az" || !shown;
    count.textContent = (shown === 1 ? root.dataset.countOne : root.dataset.count).replace("{n}", shown);
    empty.hidden = shown > 0;

    const query = new URLSearchParams();
    if (cat) query.set("c", cat);
    if (tags.size) query.set("f", [...tags].join(","));
    if (sort !== "az") query.set("s", sort);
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
  for (const b of sortButtons) b.addEventListener("click", () => ((sort = b.dataset.sort), arrange(), render()));
  root.querySelector(".js-reset").addEventListener("click", () => ((cat = ""), (tags = new Set()), render()));
  arrange();
  render();
}
