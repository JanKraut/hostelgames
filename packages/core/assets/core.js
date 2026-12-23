// @hostelgames/core – loaded on every page of every game. Progressive enhancement:
// everything works without it. Light / dark switch, the menus of the top row ("All games" and
// the language menu: close on outside click or Escape, the language is remembered), consent banner,
// opens the search, page links and the service worker that makes the site work offline.

// ---------- Offline ----------

// sw.js sits at the root of the site, two folders above this script (assets/core/).
// Only pages of a game have one (layouts/Game.astro sets data-offline on <html>); the hub has none,
// so it must not ask for it (404 in the console and in PageSpeed).
if ("serviceWorker" in navigator && document.documentElement.hasAttribute("data-offline")) {
  navigator.serviceWorker.register(new URL("../../sw.js", import.meta.url)).catch(() => {});
}

// ---------- Light / dark switch ----------
// Without a saved choice the page follows the system setting (CSS media query).
// The choice is applied before the page is drawn by the inline script in the layouts (layouts/Game.astro, hub/layouts/Hub.astro).

const root = document.documentElement;
// Colours of the browser bar, taken from the <meta name="theme-color"> tags of the page.
const themeMetas = [...document.querySelectorAll('meta[name="theme-color"]')];
const THEME_LIGHT = themeMetas.find((m) => m.media.includes("light"))?.content ?? "#f4cf71";
const THEME_DARK = themeMetas.find((m) => m.media.includes("dark"))?.content ?? "#171a1f";
const dark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : dark.matches);

function showTheme() {
  // The switch shows the icon of the mode it switches to; it is in data-theme for CSS.
  root.dataset.theme = isDark() ? "dark" : "light";
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.content = isDark() ? THEME_DARK : THEME_LIGHT;
  }
}

// Game pages have two switches: in the top row (wide screens) and in the menu (phones).
const themeSwitches = document.querySelectorAll(".themeswitch");
if (themeSwitches.length) {
  const saved = (() => {
    try {
      return localStorage.getItem("theme");
    } catch {
      return null;
    }
  })();
  if (!saved) {
    delete root.dataset.theme;
    dark.addEventListener("change", () => {
      delete root.dataset.theme;
      showTheme();
    });
  }
  showTheme();
  for (const themeSwitch of themeSwitches) {
    themeSwitch.addEventListener("click", () => {
      const next = isDark() ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {}
      showTheme();
    });
  }
}

// ---------- Menus in the top row: "All games" and the language menu ----------
// Both are <details>, so they work without JavaScript. Here: only one open at a time,
// closed on outside click or Escape. The language menu remembers the chosen language.
// Sections inside a menu (class "nested", e.g. the hub's accordion) are left alone.
// The hub's footer has a second language menu (.hubfoot), handled the same way.

const menus = [...document.querySelectorAll(".sitehead details:not(.nested), .hubfoot details:not(.nested), .secnav-more")];

for (const menu of menus) {
  menu.addEventListener("toggle", () => {
    if (menu.open) for (const other of menus) if (other !== menu) other.open = false;
  });
}

document.addEventListener("click", (event) => {
  for (const menu of menus) if (menu.open && !menu.contains(event.target)) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  for (const menu of menus) {
    if (menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  }
});

for (const langMenu of document.querySelectorAll(".langmenu")) {
  langMenu.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-lang]");
    if (!link) return;
    try {
      localStorage.setItem("lang", link.dataset.lang);
    } catch {}
  });
}

// "Random game": one of the other games (list in data-games); without JavaScript the hub.
for (const link of document.querySelectorAll(".js-random")) {
  link.addEventListener("click", (event) => {
    let games = [];
    try {
      games = JSON.parse(link.dataset.games);
    } catch {}
    if (!games.length) return;
    event.preventDefault();
    location.href = games[Math.floor(Math.random() * games.length)];
  });
}

// ---------- Search ----------
// The window (components/SearchBox.astro) opens at once, so the keyboard of a phone comes up; search.js and the index
// follow. Buttons: the magnifier in the top row and the search in the menu "All games".

const searchPopup = document.querySelector(".searchpop");

if (searchPopup) {
  for (const button of document.querySelectorAll("[data-search-open]")) {
    button.addEventListener("click", () => {
      for (const menu of menus) menu.open = false;
      searchPopup.showModal();
      searchPopup.querySelector("input").select();
      import("./search.js").catch(() => (searchPopup.querySelector(".searcherror").hidden = false));
    });
  }
  searchPopup.querySelector(".searchclose").addEventListener("click", () => searchPopup.close());
  // A click on the dark area around the window closes it; Escape closes it natively.
  searchPopup.addEventListener("click", (event) => {
    if (event.target === searchPopup) searchPopup.close();
  });
}

