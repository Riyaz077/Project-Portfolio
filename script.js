document.addEventListener("DOMContentLoaded", () => {
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.02 });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("visible"));
  }

  const buttons = [...document.querySelectorAll(".project-filters .filter-btn")];
  const cards = [...document.querySelectorAll(".work-card")];
  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      buttons.forEach((item) => item.classList.toggle("active", item === button));
      cards.forEach((card) => {
        const categories = (card.dataset.category || "").split(/\s+/);
        card.classList.toggle("is-hidden", filter !== "all" && !categories.includes(filter));
      });
    })
  );

  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".site-header .menu-toggle");
  const navLinks = document.querySelector(".site-header .nav-links");
  const links = [...document.querySelectorAll('.site-header .nav-links a[href^="#"]')];

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = navLinks.classList.toggle("open");
      menuToggle.classList.toggle("open", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("click", (e) => {
      if (
        navLinks.classList.contains("open") &&
        !navLinks.contains(e.target) &&
        !menuToggle.contains(e.target)
      ) {
        navLinks.classList.remove("open");
        menuToggle.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Exact scroll positioning right below the sticky header
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      const targetId = link.getAttribute("href");
      const targetEl = targetId ? document.querySelector(targetId) : null;
      if (!targetEl) return;

      e.preventDefault();
      if (navLinks && menuToggle) {
        navLinks.classList.remove("open");
        menuToggle.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      }

      const headerHeight = header ? header.offsetHeight : 60;
      const targetTop = targetEl.getBoundingClientRect().top + window.scrollY - headerHeight - 8;

      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: "smooth"
      });

      links.forEach((item) => item.classList.toggle("active", item === link));
      link.blur();
    });
  });

  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const setActiveNav = () => {
    const headerHeight = header ? header.offsetHeight : 60;
    const atBottom = window.innerHeight + Math.ceil(window.scrollY) >= document.documentElement.scrollHeight - 10;

    if (atBottom && sections.length) {
      const lastId = sections[sections.length - 1].id;
      links.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${lastId}`);
      });
      return;
    }

    const scrollPos = window.scrollY + headerHeight + 30;
    let currentId = sections[0]?.id || "";
    sections.forEach((sec) => {
      if (sec.offsetTop <= scrollPos) currentId = sec.id;
    });

    links.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
    });
  };

  window.addEventListener("scroll", setActiveNav, { passive: true });
  setActiveNav();
});


/* Building in public: latest pushes pulled live from GitHub's public API */
(() => {
  const list = document.getElementById("gh-activity");
  if (!list) return;
  const user = list.dataset.user;
  const KEY = "gh-activity-v1";

  const ago = (iso) => {
    const s = Math.max(1, (Date.now() - new Date(iso)) / 1000);
    const u = [["y", 31536000], ["mo", 2592000], ["w", 604800], ["d", 86400], ["h", 3600], ["m", 60]];
    for (const [l, n] of u) if (s >= n) return `${Math.floor(s / n)}${l} ago`;
    return "just now";
  };

  const render = (items) => {
    if (!items.length) return;
    list.textContent = "";
    items.forEach((it) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = it.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const b = document.createElement("b");
      b.textContent = it.repo;
      const em = document.createElement("em");
      em.textContent = ago(it.when);
      const sp = document.createElement("span");
      sp.textContent = it.message;
      a.append(b, em, sp);
      li.append(a);
      list.append(li);
    });
  };

  try {
    const cached = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (cached && Date.now() - cached.t < 600000) { render(cached.items); return; }
  } catch (e) { /* storage unavailable */ }

  fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=3&type=owner`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((repos) =>
      Promise.all(
        repos.slice(0, 3).map((repo) =>
          fetch(`https://api.github.com/repos/${user}/${repo.name}/commits?per_page=1`)
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => [])
            .then((c) => ({
              repo: repo.name,
              url: repo.html_url,
              when: (c[0] && c[0].commit.author.date) || repo.pushed_at,
              message: ((c[0] && c[0].commit.message) || repo.description || "Updated").split("\n")[0].slice(0, 90),
            }))
        )
      )
    )
    .then((items) => {
      render(items);
      try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), items })); } catch (e) { /* ignore */ }
    })
    .catch(() => { /* keep the static fallback link */ });
})();