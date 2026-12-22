// Filter toolbar of the list pages (hub/components/GameFilter.astro). Each game tile's <li> carries its tags
// (data-tags, from game.json via @hostelgames/core gameTags). Search (name and tagline), one category at a time
// ("" = all) plus any number of tags; a game must match all of them. Sort: "az" keeps the built order; "short" /
// "long" order the tiles by their rank (data-short / data-long), on "All games A–Z" in one list without letters
// (.az-sorted). The choice is mirrored in the address (?c=dice&f=two,quick&s=short) as far as it differs from
// what the page has chosen itself (data-cat / data-tags), and read from it on load.
const root = document.querySelector(".gfilter");

if (root) {
  const catButtons = [...root.querySelectorAll("button[data-cat]")];
  const tagBoxes = [...root.querySelectorAll("input[data-tag]")];
  const sortRadios = [...root.querySelectorAll("input[data-sort]")];
  const chips = [...root.querySelectorAll("[data-chip]")];
  const search = root.querySelector(".fsearch-input");
  const items = [...root.querySelectorAll(".games > li")];
  const homes = new Map(items.map((li) => [li, li.parentElement]));
  const sorted = root.querySelector(".az-sorted");
  const letters = [...root.querySelectorAll(".az-letter")];
  const count = root.querySelector(".fcount");
  const empty = root.querySelector(".fempty");
  const badge = root.querySelector(".fbadge");

  const plain = (text) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  const texts = new Map(items.map((li) => [li, plain([...li.querySelectorAll(".game-name, .game-tagline")].map((el) => el.textContent).join(" "))]));

  const preset = { cat: root.dataset.cat, tags: root.dataset.tags };
  const knownCat = (value) => catButtons.some((b) => b.dataset.cat === value);
  const knownTag = (value) => tagBoxes.some((b) => b.dataset.tag === value);
  const params = new URLSearchParams(location.search);
  let cat = params.has("c") && knownCat(params.get("c")) ? params.get("c") : preset.cat;
  let tags = new Set((params.get("f") ?? preset.tags).split(",").filter(knownTag));
  let sort = ["short", "long"].includes(params.get("s")) ? params.get("s") : "az";

  // Order of the tiles: as built (A–Z) or by playing time; on A–Z back into the letters or into the one list
  function arrange() {
    const order = sort === "az" ? items : [...items].sort((a, b) => a.dataset[sort] - b.dataset[sort]);
    for (const li of order) (sort === "az" || !sorted ? homes.get(li) : sorted).append(li);
  }

  function render() {
    const words = plain(search.value);
    const found = items.filter((li) => texts.get(li).includes(words) && [...tags].every((tag) => li.dataset.tags.split(" ").includes(tag)));
    const inCat = (li, key) => !key || li.dataset.tags.split(" ").includes(key);
    let shown = 0;
    for (const li of items) {
      const match = found.includes(li) && inCat(li, cat);
      li.hidden = !match;
      if (match) shown++;
    }
    for (const b of catButtons) {
      b.setAttribute("aria-pressed", String(b.dataset.cat === cat));
      b.querySelector("small").textContent = found.filter((li) => inCat(li, b.dataset.cat)).length;
    }
    for (const box of tagBoxes) box.checked = tags.has(box.dataset.tag);
    for (const radio of sortRadios) radio.checked = radio.dataset.sort === sort;
    for (const chip of chips) chip.hidden = !tags.has(chip.dataset.chip);
    root.querySelector(".fchips").hidden = !tags.size;
    badge.textContent = tags.size;
    badge.hidden = !tags.size;
    for (const letter of letters) letter.hidden = sort !== "az" || !letter.querySelector(".games > li:not([hidden])");
    if (sorted) sorted.hidden = sort === "az" || !shown;
    count.textContent = (shown === 1 ? root.dataset.countOne : root.dataset.count).replace("{n}", shown);
    empty.hidden = shown > 0;
    // Nothing chosen and still nothing there: the page is empty, not the choice too narrow
    empty.querySelector("p").textContent = words || cat || tags.size > 1 ? root.dataset.noMatch : root.dataset.empty;

    const query = new URLSearchParams();
    if (cat !== preset.cat) query.set("c", cat);
    if ([...tags].join(",") !== preset.tags) query.set("f", [...tags].join(","));
    if (sort !== "az") query.set("s", sort);
    const address = query.toString();
    history.replaceState(null, "", address ? `?${address}` : location.pathname);
  }

  // Panels of "Sort" and "Filter": one open at a time; closed by a click outside, Escape or leaving with Tab
  const pops = [...root.querySelectorAll(".fpop")];
  const toggle = (pop, open) => {
    pop.querySelector(".fpop-btn").setAttribute("aria-expanded", String(open));
    pop.querySelector(".fpanel").hidden = !open;
  };
  const isOpen = (pop) => !pop.querySelector(".fpanel").hidden;
  for (const pop of pops) {
    pop.querySelector(".fpop-btn").addEventListener("click", () => {
      const open = !isOpen(pop);
      for (const other of pops) toggle(other, other === pop && open);
    });
    pop.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !isOpen(pop)) return;
      toggle(pop, false);
      pop.querySelector(".fpop-btn").focus();
    });
    pop.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !pop.contains(event.relatedTarget)) toggle(pop, false);
    });
  }
  document.addEventListener("pointerdown", (event) => {
    for (const pop of pops) if (!pop.contains(event.target)) toggle(pop, false);
  });

  search.addEventListener("input", render);
  for (const b of catButtons) b.addEventListener("click", () => ((cat = b.dataset.cat), render()));
  for (const box of tagBoxes) {
    box.addEventListener("change", () => {
      box.checked ? tags.add(box.dataset.tag) : tags.delete(box.dataset.tag);
      render();
    });
  }
  for (const radio of sortRadios) {
    radio.addEventListener("change", () => ((sort = radio.dataset.sort), arrange(), render()));
    // A click with the mouse or a finger also closes the panel (arrow keys keep it open)
    radio.closest("label").addEventListener("click", (event) => event.detail && toggle(radio.closest(".fpop"), false));
  }
  for (const chip of chips) chip.addEventListener("click", () => (tags.delete(chip.dataset.chip), render()));
  for (const b of root.querySelectorAll(".js-reset")) {
    b.addEventListener("click", () => ((cat = ""), (tags = new Set()), (search.value = ""), render()));
  }
  arrange();
  render();
}