// ---------- Consent banner ----------
// Only on sites with tracking (components/ConsentBanner.astro). Shown until the visitor
// accepts or declines; the choice is kept for data-days days in localStorage "consent".
// "Accept" loads the tracking (window.hgTracking from TrackingHead.astro). Escape only
// closes the banner for this page, like on mut-im-rucksack.de. A button with
// data-consent-open (components/CookieSettings.astro in the footer) shows the banner again.

const consent = document.querySelector(".consent");

if (consent) {
  const stored = (() => {
    try {
      const choice = JSON.parse(localStorage.getItem("consent"));
      return choice && choice.until > Date.now() ? choice.value : null;
    } catch {
      return null;
    }
  })();

  const close = () => {
    consent.classList.remove("consent-in");
    document.removeEventListener("keydown", onKey);
    setTimeout(() => {
      if (!consent.classList.contains("consent-in")) consent.hidden = true;
    }, 300);
  };
  const onKey = (event) => {
    if (event.key === "Escape") close();
  };
  const show = () => {
    consent.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => consent.classList.add("consent-in")));
    document.addEventListener("keydown", onKey);
  };

  consent.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-consent]");
    if (!button) return;
    const value = button.dataset.consent;
    try {
      localStorage.setItem("consent", JSON.stringify({ value, until: Date.now() + Number(consent.dataset.days) * 864e5 }));
    } catch {}
    if (value === "yes") window.hgTracking?.();
    close();
  });
  for (const button of document.querySelectorAll("[data-consent-open]")) button.addEventListener("click", show);
  if (!stored) show();
}

// ---------- Section bar ----------
// The bar is one line. Links that don't fit move into the "More" menu at its end, in the same
// order; if everything fits, there is no menu. The section on screen is marked (aria-current).

for (const nav of document.querySelectorAll(".secnav")) {
  const bar = nav.querySelector(".secnav-bar");
  const more = nav.querySelector(".secnav-more");
  const list = more.querySelector("ul");
  const items = [...bar.children];

  const fit = () => {
    more.open = false;
    bar.append(...items);
    more.hidden = true;
    if (bar.scrollWidth <= bar.clientWidth) return;
    more.hidden = false;
    while (bar.children.length > 1 && bar.scrollWidth > bar.clientWidth) list.prepend(bar.lastElementChild);
  };
  fit();
  let width = nav.clientWidth;
  window.addEventListener("resize", () => {
    if (nav.clientWidth === width) return;
    width = nav.clientWidth;
    fit();
  });
  // The web font makes the links wider once it has loaded.
  document.fonts?.ready.then(fit);

  list.addEventListener("click", (event) => {
    if (event.target.closest("a")) more.open = false;
  });

  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
  let waiting = false;
  const mark = () => {
    waiting = false;
    // The last section that has reached the bar; before the first one, the first.
    const line = nav.getBoundingClientRect().bottom + 24;
    let current = sections.findIndex((s) => s?.offsetParent);
    sections.forEach((s, i) => {
      if (s?.offsetParent && s.getBoundingClientRect().top <= line) current = i;
    });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  const later = () => {
    if (!waiting) requestAnimationFrame(mark);
    waiting = true;
  };
  mark();
  window.addEventListener("scroll", later, { passive: true });
  window.addEventListener("resize", later);
}

// ---------- Page links (header of a game) ----------
// If the links don't fit (narrow phone, many pages), the bar scrolls sideways;
// show the current tab without moving the page itself. Again whenever the tab changes
// size, e.g. once the web font has loaded and made the tabs wider.

const tabBar = document.querySelector(".pagetabs ul");
const currentTab = tabBar?.querySelector("[aria-current=page]");

function showCurrentTab() {
  if (tabBar.scrollWidth <= tabBar.clientWidth) return;
  // Centre the tab in the bar; the browser stops at either end. Measured on screen,
  // so it works the same for right-to-left languages.
  const bar = tabBar.getBoundingClientRect();
  const tab = currentTab.getBoundingClientRect();
  tabBar.scrollLeft += tab.left + tab.width / 2 - (bar.left + bar.width / 2);
}

if (tabBar && currentTab) {
  showCurrentTab();
  if ("ResizeObserver" in window) new ResizeObserver(showCurrentTab).observe(currentTab, { box: "border-box" });
  else document.fonts?.ready.then(showCurrentTab);
}
