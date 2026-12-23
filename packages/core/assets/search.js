// Search window of every page (components/SearchBox.astro): finds pages while the visitor types. Loaded by core.js when the
// window is opened for the first time; only then the search index is fetched (Pagefind, made by astro/search.js after the build).
//
// data-search says where to look (lib/nav.js search): the index of this domain and those of the other domains. An index
// that cannot be reached is left out, the search goes on with the rest.
//
// Order of the results: the page's language, then English, then all other languages; in each, first the rules of a game
// with that name. A page is shown once, in the first language it was found in. On a game's own domain the results of the
// other domains get a box of their own.

const popup = document.querySelector(".searchpop");
const input = popup.querySelector("input");
const hits = popup.querySelector(".searchhits");
const none = popup.querySelector(".searchnone");
const failed = popup.querySelector(".searcherror");
const status = popup.querySelector(".searchstatus");
const { index, others, box, order, languages, texts } = JSON.parse(popup.dataset.search);

/** Results added at a time. */
const STEP = 6;

const element = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

// ---------- The index ----------

const reachable = (url) => fetch(`${url}pagefind-entry.json`).then((response) => response.ok, () => false);

let loading;
let attempt = 0;
/** Pagefind with every index that can be reached. If this domain's own cannot (offline), the next search tries again –
 *  at a new address, as browsers may remember a module that failed to load. */
function load() {
  loading ??= (async () => {
    const pagefind = await import(new URL(`${index}pagefind.js${attempt ? `?${attempt}` : ""}`, location.href));
    const look = { excerptLength: 24, excerptEllipsis: "…" };
    await pagefind.options(look);
    await pagefind.init();
    for (const other of others) {
      if (await reachable(other.index)) await pagefind.mergeIndex(other.index, { ...look, mergeFilter: { site: other.site } });
    }
    return pagefind;
  })().catch((error) => {
    loading = undefined;
    attempt++;
    throw error;
  });
  return loading;
}

/** Letters and digits only, without accents: "Würfel!" → "wurfel". */
const plain = (text) => text.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
const wordsOf = (text) => text.split(/\s+/).map(plain).filter(Boolean);

/** Whether a found word is close enough to a typed one: "karte" for "kartn", "play" for "playing". Pagefind shortens a word
 *  it doesn't know until something fits, down to "sie" for "sieben". */
function isClose(typed, found) {
  let same = 0;
  while (same < typed.length && typed[same] === found[same]) same++;
  return same >= Math.min(4, typed.length * 0.7);
}

function fits(typed, page) {
  const text = page.content.split(/\s+/);
  const found = [...page.locations.map((at) => plain(text[at] ?? "")), ...wordsOf(page.meta.title)];
  return typed.every((word) => found.some((other) => isClose(word, other)));
}

/** The pages of one search, best first, read bit by bit: a common word is on every page. */
async function* read(results, isGood) {
  let poor = 0;
  for (let at = 0; at < results.length && poor < 2; at += STEP) {
    const pages = await Promise.all(results.slice(at, at + STEP).map((result) => result.data()));
    const good = pages.filter(isGood);
    poor = good.length ? 0 : poor + 1;
    yield* good;
  }
}

/** The pages for a term in the order above, each once. */
async function* find(pagefind, term, where) {
  const typed = wordsOf(term);
  const start = typed.join("");
  const names = Object.keys((await pagefind.filters()).game ?? {}).filter((name) => plain(name).startsWith(start));
  const seen = new Set();
  for (const step of [...order.map((lang) => ({ lang })), { not: { any: order.map((lang) => ({ lang })) } }]) {
    const all = [step, ...where];
    const games = names.length ? await pagefind.search(null, { filters: { all: [...all, { any: names.map((game) => ({ game })) }] } }) : { results: [] };
    const pages = await pagefind.search(term, { filters: { all } });
    for (const found of [read(games.results, () => true), read(pages.results, (page) => fits(typed, page))]) {
      for await (const page of found) {
        if (seen.has(page.meta.id)) continue;
        seen.add(page.meta.id);
        yield page;
      }
    }
  }
}

// ---------- The list ----------

/** The text around the term; Pagefind marks it with <mark> and only escapes "<". */
function excerpt(html) {
  return html.split(/<mark>(.*?)<\/mark>/s).map((part, i) => {
    const text = part.replaceAll("&lt;", "<");
    return i % 2 ? element("mark", "", text) : text;
  });
}

