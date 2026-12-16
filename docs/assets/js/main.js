/* NepalRain GEE: site behaviour. Edit CONFIG only. */
const CONFIG = {
  githubUser: "YOUR_GITHUB_USERNAME",   // <- change this
  repo: "nepal-rain-gee",
  branch: "main",
  geeAppUrl: ""                          // paste your published Earth Engine App URL (optional)
};

(function () {
  const base = `https://github.com/${CONFIG.githubUser}/${CONFIG.repo}`;
  const links = {
    repo: base,
    script: "#code",
    profile: `https://github.com/${CONFIG.githubUser}`,
    issues: `${base}/issues`,
    app: CONFIG.geeAppUrl || "#run"
  };

  // Wire data-link anchors
  document.querySelectorAll("[data-link]").forEach(a => {
    const href = links[a.dataset.link];
    if (href) a.setAttribute("href", href);
    if (href && href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
  });
  const appBtn = document.getElementById("app-btn");
  if (appBtn && !CONFIG.geeAppUrl) appBtn.textContent = "How to run";

  // Theme toggle (persisted)
  const root = document.documentElement;
  try { const saved = localStorage.getItem("theme"); if (saved) root.dataset.theme = saved; } catch (e) {}
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const dark = root.dataset.theme === "dark" ||
      (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });

  // Mobile menu
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("nav-links");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));

  // Footer year
  document.getElementById("year").textContent = new Date().getFullYear();

  // Load GEE script into the viewer
  const view = document.querySelector("#code-view code");
  const rawUrl = `https://raw.githubusercontent.com/${CONFIG.githubUser}/${CONFIG.repo}/${CONFIG.branch}/scripts/nepal_precipitation_analysis.js`;
  document.getElementById("raw-link").href = rawUrl;
  const candidates = ["assets/code/nepal_precipitation_analysis.js", "../scripts/nepal_precipitation_analysis.js", rawUrl];
  (async function load() {
    for (const url of candidates) {
      try {
        const r = await fetch(url);
        if (r.ok) { view.textContent = await r.text(); return; }
      } catch (e) { /* try next */ }
    }
    view.textContent = "Could not load the script here. Open the Raw link above or view scripts/nepal_precipitation_analysis.js in the repository.";
  })();

  // Copy button
  const copyBtn = document.getElementById("copy-code");
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(view.textContent);
      copyBtn.textContent = "Copied ✓";
    } catch (e) { copyBtn.textContent = "Select & copy"; }
    setTimeout(() => (copyBtn.textContent = "Copy"), 1800);
  });

  // Scroll reveal
  const items = document.querySelectorAll(".card, .steps li, .stats li, .table-wrap, .note");
  items.forEach(el => el.classList.add("reveal"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    items.forEach(el => io.observe(el));
  } else { items.forEach(el => el.classList.add("in")); }
})();