/** Address of a page, at the section that mentions the term most often. */
function addressOf(page) {
  const count = new Map();
  for (const word of page.locations) {
    const anchor = page.anchors.findLast((a) => a.location <= word)?.id ?? "";
    count.set(anchor, (count.get(anchor) ?? 0) + 1);
  }
  const [anchor] = [...count].sort((a, b) => b[1] - a[1])[0] ?? [""];
  return anchor ? `${page.url}#${anchor}` : page.url;
}

const base = (code) => code.split("-")[0];
const isForeign = (page) => base(page.filters.lang[0]) !== base(order[0]);

function hit(page) {
  const lang = page.filters.lang[0];
  const title = element("span", "searchtitle", page.meta.title);
  const notes = [];
  const site = !box && others.find((other) => page.url.startsWith(other.index.replace(/pagefind\/$/, "")))?.site;
  if (site) notes.push(element("span", "searchnote", site));
  if (isForeign(page)) notes.push(element("span", "searchnote", languages[lang] ?? lang));
  const link = element("a", "", element("span", "searchline", title, ...notes), element("span", "searchtext", ...excerpt(page.excerpt)));
  link.href = addressOf(page);
  if (isForeign(page)) link.lang = lang;
  return element("li", "", link);
}

/** A list of the first results with "Show more": { group, foreign: starts with a result in another language }, or null. */
async function listOf(pages, heading) {
  let next = await pages.next();
  if (next.done) return null;
  const foreign = isForeign(next.value);
  const group = element("section", heading ? "searchgroup searchbox" : "searchgroup");
  const more = element("button", "searchmore", texts.more);
  more.type = "button";
  if (heading) group.append(element("h2", "searchcap", heading));
  group.append(more);
  let list;
  const add = async () => {
    for (let i = 0; i < STEP && !next.done; i++) {
      // Results in other languages come last, below a line of their own.
      const other = isForeign(next.value);
      if (!list || (other && !list.other)) {
        if (other) more.before(element("h3", "searchcap", texts.langs));
        list = { other, items: element("ul", "") };
        more.before(list.items);
      }
      list.items.append(hit(next.value));
      next = await pages.next();
    }
    more.hidden = next.done;
  };
  await add();
  more.addEventListener("click", async () => {
    const before = group.querySelectorAll("li").length;
    more.disabled = true;
    await add();
    more.disabled = false;
    group.querySelectorAll("li a")[before]?.focus();
  });
  return { group, foreign };
}

// Filters of Pagefind for the two lists: results of the other domains carry their domain as "site".
const elsewhere = { any: others.map(({ site }) => ({ site })) };
const lists = box ? [{ where: [{ not: elsewhere }] }, { where: [elsewhere], heading: texts.box }] : [{ where: [] }];

/** What the window shows: results, "no results", "not available" or (all empty) nothing yet. */
function render({ groups = [], message = null }) {
  popup.classList.remove("is-busy");
  hits.replaceChildren(...groups);
  hits.scrollTop = 0;
  for (const text of [none, failed]) text.hidden = text !== message;
  const count = hits.querySelectorAll("li").length;
  const open = hits.querySelector(".searchmore:not([hidden])") ? "+" : "";
  status.textContent = message?.textContent ?? (count ? texts.count.replace("{n}", count + open) : "");
}

let current = "";

async function search() {
  const term = input.value.trim();
  if (term === current) return;
  current = term;
  if (wordsOf(term).join("").length < 2) return render({});
  popup.classList.add("is-busy");
  let result;
  try {
    const pagefind = await load();
    const found = (await Promise.all(lists.map(({ where, heading }) => listOf(find(pagefind, term, where), heading)))).filter(Boolean);
    // A list in the page's language before one that only has other languages.
    const groups = found.sort((a, b) => a.foreign - b.foreign).map(({ group }) => group);
    result = groups.length ? { groups } : { message: none };
  } catch {
    result = { message: failed };
  }
  // The visitor may have typed on in the meantime.
  if (term !== current) return;
  if (result.message === failed) current = ""; // the same word can be tried again
  render(result);
}

let timer;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(search, 200);
});
popup.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(timer);
  search();
});
// A result can be further down on this very page.
hits.addEventListener("click", (event) => {
  if (event.target.closest("a")) popup.close();
});

// Fetched while the visitor starts typing; if it fails, the search tries again and says so.
load().catch(() => {});
search();
