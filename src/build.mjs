import { framerCases } from "./framer-cases.mjs";
import steadfast from "./steadfast-case.mjs";
import customerlabs from "./customerlabs-case.mjs";
import { writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  site, profile, projects, experience, skills, education, companies,
  heroCopy, proof, strengths, featured, built, testimonials, recommendationsUrl, designWork, briefs,
} from "./data.mjs";

// Steadfast is written by hand in its own file rather than in the generated Framer export.
framerCases.steadfast = steadfast;
framerCases.customerlabs = customerlabs;

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const STATIC = ROOT + "static/";
const OUT = ROOT + "dist/";

const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Headlines: *asterisks* mark the phrase set in the accent colour (an <em>, styled upright).
const rich = (s) => esc(s).replace(/\*(.+?)\*/g, "<em>$1</em>");
const plain = (s) => String(s ?? "").replace(/\*/g, "");
// Cards and case-page headers use the 1200px JPEG copies in static/work/covers (made with sips from the originals).
const thumb = (file) => `covers/${String(file).replace(/\.\w+$/, ".jpg")}`;
// WebP copies at several widths, made by scripts/images.mjs and listed in static/img.json
// as { "work/x/01.jpg": [800, 1200, 1600] }. The originals stay for og:image and "Open full size".
const webp = existsSync(STATIC + "img.json") ? JSON.parse(readFileSync(STATIC + "img.json", "utf8")) : {};
// Image files can change under the same name (a poster edited, a variant remade) while browsers keep the old copy for a
// day, so every image URL carries a short hash of the file's content: edit the file and the URL changes with it.
const hashes = new Map();
const ver = (rel) => {
  if (!hashes.has(rel)) hashes.set(rel, existsSync(STATIC + rel) ? createHash("md5").update(readFileSync(STATIC + rel)).digest("hex").slice(0, 8) : "");
  return hashes.get(rel);
};
const withVer = (rel) => (ver(rel) ? `${rel}?v=${ver(rel)}` : rel);
const pic = (r, src, sizes) => {
  const ws = webp[src];
  if (!ws) return `src="${r}${esc(withVer(src))}"`;
  const at = (w) => { const f = String(src).replace(/\.\w+$/, `-${w}.webp`); return `${r}${esc(withVer(f))}`; };
  return `src="${at(ws.at(-1))}" srcset="${ws.map((w) => `${at(w)} ${w}w`).join(", ")}" sizes="${sizes}"`;
};
const WIDE = "(max-width:1240px) 100vw, 1180px";
// the posters fanned out on the "Visual design" banner, in this order
const VD_COVER = ["work/visual/srm-womens-day-workshop.webp", "work/visual/srm-ideathon-launch.webp", "work/visual/sporfy-giveaway.webp", "work/visual/cyberdine-upsell.webp", "work/visual/srm-artwork-contest.webp"];
// Krona One and Inter are Google Fonts' own files (latin and latin-ext only), declared here rather than
// through the fonts.googleapis.com stylesheet: that stylesheet blocked rendering and the browser found the
// font files only after loading it. The latin files are preloaded; Inter is one variable file for 400 to 700.
const GF = "https://fonts.gstatic.com/s/";
const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const LATIN_EXT = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF";
const FONTS = [
  ["Inter", "400 700", "inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2", "inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa25L7W0Q5n-wU.woff2"],
  ["Krona One", "400", "kronaone/v15/jAnEgHdjHcjgfIb1ZcUyNoWg_8a0Ww.woff2", "kronaone/v15/jAnEgHdjHcjgfIb1ZcUyOIWg_8a0Wy2V.woff2"],
];
const fontFace = FONTS.map(([family, weight, latin, ext]) => [[ext, LATIN_EXT], [latin, LATIN]]
  .map(([file, range]) => `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url(${GF + file}) format("woff2");unicode-range:${range}}`).join("")).join("")
  // Poppins is Steadfast's typeface; the Steadfast case page is set in it
  + [[400, "pxiEyp8kv8JHgFVrJJfecnFHGPc"], [500, "pxiByp8kv8JHgFVrLGT9Z1xlFd2JQEk"], [600, "pxiByp8kv8JHgFVrLEj6Z1xlFd2JQEk"]]
    .map(([w, f]) => `@font-face{font-family:"Poppins";font-style:normal;font-weight:${w};font-display:swap;src:url(${GF}poppins/v24/${f}.woff2) format("woff2");unicode-range:${LATIN}}`).join("");
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const hasResume = existsSync(new URL("../static/resume.pdf", import.meta.url));
// Content hashes on CSS and JS links, so browsers fetch the new files after every change.
const v = (file) => createHash("sha1").update(readFileSync(STATIC + file)).digest("hex").slice(0, 8);
// the stylesheet is pruned against the pages, so its version also follows the page sources
const cssV = createHash("sha1").update(["styles.css", "brief.css", "main.js"].map((f) => readFileSync(STATIC + f, "utf8")).join("") + readdirSync(new URL(".", import.meta.url)).filter((f) => /\.(mjs|html)$/.test(f)).map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("")).digest("hex").slice(0, 8), jsV = v("main.js");
const linkedin = profile.links.find((l) => l.label === "LinkedIn").href;
const behance = profile.links.find((l) => l.label === "Behance").href;
const behanceProfile = profile.links.find((l) => l.label === "Behance profile").href;
// Behance's mark: a rounded square with the "Bē" letters, in the current colour
const behanceIcon = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0" y="0" width="24" height="24" rx="6" fill="#1769FF"/><text x="12" y="16.6" text-anchor="middle" font-family="Poppins,system-ui,sans-serif" font-size="11.5" font-weight="700" fill="#fff">Bē</text></svg>`;
// The résumé is published under the name a visitor's download should get. Hosts such as Vercel send
// Content-Disposition with the file's own name, which browsers prefer over the download attribute.
const resumeFile = "Kavuthamraj_Resume_UI_UX_Product_Designer.pdf";
const resumeLink = (r, cls, label) => (hasResume ? `<a class="${cls}" href="${r}${resumeFile}" download="${resumeFile}">${label}</a>` : "");
const mailto = `mailto:${esc(profile.email)}?subject=${encodeURIComponent("Product design role")}`;
// Section labels read like Figma frame names: number, then name.
const frame = (n, label) => `<p class="frame"><span>${n}</span> ${esc(label)}</p>`;
const newTab = `<span class="sr"> (opens in new tab)</span>`;

// Canonical origin for every absolute URL the site prints. SITE_URL (set on Vercel once the custom domain is live)
// wins; until then the Vercel production URL is canonical, so search engines never meet the parked domain.
const SITE = (process.env.SITE_URL || site.live).replace(/\/+$/, "");
const abs = (p) => SITE + (p.startsWith("/") ? p : `/${p}`);
const metaIf = (name, content) => (content ? `<meta name="${name}" content="${esc(content)}">\n` : "");
const ldTag = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

const head = ({ title, desc, path = "/", image = "og-image.jpg", imageAlt = "", imageSize = null, type = "website", noindex = false, ld = null, preload = [] }) => {
  const r = path.startsWith("/work/") ? "../" : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? `<meta name="robots" content="noindex">` : `<meta name="robots" content="index,follow,max-image-preview:large">\n<link rel="canonical" href="${abs(path)}">`}
<meta name="author" content="${esc(profile.brand)}">
${metaIf("google-site-verification", site.verify.google)}${metaIf("msvalidate.01", site.verify.bing)}<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(profile.brand)}, Product Design Portfolio"><meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(image)}${image === "og-image.jpg" ? `?v=${v("og-image.jpg")}` : ""}">${imageSize ? `<meta property="og:image:width" content="${imageSize[0]}"><meta property="og:image:height" content="${imageSize[1]}">` : ""}<meta property="og:image:alt" content="${esc(imageAlt || title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${abs(image)}${image === "og-image.jpg" ? `?v=${v("og-image.jpg")}` : ""}">
${ld ? ldTag(ld) + "\n" : ""}<meta name="theme-color" content="#f3efe8">
<link rel="icon" href="${r}favicon.ico" sizes="48x48">
<link rel="icon" href="${r}favicon-96.png" type="image/png" sizes="96x96">
<link rel="icon" href="${r}favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="${r}apple-touch-icon.png">
<link rel="manifest" href="${r}site.webmanifest">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${[...FONTS.map(([, , latin]) => GF + latin), ...preload].map((u) => `<link rel="preload" href="${u}" as="font" type="font/woff2" crossorigin>`).join("\n")}
<style>${fontFace}</style>
<link rel="stylesheet" href="${r}styles.css?v=${cssV}">
<script>document.documentElement.classList.add("js")</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="you-cursor" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M1.5 1.5l5 12.5 2-5.4 5.5-2z" fill="currentColor" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg><i class="beam"></i><b>You</b></div>`;
};

const header = (r) => `<header class="top" id="top">
  <div class="top-in">
    <a class="brand" href="${r}index.html" aria-label="${esc(profile.name)}, home"><b>${esc(profile.short)}</b><span>${esc(profile.role)}</span></a>
    <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav class="nav" id="nav" aria-label="Main">${[["Work", "#work"], ["How I work", "#approach"], ["Experience", "#experience"], ["About", "#about"]]
      .map(([t, h]) => `<a href="${r}index.html${h}">${t}</a>`)
      .join("")}<a class="nav-m" href="${r}index.html#contact">Contact</a>${resumeLink(r, "nav-m", "Resume (PDF)")}</nav>
    <div class="top-act">${resumeLink(r, "btn ghost", "Resume")}
      <div class="talk">
        <button class="btn solid talk-btn" type="button" aria-expanded="false" aria-controls="talk-pop">Let's talk<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="talk-pop" id="talk-pop" hidden>
          <a class="talk-row" href="${mailto}"><b>Email me</b><span>Opens your mail app, subject filled in</span><i aria-hidden="true">→</i></a>
          <button class="talk-row copy-mail" type="button" data-copy="${esc(profile.email)}"><b>Copy email address</b><span>${esc(profile.email)}</span><i aria-hidden="true">⧉</i></button>
          <a class="talk-row" href="${linkedin}" target="_blank" rel="noopener"><b>Message on LinkedIn</b><span>Connect or send a message</span><i aria-hidden="true">↗</i>${newTab}</a>
          <span class="sr copy-status" role="status" aria-live="polite"></span>
        </div>
      </div>
    </div>
  </div>
</header>`;

// Footer: the closing frame. Status and local time, two link columns, then the wordmark whose letters
// select like Figma layers on hover (main.js adds the size tag).
const footLink = (href, text, icon = "→", ext = false) =>
  `<li><a class="foot-link" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}><span>${text}</span><i aria-hidden="true">${icon}</i>${ext ? newTab : ""}</a></li>`;
const footer = (r) => `<footer class="foot">
  <div class="wrap foot-grid">
    <div class="foot-id">
      <p class="foot-name">${esc(profile.name)}</p>
      <p class="foot-role">${esc(profile.role)}</p>
      <p class="foot-status"><i aria-hidden="true"></i>${esc(profile.availability)}</p>
      <p class="foot-clock"><span>Local time in Tiruppur, India</span> <time class="foot-time">IST</time></p>
    </div>
    <nav class="foot-col" aria-label="Footer">
      <p class="label">Explore</p>
      <ul>${[["Work", "#work"], ["How I work", "#approach"], ["Experience", "#experience"], ["About", "#about"], ["Testimonials", "#testimonials"]].map(([t, h]) => footLink(`${r}index.html${h}`, t)).join("")}</ul>
    </nav>
    <div class="foot-col">
      <p class="label">Connect</p>
      <ul>
        ${footLink(mailto, "Email", "→")}
        ${footLink(linkedin, "LinkedIn", "↗", true)}
        ${footLink(behance, esc(profile.links.find((l) => l.label === "Behance").text), "↗", true)}
        ${hasResume ? `<li><a class="foot-link" href="${r}${resumeFile}" download="${resumeFile}"><span>Resume (PDF)</span><i aria-hidden="true">↓</i></a></li>` : ""}
      </ul>
    </div>
  </div>
  <p class="foot-mark disp" aria-hidden="true">${[..."UX BY RAJ"].map((ch, i) => (ch === " " ? `<span class="sp"> </span>` : `<span style="--i:${i}">${ch}</span>`)).join("")}</p>
  <div class="wrap foot-bar">
    <span>© ${new Date().getFullYear()} ${esc(profile.name)}</span>
    <span>Designed in Figma, coded as a static site.</span>
    <a class="sn-ic" href="${behanceProfile}" target="_blank" rel="noopener" aria-label="Behance profile, opens in a new tab">${behanceIcon}${newTab}</a>
    <a class="foot-top" href="#top" aria-label="Back to top"><span aria-hidden="true">↑</span></a>
  </div>
</footer>
<script src="${r}main.js?v=${jsV}" defer></script>
<script type="speculationrules">{"prerender":[{"where":{"href_matches":"/work/*"},"eagerness":"moderate"}]}</script>
</body>
</html>`;

// Titan card: the spinner and the skeleton load side by side on a loop, so the idea lands before anyone
// opens the case. Bars only, no real data; the case page keeps the real before/after slide.
const ldPane = (after) => {
  const rows = Array.from({ length: 7 }, (_, i) =>
    `<span class="ld-row" style="--r:${i}">${[0, 1, 2, 3, 4].map((j) => `<i style="--w:${55 + ((i * 17 + j * 29) % 40)}%"></i>`).join("")}</span>`).join("");
  return `<div class="ld-pane${after ? " is-after" : ""}">
      <p class="ld-cap"><b>${after ? "After" : "Before"}</b><span>${after ? "structure instantly, page stays live" : "full-page loader locks everything"}</span></p>
      <div class="ld-win"><span class="ld-dots"><i></i><i></i><i></i></span>
        <div class="ld-app"><span class="ld-side"><i></i><i></i><i></i><i></i><i></i></span>
          <div class="ld-main"><span class="ld-tool"><i class="ld-filter">Filters</i><i>Columns</i><i>Export</i></span><span class="ld-head"><i></i><i></i><i></i><i></i><i></i></span><span class="ld-rows">${rows}</span></div>
          ${after ? "" : `<span class="ld-veil"><i class="ld-spin"></i></span>`}
          <svg class="ld-cur" viewBox="0 0 16 16"><path d="M1.5 1.5l5 12.5 2-5.4 5.5-2z" fill="currentColor" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg>
        </div>
      </div>
    </div>`;
};
const loadingDemo = (v) => `<div class="ld" role="img" aria-label="${esc(v.alt)}">${ldPane(false)}${ldPane(true)}
    <p class="ld-time"><span>Same request, same wait</span><i></i><b>Data in</b></p>
  </div>`;

// Animated card banners, built in code like the Titan loading demo. They play while on screen (main.js adds .play),
// and show their finished state without it (reduced motion). Decorative: the card's text carries the story.
const sfBanner = (v) => `<div class="ab ab-sf" role="img" aria-label="${esc(v.label || v.alt)}">
    <div class="sfx">
      <p class="sfx-bar"><em><i></i><i></i><i></i></em><span>app.steadfast.ai/vortex/leads</span></p>
      <div class="sfx-app">
        <nav class="sfx-side">
          <b class="sfx-logo">STEAD<i>FAST</i></b>
          ${[["target", "Vortex", "Leads"], ["layers", "Axiom", "Requirements"], ["chart", "Prism", "Estimates"], ["flow", "Turing", "Build"], ["activity", "Cadence", "Sprints"]].map(([ic, n, x], k) => `<p class="${k ? "" : "on"}">${ico(ic)}<span><b>${n}</b>${x}</span></p>`).join("")}
          <p class="sfx-me"><i>B</i><span><b>Bonnie</b>Delivery lead</span></p>
        </nav>
        <div class="sfx-main">
          <div class="sfx-head"><p><b>Leads</b><span>Vortex · This quarter</span></p><i class="sfx-search">${ico("search")}Search leads</i><i class="sfx-add">+ Add lead</i></div>
          <div class="sfx-kpis">
            <p><span>Total leads</span><b class="sfx-n" style="--n0:127;--n1:128"></b></p>
            <p><span>Avg. AI score</span><b>71%</b></p>
            <p><span>Pipeline</span><b>4.8M</b></p>
            <p class="is-warn"><span>Needs a human</span><b class="sfx-n" style="--n0:0;--n1:1;--s:74"></b></p>
          </div>
          <div class="sfx-table">
            <p class="sfx-th"><span>Client</span><span>Vertical</span><span>Deal size</span><span>Stage</span><span>AI winning score</span></p>
            <p class="sfx-tr is-new"><span style="--s:50"><i class="sfx-av" style="--c:#605BFF">N</i>Northwind Pay<em>AI</em></span><span style="--s:53">Fintech</span><span style="--s:56">1.5M</span><span style="--s:59"><i class="sfx-st">Qualified</i></span><span class="sfx-sc" style="--v:90;--s:68"><i><em></em></i><b></b></span></p>
            ${[["Bluepeak Health", "#12B76A", "Healthcare", "820K", "Proposal", 76], ["Orbit Logistics", "#F79009", "Logistics", "1.1M", "Discovery", 64], ["Lumen Learning", "#2E90FA", "Edtech", "460K", "Negotiation", 81], ["Acme Retail", "#EE46BC", "Retail", "300K", "Discovery", 48]].map(([n, c, ve, d, st, sc]) => `<p class="sfx-tr"><span><i class="sfx-av" style="--c:${c}">${n[0]}</i>${n}</span><span>${ve}</span><span>${d}</span><span><i class="sfx-st">${st}</i></span><span class="sfx-sc" style="--v:${sc}"><i><em></em></i><b>${sc}%</b></span></p>`).join("")}
          </div>
        </div>
        <aside class="sfx-ai">
          <p class="sfx-ai-h">${ico("spark")}<b>Smart AI</b><span>Add lead</span></p>
          <p class="sfx-k">Prompt</p>
          <p class="sfx-prompt">${"RFP from Northwind Pay: payments app, 1.5M. Contact Priya Raman.".split(" ").map((w, k) => `<i style="--s:${10 + k}">${w}</i>`).join(" ")}</p>
          <p class="sfx-file"><i></i>northwind-rfp.pdf</p>
          <div class="sfx-prog"><p><span>Reading the RFP</span><b></b></p><i><em></em></i></div>
          <p class="sfx-done">${ico("check")}Lead created, 4 fields filled</p>
        </aside>
      </div>
    </div>
    <p class="sfx-toast"><i>!</i><span><b>1 task needs a human</b>Assigned to Bonnie · Pending review</span></p>
  </div>`;
const trackerBanner = (v) => `<div class="ab ab-st" role="img" aria-label="${esc(v.alt)}">
    <div class="stb-phone"><div class="stb-screen">
      <p class="stb-top"><b>Sporfy Tracker</b><span>Today · Academy</span></p>
      <div class="stb-card"><p><span>Attendance</span><b>42 / 45</b></p><ol class="stb-dots">${Array.from({ length: 15 }, (_, k) => `<li${[3, 9, 13].includes(k) ? ' class="x"' : ""} style="--s:${4 + k * 2}"></li>`).join("")}</ol></div>
      <div class="stb-card"><p><span>Fees collected</span><b>₹1.2L</b></p><i class="stb-bar" style="--s:34;--d:16;--w:.82"><em></em></i></div>
      <div class="stb-card"><p><span>Payroll · 18 staff</span><b class="stb-ok">Processed</b></p><i class="stb-bar is-pay" style="--s:50;--d:14;--w:1"><em></em></i></div>
      <div class="stb-card"><p><span>Slots &amp; lockers</span><b>9 booked</b></p><ol class="stb-slots">${Array.from({ length: 12 }, (_, k) => `<li${[0, 3, 6].includes(k) ? "" : ' class="on"'} style="--s:${68 + k * 1.5}"></li>`).join("")}</ol></div>
    </div></div>
    <p class="stb-chip c1"><i></i>+3 check-ins</p>
    <p class="stb-chip c2"><i></i>Payroll run</p>
    <p class="stb-chip c3"><i></i>Locker 12 booked</p>
  </div>`;

// Cyberdine from its real screens: the table's welcome screen, the diner's phone (live menu, dishes, awaiting
// confirmation, order completed), the staff app's table view, and the printed kitchen ticket and bill. Motion stays small.
const cyberdineBanner = (v, r = "") => {
  const L = "work/cyberdine-live/";
  const im = (f, w, h, cls, alt = "", sizes = "300px") => `<img class="${cls}" ${pic(r, L + f, sizes)} width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async">`;
  return `<div class="ab ab-cd" role="img" aria-label="${esc(v.label || v.alt)}">
    <figure class="cdl-phone is-back"><div class="cdl-screen">${im("diner-welcome.png", 375, 813, "")}</div></figure>
    <figure class="cdl-tab"><div class="cdl-tab-in">${im("staff-table.png", 2708, 1552, "", "", "(max-width:900px) 70vw, 720px")}</div><i class="cdl-glare"></i></figure>
    <figure class="cdl-phone is-front"><div class="cdl-screen">
      ${im("diner-live-menu.png", 375, 1534, "is-live")}${im("diner-menu.png", 375, 885, "is-menu")}${im("diner-waiting.png", 375, 812, "is-wait")}${im("diner-done.png", 375, 812, "is-done")}
    </div></figure>
    <figure class="cdl-kot">${im("kot.png", 424, 454, "")}</figure>
    <figure class="cdl-bill"><div class="cdl-cut">${im("bill.png", 424, 1498, "")}</div></figure>
  </div>`;
};
// Payroll from its real screens (Pay Run, payroll settings, My Payslips), cropped from the case cover onto a dark
// Sporfy stage, with three small live chips for what each screen does.
const payrollBanner = (v, r = "") => `<div class="ab ab-pr" role="img" aria-label="${esc(v.alt)}">
    <img class="prb-shot" ${pic(r, "work/payroll/01.jpg", "(max-width:900px) 100vw, 720px")} width="1024" height="1024" alt="" loading="lazy" decoding="async">
    <p class="prb-chip c1"><i></i><span><b>Pay run ready</b>200 employees · ₹10,00,000</span></p>
    <p class="prb-chip c2"><i></i><span><b>Deductions</b>PF, ESI and TDS applied</span></p>
    <p class="prb-chip c3"><i></i><span><b>Payslip sent</b>January 2022 · Ravi</span></p>
  </div>`;
// Educonnect from its real screens (home with tutors, a teacher's profile, online courses), cropped from the case
// cover onto a dark green stage, with chips for what each screen does.
const educonnectBanner = (v, r = "") => `<div class="ab ab-ed" role="img" aria-label="${esc(v.alt)}">
    <img class="edb-shot" ${pic(r, "work/educonnect/01.jpg", "(max-width:900px) 100vw, 760px")} width="1600" height="1600" alt="" loading="lazy" decoding="async">
    <p class="prb-chip edb-c c1"><i></i><span><b>Tuition or online course</b>One switch on home</span></p>
    <p class="prb-chip edb-c c2"><i></i><span><b>Chat with the teacher</b>From their profile</span></p>
    <p class="prb-chip edb-c c3"><i></i><span><b>Pay the tutor</b>Right in the app</span></p>
  </div>`;
// Real UI for a project card or case page: a before/after slide, or a row of phone screens.
const visual = (v, r = "") =>
  v.demo === "loading"
    ? loadingDemo(v)
    : v.demo === "steadfast"
    ? sfBanner(v)
    : v.demo === "tracker"
    ? trackerBanner(v)
    : v.demo === "cyberdine"
    ? cyberdineBanner(v, r)
    : v.demo === "payroll"
    ? payrollBanner(v, r)
    : v.demo === "educonnect"
    ? educonnectBanner(v, r)
    : v.phones
    ? `<div class="phones-panel">${v.phones.map((p) => `<img ${pic(r, p.src, "(max-width:900px) 30vw, 200px")} alt="Sporfy Tracker: ${esc(p.cap)}" width="512" height="1100" loading="lazy" decoding="async">`).join("")}</div>`
    : `<img ${pic(r, v.src, WIDE)} alt="${esc(v.alt)}" width="1600" height="1000" loading="lazy" decoding="async">`;

// How I work: a quick peek at the Titan library, rebuilt in code from its own tokens (AffinityX Design System:
// colours, chip set, radii, table spec). The theme switch shows one semantic token resolving per mode.
const dsSpecimen = () => `<figure class="ds reveal" data-mode="light" aria-labelledby="ds-cap">
      <div class="ds-bar">
        <p class="ds-title"><span class="label">Design system</span><strong>Titan component library</strong></p>
        <ul class="ds-facts"><li>MUI v6</li><li>60+ components</li><li>Light and dark</li></ul>
        <div class="ds-mode" role="group" aria-label="Specimen theme" hidden><button type="button" aria-pressed="true" data-mode="light">Light</button><button type="button" aria-pressed="false" data-mode="dark">Dark</button></div>
      </div>
      <div class="ds-body">
        <div class="ds-tokens">
          <p class="label">One decision, three tiers</p>
          <ol class="ds-tiers">
            <li><span class="ds-tier">Raw value</span><span class="ds-ramp">${["e6f3ff", "579dff", "456cd4", "0052cc", "003ea8"].map((h) => `<i class="x${h}" title="#${h}"></i>`).join("")}</span><code><span class="when-light">#0052cc</span><span class="when-dark">#579dff</span></code></li>
            <li><span class="ds-tier">Semantic</span><span class="ds-sw"></span><code>--color-primary <span class="ds-arrow">→</span> <span class="when-light">#0052cc</span><span class="when-dark">#579dff</span></code></li>
            <li><span class="ds-tier">Component</span><span class="ds-mini">Save</span><code>MuiButton, variant contained</code></li>
          </ol>
          <p class="label">Figma to code</p>
          <dl class="ds-map">
            <div><dt>Figma</dt><dd><code>Button / Contained / Medium</code></dd></div>
            <div><dt>React</dt><dd><code>&lt;Button variant="contained" size="medium"&gt;</code></dd></div>
          </dl>
        </div>
        <div class="ds-canvas" aria-hidden="true">
          <div class="ds-frame">
            <span class="ds-btns"><i class="b-con">Save</i><i class="b-out">Cancel</i><i class="b-txt">Reset</i><i class="b-con is-off">Save</i></span>
            <span class="ds-chips"><i class="c-ok">Completed</i><i class="c-warn">Processing</i><i class="c-err">Critical</i></span>
            <span class="ds-field"><small>Search orders</small><span>Order ID or business</span></span>
            <span class="ds-table">
              <span class="ds-tr th"><i>Order</i><i>Status</i><i>Total</i></span>
              <span class="ds-tr"><i>Order 1042</i><i><b class="c-ok">Completed</b></i><i>12,400</i></span>
              <span class="ds-tr"><i>Order 1043</i><i><b class="c-warn">Processing</b></i><i>3,250</i></span>
              <span class="ds-tr sk"><i></i><i></i><i></i></span>
            </span>
          </div>
        </div>
      </div>
      <figcaption id="ds-cap"><span>Rebuilt in code from Titan's own tokens: raw values feed semantic roles like <code>--color-primary</code>, roles feed MUI components, and switching the theme swaps only the semantic layer. Status chips pair colour with a label, never colour alone.</span><a class="arrow-link" href="work/titan.html#the-design-system-behind-it">The system in the Titan case <span>→</span></a></figcaption>
    </figure>`;

// Company badge for flagship work, styled like the "Worked at" logos in the proof band.
const coBadge = (name, r = "") => {
  const co = companies.find((c) => c.name === name);
  return co ? `<p class="co"><img src="${r}${esc(co.logo)}" alt="" width="90" height="90" loading="lazy" decoding="async"><span><b>${esc(co.name)}</b><small>${esc(co.years)}</small></span></p>` : "";
};

// How I work: each pillar opens on a small built-in visual of the idea. Decorative; the card's text carries it.
const pillarVisual = [
  `<div class="pv pv-sys" aria-hidden="true"><span class="pv-one"><i></i><i></i><i></i></span><span class="pv-arrow">→</span><span class="pv-all">${Array.from({ length: 9 }, (_, k) => `<span style="--k:${k}"><i></i><i></i><i></i></span>`).join("")}</span></div>`,
  `<div class="pv pv-tip" aria-hidden="true"><span class="pv-card"><small>Add a tip</small><span class="pv-chips"><i>5%</i><i class="on">10%</i><i>15%</i></span><span class="pv-live"><b></b>Tracked live</span></span></div>`,
  `<div class="pv pv-parts" aria-hidden="true"><span class="pv-layer ly3"><b></b>Table row</span><span class="pv-layer ly2"><b></b>Chip</span><span class="pv-layer ly1"><b></b>Button</span></div>`,
  `<div class="pv pv-aa" aria-hidden="true"><span class="pv-aa-mark">AA</span><span class="pv-aa-list"><i>Contrast</i><i>Focus order</i><i>Not colour alone</i></span></div>`,
];

// Testimonials: the highlighted phrase leads as a pull-quote (an exact excerpt, hence the ellipses), the full
// recommendation follows word for word. Cards 1 and 4 are dark, so the grid reads as a checkerboard.
const quoteCard = (t, i) => {
  const pull = (t.quote.match(/\*([^*]+)\*/) || [])[1];
  const initials = t.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const co = companies.find((c) => c.name === t.company);
  return `<figure class="quote${i === 0 || i === 3 ? " q-dark" : ""}${t.placeholder ? " is-placeholder" : ""} reveal" style="--d:${(i % 2) * 80}ms">
        ${t.placeholder ? `<span class="ph">Placeholder</span>` : ""}<span class="q-mark" aria-hidden="true">“</span>
        ${pull ? `<p class="q-pull" aria-hidden="true">…${esc(pull)}…</p>` : ""}
        <blockquote>“${rich(t.quote)}”</blockquote>
        <figcaption><span class="q-av" aria-hidden="true">${esc(initials)}</span><span class="q-who"><strong>${esc(t.name)}</strong><span>${esc(t.role)}</span></span>${t.relation ? `<span class="quote-src">${co ? `<img src="${esc(co.logo)}" alt="${esc(co.name)}" width="90" height="90" loading="lazy" decoding="async">` : ""}${esc(t.relation)} · LinkedIn, ${esc(t.date)}</span>` : ""}</figcaption>
      </figure>`;
};

// About: one bento tile per skill group, numbered like the frames elsewhere on the page.
const skillTile = (g, i, cls = "") => `<article class="tile-b ${cls || "b-skill"} reveal">
        <p class="label"><span class="tile-n">0${i + 1}</span> ${esc(g.label)}</p>
        <h3 class="krona">${rich(g.title)}</h3>
        <ul class="chips">${g.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </article>`;

// Small flags drawn in SVG (emoji flags show as letters on Windows). Decorative: the label names the countries.
const usStripes = Array.from({ length: 6 }, (_, k) => `<rect y="${(k * 2 + 1) * 20 / 13}" width="30" height="${20 / 13}" fill="#fff"/>`).join("");
const FLAGS = {
  us: `<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#B22234"/>${usStripes}<rect width="12" height="${(20 / 13) * 7}" fill="#3C3B6E"/></svg>`,
  ph: `<svg viewBox="0 0 30 20"><rect width="30" height="10" fill="#0038A8"/><rect y="10" width="30" height="10" fill="#CE1126"/><path d="M0 0 17.3 10 0 20z" fill="#fff"/><circle cx="5.6" cy="10" r="2.3" fill="#FCD116"/></svg>`,
  in: `<svg viewBox="0 0 30 20"><rect width="30" height="6.67" fill="#FF9933"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" stroke-width=".7"/></svg>`,
};

const outcomes = (list) => `<dl class="outcomes">${list.map(([n, l]) => `<div><dt>${esc(n)}</dt><dd>${esc(l)}</dd></div>`).join("")}</dl>`;

// Home: four flagship cases. Other client work and concepts move to the archive page.
const HOME_KEYS = ["cyberdine", "titan", "steadfast", "erp"];
const homeFeatured = featured.filter((f) => HOME_KEYS.includes(f.key));
const featuredKeys = new Set(HOME_KEYS);
const others = projects.filter((p) => !featuredKeys.has(p.key));
const clientWork = () => others.filter((p) => !isConcept(framerCases[p.case] || {}));
const concepts = () => others.filter((p) => isConcept(framerCases[p.case] || {}));
const archiveAll = () => [...clientWork(), ...concepts()];
// the covers fanned on the home page's archive banner, back to front
const ARCHIVE_DECK = ["redbus", "rang", "educonnect", "present-onboard", "payroll"];
const SHORT = { payroll: "Payroll", erp: "Sporfy Tracker", educonnect: "Educonnect", rang: "Rang Clothing", redbus: "RedBus pass", "m-music": "M-Music" };

// Structured data: one Person (with a stable @id), the portfolio as a WebSite, and the home page as a ProfilePage.
const PERSON_ID = abs("/#person"), SITE_ID = abs("/#website");
const homeTitle = `${profile.brand} – Senior Product Designer & UI/UX Portfolio`;
const homeDesc = "Senior Product and UI/UX Designer with 5+ years in B2B SaaS, ERP and consumer apps: design systems, accessibility, AI product design and design-to-code.";
const homeLd = { "@context": "https://schema.org", "@graph": [
  { "@type": "WebSite", "@id": SITE_ID, url: abs("/"), name: `${profile.brand}, Product Design Portfolio`, description: homeDesc, inLanguage: "en", publisher: { "@id": PERSON_ID } },
  { "@type": "ProfilePage", "@id": abs("/#profilepage"), url: abs("/"), name: homeTitle, description: homeDesc, inLanguage: "en", isPartOf: { "@id": SITE_ID }, mainEntity: { "@id": PERSON_ID }, dateModified: new Date().toISOString().slice(0, 10) },
  { "@type": "Person", "@id": PERSON_ID, name: profile.name, alternateName: [profile.brand, profile.short], jobTitle: profile.role, description: profile.intro,
    url: abs("/"), image: abs("profile-portrait.jpg"), email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Tiruppur", addressRegion: "Tamil Nadu", addressCountry: "IN" },
    sameAs: profile.links.map((l) => l.href),
    alumniOf: [{ "@type": "CollegeOrUniversity", name: "SRM Institute of Science and Technology" }, { "@type": "CollegeOrUniversity", name: "PSG College of Arts and Science" }],
    knowsAbout: ["Product design", "UI/UX design", "User research", "Interaction design", "Information architecture", "Design systems", "Design tokens",
      "Accessibility (WCAG 2.1 AA)", "B2B SaaS", "Enterprise and ERP UX", "Data visualization", "AI product design", "Rapid prototyping", "Design-to-code", "Figma", "React"] },
] };
// Figma activity: the grid, its streak (every active month since July 2021) and the current month's cell.
const rows = heatRows();
const streak = rows.reduce((t, r) => t + r.cells.filter((n) => n > 0).length, 0);
const nowCell = [new Date().getFullYear(), new Date().getMonth()];
// Hero: a stage. The name runs across the top; the cut-out portrait stands in front of it, so the head covers the
// lower half of the middle letters; a warm glow and a thin ring sit behind. The promise is on the left, a line about
// me and the two actions on the right, the companies along the foot. The mascot hangs on the T of the name.
const mascot = `<span class="mascot" aria-hidden="true"><span class="m-clip"><svg class="m-body" viewBox="0 0 92 96"><path d="M12 2h64a10 10 0 0 1 10 10v56L64 92H12A10 10 0 0 1 2 82V12A10 10 0 0 1 12 2z" fill="#E9B872"/><path d="M86 68 64 92V77a9 9 0 0 1 9-9z" fill="#C9964F"/><g class="m-eyes"><ellipse cx="31" cy="38" rx="6" ry="8" fill="#1B120B"/><ellipse cx="57" cy="38" rx="6" ry="8" fill="#1B120B"/><circle cx="33" cy="35" r="2.2" fill="#fff"/><circle cx="59" cy="35" r="2.2" fill="#fff"/></g><ellipse cx="20" cy="51" rx="6" ry="3.5" fill="#D9745E" opacity=".55"/><ellipse cx="68" cy="51" rx="6" ry="3.5" fill="#D9745E" opacity=".55"/><path d="M38 52q6 6 12 0" fill="none" stroke="#1B120B" stroke-width="3" stroke-linecap="round"/></svg></span><svg class="m-hands" viewBox="0 0 92 18"><rect x="13" y="1" width="18" height="15" rx="7.5" fill="#E9B872" stroke="#C9964F" stroke-width="2"/><path d="M19 6v6M25 6v6" stroke="#C9964F" stroke-width="1.6" stroke-linecap="round"/><rect x="57" y="1" width="18" height="15" rx="7.5" fill="#E9B872" stroke="#C9964F" stroke-width="2"/><path d="M63 6v6M69 6v6" stroke="#C9964F" stroke-width="1.6" stroke-linecap="round"/></svg></span>`;
// one span per letter, so the name can rise letter by letter; the first T carries the mascot
const heroName = (s) => {
  let hung = false;
  return [...s].map((ch, i) => {
    const t = !hung && ch.toUpperCase() === "T" && (hung = true);
    return `<span class="hx-l${t ? " hx-t" : ""}" style="--i:${i}">${esc(ch)}${t ? mascot : ""}</span>`;
  }).join("");
};

const INDUSTRIES = ["B2B SaaS", "ERP", "B2C Applications", "Sports Tech", "FinTech", "Accounting & Finance", "Payroll & HR Tech", "AI Products", "EdTech", "Marketing Tech", "Resource Management", "Class Management", "Slot & Locker Management", "Order & Item Management", "Fashion & Apparel Tech", "E-commerce", "Food Tech", "Messaging Platforms"];
const DM_ICON = (k) => `<svg class="dm-ic" viewBox="0 0 24 24" aria-hidden="true">${({"plat":"<path d=\"M12 3 21 8l-9 5-9-5z\"/><path d=\"m3 12.5 9 5 9-5\"/><path d=\"m3 17 9 5 9-5\"/>","money":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15 8.5h-4.5a2 2 0 0 0 0 4h3a2 2 0 0 1 0 4H8.5M12 6.5v1.8M12 16.5v1.8\"/>","ops":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1\"/>","vert":"<rect x=\"3.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/>"})[k]}</svg>`;
// which cases show each domain
const DM_CASES = { "B2B SaaS": ["titan", "steadfast"], ERP: ["titan", "erp"], "B2C Applications": ["cyberdine"], "AI Products": ["steadfast"], "Messaging Platforms": ["next-messenger"], "Marketing Tech": ["customerlabs"], "Payroll & HR Tech": ["payroll"], "Order & Item Management": ["titan", "cyberdine"], "Slot & Locker Management": ["erp"], "Class Management": ["erp"], "Sports Tech": ["erp"], EdTech: ["educonnect"], "Fashion & Apparel Tech": ["rang-clothing"], "E-commerce": ["sports-ecommerce"], "Food Tech": ["cyberdine"] };
const DM_NAMES = { titan: "Titan", steadfast: "Steadfast", cyberdine: "Cyberdine", erp: "Sporfy Tracker", "next-messenger": "Next Messenger", customerlabs: "CustomerLabs", payroll: "Payroll", educonnect: "Educonnect", "rang-clothing": "Rang Clothing", "sports-ecommerce": "Sports E-commerce" };
const DM_GROUPS = [
  { k: "plat", t: "Platforms", items: [["Bs", "B2B SaaS"], ["Er", "ERP"], ["Bc", "B2C Applications"], ["Ai", "AI Products"], ["Ms", "Messaging Platforms"], ["Mt", "Marketing Tech"]] },
  { k: "money", t: "Money", items: [["Ft", "FinTech"], ["Af", "Accounting & Finance"], ["Ph", "Payroll & HR Tech"]] },
  { k: "ops", t: "Operations", items: [["Rm", "Resource Management"], ["Cm", "Class Management"], ["Sl", "Slot & Locker Management"], ["Oi", "Order & Item Management"]] },
  { k: "vert", t: "Verticals", items: [["St", "Sports Tech"], ["Ed", "EdTech"], ["Fa", "Fashion & Apparel Tech"], ["Ec", "E-commerce"], ["Fd", "Food Tech"]] },
];
const FIT_FAMILIES = [
  { k: "plat", t: "Software platforms", bring: ["Dense tables and dashboards that stay fast and readable", "Roles, permissions and approval flows", "AI features people can review and trust"], cases: ["titan", "steadfast"] },
  { k: "money", t: "Money and finance", bring: ["Pay runs, payslips, bills and tips that add up at a glance", "Status you can trust: paid, pending, failed", "Fewer errors on screens where mistakes cost money"], cases: ["payroll", "cyberdine"] },
  { k: "ops", t: "Operations", bring: ["Scheduling, booking, orders and stock in one clear flow", "Staff screens built for people on shift", "Tables that keep working while data loads"], cases: ["erp", "titan"] },
  { k: "vert", t: "Consumer and industry apps", bring: ["Consumer apps people return to (Sporfy: 50K+ downloads)", "Mobile flows from first screen to checkout", "One design language across customer and staff apps"], cases: ["erp", "cyberdine"] },
];
const FIT_DOMAINS = DM_GROUPS.flatMap((g) => g.items.map(([, n]) => ({ n, f: g.k })));
const fitPanels = () => [...FIT_DOMAINS, null].map((d, i) => {
  const fam = d ? FIT_FAMILIES.find((x) => x.k === d.f) : null;
  const cases = d ? (DM_CASES[d.n] || fam.cases) : ["titan", "cyberdine", "steadfast"];
  const bring = d ? fam.bring : ["The same patterns: dense data, many roles, money and status", "A fast start: I learn the domain with your users and your team", "A design system your developers can build from"];
  return `<div class="fit-panel" data-i="${i}"${i ? " hidden" : ""}>
    <p class="label">If you are hiring for</p>
    <h3 class="fit-name">${d ? esc(d.n) : "Your industry"}</h3>
    <p class="fit-yes">${d ? "I have designed for this. Here is what I bring on day one." : "New to me? So was every one of these, once. Here is what carries over."}</p>
    <ul class="fit-bring">${bring.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    <p class="fit-proof"><span class="label">See it in</span>${cases.map((k) => `<a href="work/${k}.html">${esc(DM_NAMES[k])} <span aria-hidden="true">→</span></a>`).join("")}</p>
    <a class="btn lg fit-go" href="#contact">Let’s talk about your team</a>
  </div>`;
}).join("");
const FX_STEPS = [
  { k: "hier", t: "Hierarchy", d: "Make the important thing the biggest thing: the total and the Pay button." },
  { k: "space", t: "Spacing", d: "Give it room on an 8px rhythm, so the eye can rest and scan." },
  { k: "contrast", t: "Contrast", d: "Real text colour, readable at a glance. WCAG AA, not grey on grey." },
  { k: "group", t: "Grouping", d: "Related things together: items, tip, total. Proximity does the explaining." },
  { k: "feedback", t: "Feedback", d: "Show what is selected, what you will pay and that it is safe." },
];
const home = () => `${head({ title: homeTitle, desc: homeDesc, imageAlt: `${profile.brand}, Senior Product Designer`, imageSize: [1200, 630], ld: homeLd })}
${header("").replace('class="top"', 'class="top on-dark"')}
<main id="main">
<section class="hx night">
  <div class="hx-glow" aria-hidden="true"></div>
  <h1 class="hx-name"><span class="sr">${esc(profile.headline[0])}</span><span class="hx-first" aria-hidden="true">${heroName(profile.headline[0])}</span></h1>
  <img class="hx-me" src="profile.webp?v=${v("profile.webp")}" alt="Portrait of ${esc(profile.name)}, smiling" width="944" height="1132" decoding="async" fetchpriority="high">
  <p class="hx-guide" aria-hidden="true"><i></i><span></span></p>
  <div class="wrap hx-in">
    <div class="hx-left">
      <ul class="hx-tags" aria-label="Availability">${profile.availability.split(" · ").map((t, i) => `<li${i ? "" : ` class="is-live"`}>${i ? [`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.2 1.5 3.6 9h4l-.9 5.5L12.4 7h-4z" fill="currentColor"/></svg>`, `<svg viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="8" cy="8" r="6.2"/><ellipse cx="8" cy="8" rx="2.6" ry="6.2"/><path d="M2 8h12"/></g></svg>`][i - 1] || "" : `<span class="hx-beacon" aria-hidden="true"></span>`}${esc(t)}</li>`).join("")}</ul>
      <p class="hx-lead">${rich(heroCopy.lead).replace(" <em>", "<br> <em>")}</p>
    </div>
    <div class="hx-right">
      <p class="hx-sub">${esc(heroCopy.subhead)}</p>
      <div class="hx-cta"><a class="btn lg hx-go" href="#work">See the work <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a><a class="chev-link hx-mail" href="${mailto}">Email me <span aria-hidden="true">›</span></a></div>
    </div>
    <div class="hx-base">
      <div class="hx-cred"><span class="label">Worked at</span><ul>${companies.map((c) => `<li><img src="${esc(c.logo)}" alt="" width="90" height="90" decoding="async"><span>${esc(c.name)}</span></li>`).join("")}</ul></div>
      <div class="hx-cred hx-ind"><span class="label">Industries &amp; Product Domains I’ve Worked Across</span><div class="hx-roll"><ul>${INDUSTRIES.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><ul aria-hidden="true">${INDUSTRIES.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div></div>
    </div>
  </div>
</section>

<section class="proof-band" aria-label="In numbers">
  <div class="wrap">
    <div class="proof-panel reveal">
      <dl class="big-proof">${proof.map((x) => `<div><dt>${esc(x.value)}${x.flags ? `<span class="flags" aria-hidden="true">${x.flags.map((f) => FLAGS[f]).join("")}</span>` : ""}</dt><dd>${esc(x.label)}</dd>${x.src ? `<dd class="proof-src">${x.href ? `<a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.src)} ↗${newTab}</a>` : esc(x.src)}</dd>` : ""}</div>`).join("")}</dl>
    </div>
  </div>
</section>

<section id="work" class="sec">
  <div class="wrap">
    <div class="sec-head">
      ${frame("01", "Selected work")}
      <h2 class="krona h2 lg reveal">30+ shipped.<br> <em>Four, up close.</em></h2>
      <p class="sec-lede reveal">Four picks from 30+ products: restaurant ordering, an enterprise back office, an AI delivery platform and a sports ERP. The first three open with a 30-second summary, then the problem, the decisions I made, and what changed.</p>
    </div>
    <div class="cards">
      ${homeFeatured.map((f, i) => `<article class="card reveal" style="--acc:${esc(f.accent || "#a3502c")}" aria-labelledby="c-${f.key}">
        <div class="card-visual${f.visual.phones ? " is-phones" : ""}">${visual(f.visual)}</div>
        <div class="card-copy">
          <div>
            ${f.logo ? `<p class="prod-logo"><img src="${esc(withVer(f.logo))}" alt="${esc(f.name)} logo" loading="lazy" decoding="async"></p>` : ""}
            <p class="card-meta label"><span>0${i + 1}</span>${f.meta.slice(1).map(esc).join(" · ")}</p>
            <p class="card-prod"><b>${esc(f.name)}</b><span>${esc(f.what)}</span></p>
            <h3 id="c-${f.key}"><a class="card-link" href="${esc(f.href)}">${rich(f.title)}</a></h3>
            <p class="card-text">${esc(f.how)}</p>
          </div>
          <div>
            ${outcomes(f.outcomes)}
            <span class="arrow-link" aria-hidden="true">Read the case study <span>→</span></span>
          </div>
        </div>
      </article>`).join("\n      ")}
    </div>
  </div>
</section>

<section id="more" class="sec sec-tight">
  <div class="wrap">
    <div class="sec-head row">
      <div>${frame("02", "Archive")}<h2 class="krona h2 reveal">More work, <em>${archiveAll().length} projects.</em></h2></div>
      <p class="sec-lede reveal">Shorter client work, from two days to three months, plus concepts kept for range.</p>
    </div>
    <a class="ar-banner reveal" href="archive.html">
      <span class="ar-copy">
        <span class="label">${clientWork().length} client projects · ${concepts().length} concepts</span>
        <strong class="krona">Payroll,<br>e-commerce and more</strong>
        <span class="ar-sub">Sporfy · Rang Clothing · Myhhub · CustomerLabs · self-initiated</span>
        <span class="ar-cta">Open the archive <i aria-hidden="true">→</i></span>
      </span>
      <span class="ar-deck" aria-hidden="true">${ARCHIVE_DECK.map((k) => archiveAll().find((p) => p.key === k)).filter(Boolean).map((p, i) => `<span class="ar-card" style="--i:${i}"><img ${pic("", `work/${thumb(p.cover)}`, "(max-width:700px) 50vw, 320px")} alt="" width="1200" height="900" loading="lazy" decoding="async"><b>${esc(SHORT[p.key] || p.title.split(":")[0])}</b></span>`).join("")}</span>
      <span class="ar-ticker" aria-hidden="true"><span>${[0, 1].map(() => archiveAll().map((p) => `<i>${esc(SHORT[p.key] || p.title.split(":")[0])}</i>`).join("")).join("")}</span></span>
    </a>
  </div>
</section>

<section id="qr-raj" class="sec night built" aria-labelledby="qr-title">
  <div class="wrap">
    ${frame("03", "Designed and built")}
    <div class="bt-intro">
      <img class="bt-icon reveal" src="${esc(withVer(built.icon))}" alt="" width="192" height="192" loading="lazy" decoding="async">
      <p class="bt-name reveal">${esc(built.name)}</p>
      <h2 class="krona bt-title reveal" id="qr-title">${rich(built.title)}</h2>
      <p class="bt-pitch reveal">${esc(built.pitch)}</p>
      <p class="bt-text reveal">${esc(built.text)}</p>
      <div class="bt-solo reveal">
        <p class="bt-solo-label">Every step, by me</p>
        <ol class="bt-steps">${built.steps.map((s, i) => `<li><b>${String(i + 1).padStart(2, "0")}</b>${esc(s)}</li>`).join("")}</ol>
      </div>
      <div class="bt-cta reveal"><a class="btn bt-btn lg" href="${esc(built.url)}" target="_blank" rel="noopener">Try it live <span aria-hidden="true">↗</span>${newTab}</a><a class="chev-link" href="${mailto}">Ask me how I built it <span aria-hidden="true">›</span></a></div>
      <p class="bt-eyebrow reveal"><i aria-hidden="true"></i>${esc(built.eyebrow)}</p>
    </div>
    <div class="bt-stage reveal">
      <figure class="bt-mac">
        <span class="bt-lid"><span class="bt-cam" aria-hidden="true"></span><span class="bt-glare" aria-hidden="true"></span><img ${pic("", built.mac.src, "(max-width:900px) 92vw, 1000px")} alt="${esc(built.mac.alt)}" width="2400" height="1500" loading="lazy" decoding="async"></span>
        <span class="bt-base" aria-hidden="true"></span>
      </figure>
      <figure class="bt-phone"><span class="bt-rim"><span class="bt-power" aria-hidden="true"></span><span class="bt-bezel"><span class="bt-screen">
        <span class="bt-status" aria-hidden="true"><b>9:41</b><span class="bt-island"></span><svg viewBox="0 0 68 12"><g fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".8"/><rect x="4.5" y="6" width="3" height="6" rx=".8"/><rect x="9" y="3.5" width="3" height="8.5" rx=".8"/><rect x="13.5" y="1" width="3" height="11" rx=".8"/><path d="M30 2.2a10.6 10.6 0 0 1 7.6 3.1l1.2-1.2A12.3 12.3 0 0 0 30 .5a12.3 12.3 0 0 0-8.8 3.6l1.2 1.2A10.6 10.6 0 0 1 30 2.2zm0 3.4a7.2 7.2 0 0 1 5.2 2.1l1.2-1.2A8.9 8.9 0 0 0 30 3.9a8.9 8.9 0 0 0-6.4 2.6l1.2 1.2A7.2 7.2 0 0 1 30 5.6zm0 3.4c1 0 1.9.4 2.6 1L30 12.6 27.4 10c.7-.6 1.6-1 2.6-1z"/><rect x="43.5" y=".8" width="21" height="10.4" rx="3" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="45.3" y="2.6" width="15.5" height="6.8" rx="1.6"/><path d="M66 4.2v3.6a2 2 0 0 0 0-3.6z" fill-opacity=".4"/></g></svg></span>
        <img ${pic("", built.phone.src, "(max-width:900px) 30vw, 260px")} alt="${esc(built.phone.alt)}" width="1170" height="2532" loading="lazy" decoding="async">
        <span class="bt-home" aria-hidden="true"></span><span class="bt-glare" aria-hidden="true"></span>
      </span></span></span></figure>
    </div>
    <dl class="bt-stats">${built.stats.map(([v, l], i) => `<div class="reveal" style="--d:${i * 90}ms"><dt>${esc(v)}</dt><dd>${esc(l)}</dd></div>`).join("")}</dl>
    <ul class="bt-bento">
      ${built.decisions.map((d, i) => `<li class="bt-tile bt-t-${d.art} reveal" style="--d:${i * 90}ms">
        <div class="bt-tile-copy"><p class="label">Decision 0${i + 1}</p><h3>${esc(d.t)}</h3><p>${esc(d.d)}</p></div>
        ${d.art === "editor" ? `<span class="bt-art"><img ${pic("", built.editor.src, "(max-width:900px) 90vw, 640px")} alt="${esc(built.editor.alt)}" width="2400" height="1500" loading="lazy" decoding="async"></span>`
        : d.art === "switch" ? `<span class="bt-art" aria-hidden="true"><span class="bt-switch"><i></i></span><small>Keep it editable after printing</small></span>`
        : `<span class="bt-art" aria-hidden="true"><code>IP + browser</code><span class="bt-arrow">↓</span><code class="bt-hashv">9f2c·41ab·e07d</code><small>Stored. Nothing else.</small></span>`}
      </li>`).join("")}
      <li class="bt-tile bt-stack reveal" style="--d:270ms">
        <div class="bt-tile-copy"><p class="label">Built with</p><h3>One designer. The whole stack.</h3><p>From the first screen to the database schema, designed and coded by me with Claude Code, then shipped to production.</p></div>
        <ul aria-label="Built with">${built.stack.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </li>
    </ul>
  </div>
</section>

<section id="approach" class="sec">
  <div class="wrap">
    <div class="sec-head row">
      <div>${frame("04", "How I work")}<h2 class="krona h2 reveal">Understand the problem. <em>Design the system.</em></h2></div>
      <p class="sec-lede reveal">Four habits, each one backed by work you can open.</p>
    </div>
    <ol class="principles">
      ${strengths.map((s, i) => `<li class="reveal" style="--d:${i * 80}ms">${pillarVisual[i] || ""}<span class="label">0${i + 1}</span><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><a class="arrow-link" href="${esc(s.href)}">${esc(s.cta)} <span>→</span></a></li>`).join("")}
    </ol>
    ${dsSpecimen()}
  </div>
</section>

<section id="domains" class="sec night fit" aria-labelledby="fit-h">
  <div class="wrap">
    <div class="sec-head row">
      <div>${frame("05", "Domains")}<h2 class="krona h2 reveal" id="fit-h">New industry? <em>I’ve started from zero ${FIT_DOMAINS.length} times.</em></h2></div>
      <p class="sec-lede reveal">Pick your industry and see what I bring to your team on day one.</p>
    </div>
    <div class="fit-grid">
      <div class="fit-pick reveal" role="group" aria-label="Your industry">
        ${FIT_FAMILIES.map((fam) => `<div class="fit-fam"><p class="label">${esc(fam.t)}</p><div class="fit-chips">${FIT_DOMAINS.map((d, i) => d.f === fam.k ? `<button type="button" class="fit-chip" data-i="${i}" aria-pressed="${i === 0}" aria-controls="fit-card">${esc(d.n)}</button>` : "").join("")}</div></div>`).join("")}
        <div class="fit-fam"><div class="fit-chips"><button type="button" class="fit-chip is-other" data-i="${FIT_DOMAINS.length}" aria-pressed="false" aria-controls="fit-card">Something else?</button></div></div>
      </div>
      <div class="fit-card reveal" id="fit-card" aria-live="polite">${fitPanels()}</div>
    </div>
    <ul class="fit-why">
      <li class="reveal"><b>Same problem, every industry.</b> Dense tables, many roles, money and status that must be clear. I have solved them in ${FIT_DOMAINS.length} domains.</li>
      <li class="reveal"><b>Learns a domain fast.</b> Each of these started from zero, often as the only designer on the team, as on Cyberdine and Steadfast.</li>
      <li class="reveal"><b>Builds things that last.</b> Titan’s design system has 60+ components that designers and developers both build from.</li>
    </ul>
  </div>
</section>

<section id="experience" class="sec night-2 xp">
  <div class="wrap xp-grid">
    <div class="xp-side">
      ${frame("06", "Experience")}
      <h2 class="krona h2 reveal">Forged in startups. <em>Designed for&nbsp;scale.</em></h2>
      <p class="xp-sum reveal"><span><b>${xpYears()}+</b>years</span><span><b>${experience.length}</b>product teams</span></p>
      <p class="xp-lede reveal">End to end across B2B, B2C, SaaS, ERP and back-office products. I design the system. Then I build it.</p>
      ${resumeLink("", "btn ghost-light xp-cv reveal", "Download resume")}
    </div>
    <ol class="xp-list">
      ${experience.map((e, i) => `<li class="xp-item reveal" style="--d:${i * 80}ms">
        <div class="xp-top"><span>${esc(e.dates.replace(" to ", " – ").replace("present", "Present"))}</span><span class="xp-dur">${xpDuration(e.dates)}</span>${/present/i.test(e.dates) ? '<span class="xp-now">Now</span>' : ""}</div>
        <h3 class="xp-co krona">${esc(e.company)}</h3>
        <p class="xp-role">${esc(e.role)}</p>
        ${e.team ? `<p class="xp-team"><span class="label">Team</span>${esc(e.team)}</p>` : ""}
        <details class="xp-more" open><summary>Details</summary>
          <p class="xp-note">${esc(e.note)}</p>
          <ul class="xp-tags">${(e.tags || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        </details>
      </li>`).join("")}
    </ol>
  </div>
</section>

<section id="about" class="sec">
  <div class="wrap">
    <div class="about">
      <div>${frame("07", "About")}<h2 class="krona h2 ab-h reveal" data-on="builder"><span class="ab-w" data-w="designer">Designer,</span> <em class="ab-w" data-w="analyst">analyst,</em> <span class="ab-w" data-w="builder">builder.</span><i class="ab-mark" aria-hidden="true"></i></h2></div>
      <div class="about-copy">
        <p class="ab-lede reveal">${esc(profile.aboutLede)}</p>
        <ol class="ab-roles">${profile.roles.map((r, i) => `<li class="ab-role reveal${r.w === "builder" ? " is-on" : ""}" data-w="${r.w}" tabindex="0" style="--d:${i * 90}ms"><span class="ab-n">0${i + 1}</span><b>${esc(r.t)}</b><p>${esc(r.d)}${r.href ? ` <a class="ab-link" href="${esc(r.href)}">${esc(r.cta)} <span aria-hidden="true">→</span></a>` : ""}</p></li>`).join("")}</ol>
      </div>
    </div>
    <div class="bento" id="skills">
      ${skillTile(skills[0], 0, "b-design")}
      <article class="tile-b b-figma dark reveal">
        <p class="label">Main tools</p>
        <h3 class="krona">Figma</h3>
        <p>Variables, Auto Layout and Dev Mode for product work. FigJam for flows and workshops.<br>Adobe Creative Cloud: Photoshop and Illustrator for graphics and marketing visuals; Premiere Pro and After Effects for video and motion.</p>
      </article>
      ${skills.slice(1, 4).map((g, i) => skillTile(g, i + 1)).join("")}
      ${skillTile(skills[4], 4)}
      <article class="tile-b b-aa reveal">
        <p class="label">Accessibility</p>
        <h3 class="krona big-mark">AA</h3>
        <p>WCAG 2.1 AA notes in every handoff: focus order, ARIA labels, and status that never relies on colour alone.</p>
      </article>
      ${skillTile(skills[5], 5)}
      ${education.map((e, i) => `<article class="tile-b ${i ? "b-edu-sm" : "b-edu"} reveal">
        <p class="label">${i ? (e.dates ? "Degree" : "Certificate") : "Education"}</p>
        <h3${i ? "" : ' class="krona"'}>${i ? esc(e.title) : `${esc(e.title.split(", ")[0])}, <em>${esc(e.title.split(", ").slice(1).join(", "))}.</em>`}</h3>
        <p>${esc(e.org)}${e.dates ? ` · ${esc(e.dates.replace(" to ", "–"))}` : ""}</p>
      </article>`).join("")}
    </div>
  </div>
</section>

<section id="testimonials" class="sec">
  <div class="wrap">
    <div class="sec-head row">
      <div>${frame("08", "Testimonials")}<h2 class="krona h2 reveal">In their own <em>words.</em></h2></div>
      <p class="sec-lede reveal">Recommendations on LinkedIn from a design lead who managed me, a fellow designer and two engineers I built with. <a class="text-link" href="${recommendationsUrl}" target="_blank" rel="noopener">Read them on LinkedIn ↗${newTab}</a></p>
    </div>
    <div class="quotes">
      ${testimonials.map((t, i) => quoteCard(t, i)).join("")}
    </div>
  </div>
</section>

<section id="visual" class="sec sec-tight">
  <div class="wrap">
    <div class="sec-head row">
      <div>${frame("09", "Visual design")}<h2 class="krona h2 reveal">Posters, social, <em>event creatives.</em></h2></div>
      <p class="sec-lede reveal">Some of the visual design I have done alongside product work, for SRM Technologies and Sporfy.</p>
    </div>
    <button class="vd-banner reveal" type="button" data-vd aria-haspopup="dialog">
      <span class="vd-copy">
        <span class="label">${designWork.reduce((n, g) => n + g.items.length, 0)} pieces</span>
        <strong class="krona">Posters, social<br>and event creatives</strong>
        <span class="vd-sub">${designWork.map((g) => esc(g.company)).join(" · ")}</span>
        <span class="vd-cta">View all <i aria-hidden="true">↗</i></span>
      </span>
      <span class="vd-stack" aria-hidden="true">${VD_COVER.map((src, k) => `<img ${pic("", src, "(max-width:700px) 30vw, 220px")} alt="" width="${designWork.flatMap((g) => g.items).find((x) => x.src === src).w}" height="${designWork.flatMap((g) => g.items).find((x) => x.src === src).h}" loading="lazy" decoding="async" style="--i:${k}">`).join("")}</span>
    </button>
    <dialog class="vd-dialog" aria-label="Visual design: posters, social and event creatives">
      <button class="pv-x" type="button" aria-label="Close">×</button>
      <div class="pv-body"><div class="wrap">
        <p class="vd-title krona">Visual design</p>
        ${designWork.map((g) => `<div class="vd">
          <p class="vd-head"><img src="${esc(g.logo)}" alt="" width="90" height="90" loading="lazy" decoding="async"><b>${esc(g.company)}</b><span>${esc(g.note)}</span></p>
          <div class="vd-grid">${g.items.map((i) => i.video ? `<figure class="vd-video" style="--ar:${(i.w / i.h).toFixed(4)}"><a class="vd-vbtn" href="${esc(withVer(i.video))}" data-video="${esc(withVer(i.video))}" data-poster="${esc(withVer(i.poster))}" target="_blank" rel="noopener" aria-label="Play video: ${esc(i.alt)}"><img src="${esc(withVer(i.poster))}" alt="" width="${i.w}" height="${i.h}" loading="lazy" decoding="async"><span class="vd-play" aria-hidden="true"></span></a><figcaption>${esc(i.cap)}</figcaption></figure>` : `<figure style="--ar:${(i.w / i.h).toFixed(4)}"><a href="${esc(withVer(i.src))}" target="_blank" rel="noopener" title="Open full size"><img ${pic("", i.src, "(max-width:700px) 50vw, 25vw")} alt="${esc(i.alt)}" width="${i.w}" height="${i.h}" loading="lazy" decoding="async">${newTab}</a><figcaption>${esc(i.cap)}</figcaption></figure>`).join("")}</div>
        </div>`).join("")}
      </div></div>
    </dialog>
  </div>
</section>

<section id="activity" class="sec">
  <div class="wrap">
    <div class="sec-head row">
      <div>${frame("10", "Figma activity")}<h2 class="krona h2 reveal">Always <em>designing.</em></h2></div>
      <p class="sec-lede reveal">Five years of product design, shipped every month, in Figma.</p>
    </div>
    <div class="always">
      <div class="always-copy">
        <p class="streak reveal"><b class="streak-n" aria-hidden="true" data-to="${streak}">${streak}</b><span class="streak-l"><span class="sr">${streak} </span>months in a row<small>Not one skipped since July 2021</small></span></p>
        <dl class="always-proof">
          <div class="reveal"><dt class="label">In Figma</dt><dd>Variables, Auto Layout and Dev Mode for product work; FigJam for flows and workshops.</dd></div>
          <div class="reveal"><dt class="label">Systems</dt><dd>Tokens, components and light and dark modes, built once and reused across products.</dd></div>
          <div class="reveal"><dt class="label">Handoff</dt><dd>Specs, every state, and WCAG 2.1 AA notes, so developers build straight from the file.</dd></div>
        </dl>
      </div>
      <figure class="heat reveal">
        <div class="heat-grid" role="img" aria-label="Activity grid: every month designing in Figma and XD since July 2021">
          <span></span>${"JFMAMJJASOND".split("").map((m) => `<span class="heat-m">${m}</span>`).join("")}
          ${rows.map((r, y) => `<span class="heat-y">${r.y}</span>${r.cells.map((n, m) => `<i class="${n < 0 ? "lx" : "l" + n}${r.y === nowCell[0] && m === nowCell[1] ? " now" : ""}" style="--w:${y + m}"${n > 0 ? ` title="${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[m]} ${r.y}"` : ""}></i>`).join("")}`).join("")}
        </div>
        <figcaption><span>Designing in Figma &amp; XD, every month since July 2021</span><span class="legend">less <i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> more</span></figcaption>
      </figure>
    </div>
  </div>
</section>

<section id="play" class="sec fx" aria-labelledby="fx-h">
  <div class="wrap">
    <div class="sec-head row">
      <div>${frame("11", "Try it")}<h2 class="krona h2 reveal" id="fx-h">Fix this screen. <em>Five switches.</em></h2></div>
      <p class="sec-lede reveal">This bill screen is how a lot of software ships. Turn on one design principle at a time and watch it go from confusing to obvious.</p>
    </div>
    <div class="fx-grid">
      <div class="fx-controls reveal">
        <div class="fx-meter" aria-live="polite"><div class="fx-meter-top"><span class="label">UX score <b class="fx-num">0</b>/100</span><b class="fx-word">Confusing</b></div><div class="fx-track"><i class="fx-fill"></i></div></div>
        <ul class="fx-list">${FX_STEPS.map((p) => `<li><button type="button" class="fx-sw" role="switch" aria-checked="false" data-p="${p.k}"><span class="fx-no" aria-hidden="true">0${FX_STEPS.indexOf(p) + 1}</span><span class="fx-t"><b>${esc(p.t)}</b><small>${esc(p.d)}</small></span><span class="fx-knob" aria-hidden="true"></span></button></li>`).join("")}</ul>
        <div class="fx-actions"><button type="button" class="btn lg fx-all">Fix it all</button><button type="button" class="fx-hold" disabled>Hold to compare</button><button type="button" class="fx-reset">Start over</button></div>
        <p class="fx-done" hidden>That is how I work on every screen: one principle at a time, until it feels obvious. <a href="#contact">Let’s talk</a></p>
      </div>
      <div class="fx-stage reveal" aria-label="Bill screen preview"><div class="fx-sparks" aria-hidden="true">${"<i></i>".repeat(14)}</div>
        <div class="fx-phone">
          <div class="fx-screen">
            <p class="cd-status" aria-hidden="true"><b>9:41</b><span><i></i><i></i><i></i><i></i><em></em></span></p>
            <span class="fx-red r-hier" aria-hidden="true">Grand total 22 · one primary</span>
            <span class="fx-red r-space" aria-hidden="true">8px rhythm · 16 / 12 / 8</span>
            <span class="fx-red r-contrast" aria-hidden="true">Contrast 12.6 : 1 · AA ✓</span>
            <span class="fx-red r-group" aria-hidden="true">4 groups · full-width rules</span>
            <span class="fx-red r-feedback" aria-hidden="true">State: selected · total on button</span>
            <span class="fx-stamp" aria-hidden="true">Shipped</span>
            <div class="cd-head"><span class="cd-logo" aria-hidden="true"></span><p><b class="cd-name">Green leaf Restaurant</b><span class="cd-loc">Adyar, Chennai</span></p></div>
            <div class="cd-meta"><p><b>Bill no: 00001</b><span>Captain : Kavuthamraj</span></p><p class="r"><b>Table 2</b><span>12 Jan 2024 | 07:30 PM</span></p></div>
            <div class="cd-table">
              <p class="cd-th"><span>Items</span><span>Rate</span><span>Qty</span><span>Amount</span></p>
              <p class="cd-tr"><span>Chicken Tikka</span><span>150</span><span>4</span><span>600</span></p>
              <p class="cd-tr"><span>Spicy Garlic Chicken</span><span>150</span><span>1</span><span>150</span></p>
              <p class="cd-sub"><span>Sub Total</span><span>₹750</span></p>
            </div>
            <div class="cd-total"><p><b>Total Amount</b><span>Including 30.0 in Taxes</span></p><b class="cd-amt">₹750</b></div>
            <div class="cd-tip"><p class="cd-tip-l">Tip to Kavuthamraj</p><div class="cd-tip-row"><div class="cd-chips"><span>10%</span><span class="on">20%</span><span>30%</span></div><b class="cd-tip-a">₹150</b></div></div>
            <div class="cd-grand"><b>Grand Total</b><b class="cd-g">₹900</b></div>
            <p class="cd-note">Pay by UPI · Secure · Receipt by SMS</p>
            <div class="cd-bar"><span class="cd-dl">Download Bill</span><span class="cd-pay">Pay <em>₹900</em></span></div>
            <i class="cd-home" aria-hidden="true"></i>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="contact" class="sec night contact">
  <div class="wrap">
    ${frame("12", "Contact")}
    <h2 class="krona display reveal">Let's build <em>what's next.</em></h2>
    <p class="contact-lede reveal">Open to Senior Product Designer, Product Designer and UI/UX roles. Immediate joiner, open to relocation or remote work.</p>
    <div class="contact-line reveal"><a class="contact-mail" href="${mailto}">${esc(profile.email)}<span aria-hidden="true">↗</span></a><button class="copy-mail btn ghost-light" type="button" data-copy="${esc(profile.email)}">Copy email</button><span class="sr copy-status" role="status" aria-live="polite"></span></div>
    <div class="contact-act reveal">${resumeLink("", "btn light", "Download resume")}<a class="btn ghost-light" href="${linkedin}" target="_blank" rel="noopener">LinkedIn ↗${newTab}</a><a class="btn ghost-light sn-btn" href="${behanceProfile}" target="_blank" rel="noopener"><span class="sn-ic-s" aria-hidden="true">${behanceIcon}</span>Behance ↗${newTab}</a></div>
  </div>
</section>
</main>
<nav class="mbar" aria-label="Quick contact"><a class="btn solid" href="${mailto}">Email me</a>${resumeLink("", "btn ghost", "Resume")}</nav>
${footer("")}`;

// Case studies moved over from the Framer site: meta, text blocks and screens, all local.
// Case-page helpers: tidy durations, tell client work from time-boxed concepts, fill missing summaries.
const durText = (d) => {
  const m = String(d || "").trim().match(/^(\d+)\s*(hour|day|week|month|year)s?$/i);
  if (!m) return d || "";
  const n = Number(m[1]), u = m[2].toLowerCase();
  return `${n} ${u}${n > 1 ? "s" : ""}`;
};
const isConcept = (c) => /self-initiated|concept|interview/i.test(c.client || "") || /hour/i.test(c.duration || "") || /^[12] days?$/i.test(String(c.duration || "").trim()) && !/interview/i.test(c.client || "");
// Cyberdine: the old and new ordering flows from the case text, replayed step by step (main.js), so the new flow is
// sent while the old one is still waiting. Without JS or with reduced motion every step simply shows.
const tapFlow = () => {
  const row = (cls, label, steps, end, sum) => `<div class="flow-row ${cls}"><p class="flow-tag"><b>${label}</b><span>${sum}</span></p>
      <ol>${steps.map((t, i) => `<li data-step="${i + 1}">${esc(t)}</li>`).join("")}<li class="flow-end" data-step="${steps.length + 1}">${end}</li></ol></div>`;
  return `<figure class="flow reveal">
    <div class="flow-head"><p class="label">Ordering, before and after</p><button class="flow-play" type="button">Replay</button></div>
    ${row("is-before", "Before", ["Browse menu", "Shortlist dishes", "Request Captain"], `<span class="flow-wait" aria-hidden="true"></span>Wait for a captain`, "Shortlist only, then wait")}
    ${row("is-after", "After", ["Add +", "View Cart", "Order Now"], "Sent · awaiting staff approval", "Sent from the table")}
    <figcaption>Before: diners could only shortlist dishes, then waited for a captain to take the order. After: the table sends the order itself, and staff still approve each dish.</figcaption>
  </figure>`;
};

// Steadfast case: process, how-might-we, sitemap, swimlane flow charts and four small interactive pieces (main.js
// drives them). Each one renders complete without JS: the charts show every step, the demos show their first state.
// Line icons (24 px grid, drawn with currentColor) for the Steadfast case's cards, steps and personas.
const ICON = {
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  fileGap: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h2M13 13h2M9 17h2"/>',
  sheet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V5M12 5h.01M9 13h.01M15 13h.01M10 17h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
  alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16v4M17 18h4"/>',
  flow: '<path d="M4 12h14M13 6l6 6-6 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v3M12 13.5h.01"/>',
  arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M3 9h6"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3 14a1.5 1.5 0 0 1 2.5-1.7L8 15"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  help: '<path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><path d="M12 17.5h.01"/>',
};
const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;
const pad2 = (n) => String(n).padStart(2, "0");
// A product-launch hero for cases that set `hero`: a dark stage in the product's colours, real screens layered in
// depth (they tilt flat as the page scrolls, main.js), status chips from the product, and the card's figures.
const caseHero = (c, { r, name, h1, summary, eyebrow, feat }) => `<section class="ch" aria-labelledby="ch-title">
    <div class="wrap">
      <nav class="crumbs label" aria-label="Breadcrumb"><a href="${r}index.html#work">Work</a><span aria-hidden="true">/</span><span aria-current="page">${esc(name)}</span></nav>
      <div class="ch-copy">
        <p class="ch-kicker rise"><i aria-hidden="true">${esc(name[0])}</i>${feat ? `<b>${esc(feat.name)}</b> · ${esc(feat.what)}` : eyebrow.map(esc).join(" · ")}</p>
        <h1 class="ch-h1 rise" id="ch-title" style="--d:80ms">${rich(h1)}</h1>
        <p class="ch-sum rise" style="--d:160ms">${esc(summary)}</p>
        ${c.hero.role ? `<ul class="ch-role rise" style="--d:200ms" aria-label="My role">${c.hero.role.map((x) => `<li>${ico("check")}${esc(x)}</li>`).join("")}</ul>` : ""}
      </div>
      <div class="ch-stage rise" style="--d:240ms" data-tilt>
        <div class="ch-glow" aria-hidden="true"></div>
        ${c.hero.layers.map((l, k) => `<img class="ch-l ch-l${k + 1}" ${pic(r, l.src, k ? "(max-width:900px) 60vw, 640px" : WIDE)} alt="${esc(l.alt)}" width="${l.w}" height="${l.h}" decoding="async"${k ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join("")}
        ${c.hero.chips.map(([t, tone], k) => `<span class="ch-chip ch-c${k + 1} is-${tone}" aria-hidden="true"><i></i>${esc(t)}</span>`).join("")}
      </div>
      ${feat ? `<dl class="ch-stats">${feat.outcomes.map(([n, l]) => `<div class="reveal"><dt>${esc(n)}</dt><dd>${esc(l)}</dd></div>`).join("")}</dl>` : ""}
    </div>
  </section>`;
const WHO = { human: "Person", ai: "AI", decision: "Decision", start: "Start", end: "End" };
const estTotals = (b) => {
  const base = b.base.reduce((s, [, h]) => s + h, 0);
  const groups = b.groups.map((g) => g.rows.reduce((s, [, p, on]) => s + (on ? Math.round((base * p) / 100) : 0), 0));
  const agile = b.agile.sprints * b.agile.rows.reduce((s, [, h]) => s + h, 0);
  return { base, groups, agile, total: base + groups.reduce((s, x) => s + x, 0) + agile };
};
const hrs = (n) => `${n.toLocaleString("en-IN")} h`;
const sf = {
  process: (b) => `<ol class="process steps reveal">${b.items.map(([i, t, x], k) => `<li><span class="st-ic">${ico(i)}<b>${pad2(k + 1)}</b></span><strong>${esc(t)}</strong><p>${esc(x)}</p></li>`).join("")}</ol>`,
  // the product's app switcher, rebuilt: pick a tile to read what that app does
  switcher: (b) => `<figure class="sw reveal" data-sw>
      <div class="sw-copy"><p class="label">${esc(b.kicker)}</p><h3 class="krona">${rich(b.title)}</h3><p>${esc(b.x)}</p></div>
      <div class="sw-ui">
        <div class="sw-card" role="group" aria-label="App switcher">${b.apps.map((a, k) => `<button type="button" class="sw-t${a.designed ? "" : " is-soon"}" style="--c:${esc(a.c)}" aria-pressed="${k === 0}" data-x="${esc(a.x)}" data-d="${a.designed ? "Designed in this case study" : "In the switcher, outside this case study"}"><b>${esc(a.n[0])}</b><span>${esc(a.n)}</span></button>`).join("")}</div>
        <div class="sw-info" aria-live="polite"><p class="sw-n" data-n style="--c:${esc(b.apps[0].c)}">${esc(b.apps[0].n)}</p><p data-x>${esc(b.apps[0].x)}</p><small data-d>Designed in this case study</small></div>
      </div>
    </figure>`,
  // one feature followed from its spreadsheet row to the wireframe and the final screen, one big step at a time:
  // a step header on top, a fixed stage below. main.js plays the steps when the stage comes into view; tabs pick the feature.
  srs2ui: (b, r) => {
    const STEPS = [["sheet", "Requirement"], ["layout", "Wireframe"], ["spark", "Final design"]];
    const frame = (img, alt) => `<div class="x2u-win"><span class="x2u-bar" aria-hidden="true"><i></i><i></i><i></i><em>steadfast.app</em></span><img ${pic(r, img.src, "(max-width:900px) 92vw, 900px")} alt="${esc(alt)}" width="${img.w}" height="${img.h}" decoding="async"></div>`;
    return `<div class="x2u reveal" data-flows>
      <div class="fl-bar" role="tablist" aria-label="Features" hidden>${b.items.map((f, k) => `<button type="button" role="tab" id="x2u-t${k}" aria-controls="x2u-p${k}" aria-selected="${k === 0}" tabindex="${k ? -1 : 0}">${esc(f.tab)}</button>`).join("")}</div>
      ${b.items.map((f, k) => `<div class="fl-panel x2u-panel" role="tabpanel" id="x2u-p${k}" aria-labelledby="x2u-t${k}" data-x2u>
        <ol class="x2u-steps">${STEPS.map(([ic, l], n) => `<li><button type="button" class="x2u-step" aria-pressed="${n === 0}" data-n="${n}"><span class="x2u-ic">${ico(ic)}</span><span class="x2u-l"><small>Step ${n + 1}</small>${l}</span></button></li>`).join("")}</ol>
        <div class="x2u-stage">
          <figure class="x2u-f is-on" data-f="0"><div class="xl"><div class="xl-bar" aria-hidden="true"><b>X</b>SRS.xlsx<span>${esc(f.module)}</span></div>
            <div class="xl-grid" role="table" aria-label="Requirement rows for ${esc(f.tab)}">
              <div class="xl-row xl-h" role="row"><span role="columnheader">Module</span><span role="columnheader">Sub-module</span><span role="columnheader">Feature</span><span role="columnheader">Priority</span></div>
              ${f.rows.map(([sub, x, p, hot]) => `<div class="xl-row${hot ? " is-hot" : ""}" role="row"><span role="cell">${esc(f.module)}</span><span role="cell">${esc(sub)}</span><span role="cell">${esc(x)}${hot ? `<em class="xl-tag">This row became the screen</em>` : ""}</span><span role="cell">${esc(p)}</span></div>`).join("")}
            </div></div></figure>
          <figure class="x2u-f" data-f="1">${frame(f.wf, `Wireframe of the ${f.tab} in greyscale`)}</figure>
          <figure class="x2u-f" data-f="2">${frame(f.ui, `Final Steadfast design of the ${f.tab}`)}</figure>
        </div>
        <p class="x2u-cap" aria-live="polite">${f.notes.map((t, n) => `<span data-c="${n}"${n ? " hidden" : ""}>${esc(t)}</span>`).join("")}</p>
      </div>`).join("")}
    </div>`;
  },
  // the whole product in plain words, before any detail: the five steps of the job, then before and after
  explain: (b) => `<section class="ex reveal" aria-labelledby="ex-h">
      <p class="label">${esc(b.kicker)}</p>
      <h2 class="ex-h" id="ex-h">${esc(b.title)}</h2>
      <p class="ex-x">${esc(b.x)}</p>
      <ol class="ex-road">${b.steps.map(([ic, t, m, c], k) => `<li style="--c:${esc(c)};--d:${k * 90}ms"><span class="ex-ic">${ico(ic)}</span><small>Step ${k + 1}</small><strong>${esc(t)}</strong><em>${esc(m)}</em></li>`).join("")}</ol>
      <div class="ex-ba">
        <div class="ex-b"><p class="label">Before</p><ul>${b.before.map((x) => `<li>${ico("xCircle")}${esc(x)}</li>`).join("")}</ul></div>
        <span class="ex-arrow" aria-hidden="true">${ico("flow")}</span>
        <div class="ex-a"><p class="label">With Steadfast</p><ul>${b.after.map((x) => `<li>${ico("check")}${esc(x)}</li>`).join("")}</ul></div>
      </div>
      ${b.me ? `<p class="ex-me">${ico("user")}<span><b>My part.</b> ${esc(b.me)}</span></p>` : ""}
    </section>`,
  statement: (b) => `<blockquote class="stmt reveal"><p class="label">${esc(b.kicker)}</p><p class="stmt-x krona">${rich(b.x)}</p></blockquote>`,
  // one module of the product: its letter tile and colour, then its screens and demos on a stage in that colour
  module: (b, r) => `<section class="mod reveal" style="--c:${esc(b.c)}" aria-labelledby="mod-${slug(b.m)}">
      <header class="mod-head"><i aria-hidden="true">${esc(b.m[0])}</i><div><p class="label">Module ${esc(b.n)} · ${esc(b.m)}</p><h3 id="mod-${slug(b.m)}">${esc(b.title)}</h3><p>${esc(b.x)}</p>${b.ba ? `<p class="mod-ba"><span><b>Before</b>${esc(b.ba[0])}</span><i aria-hidden="true">${ico("flow")}</i><span><b>Now</b>${esc(b.ba[1])}</span></p>` : ""}</div></header>
      <div class="mod-body">${b.items.map((i) => b.render(i)).join("")}</div>
    </section>`,
  cards: (b) => `<ul class="sf-cards${b.tone ? ` is-${b.tone}` : ""} n${b.items.length} reveal">${b.items.map(([i, t, x, href]) => `<li${href ? ' class="has-link"' : ""}><span class="sfc-ic">${ico(i)}</span><span class="sfc-t"><strong>${href ? `<a href="${esc(href)}">${esc(t)}</a>` : esc(t)}</strong><span>${esc(x)}</span>${href ? `<small class="sfc-go" aria-hidden="true">See it ${ico("arrowUp")}</small>` : ""}</span></li>`).join("")}</ul>`,
  personas: (b) => `<figure class="personas reveal"><ul>${b.items.map((p) => `<li style="--c:${esc(p.c)}">
        <p class="pr-head"><i aria-hidden="true">${esc(p.m[0])}</i><span><strong>${esc(p.r)}</strong><small>Works in ${esc(p.m)}</small></span></p>
        <dl><div class="pr-goal">${ico("target")}<dt>Goal</dt><dd>${esc(p.goal)}</dd></div><div class="pr-pain">${ico("alert")}<dt>Pain</dt><dd>${esc(p.pain)}</dd></div><div class="pr-ai">${ico("spark")}<dt>AI</dt><dd>${esc(p.ai)}</dd></div></dl>
      </li>`).join("")}</ul><figcaption>${esc(b.cap)}</figcaption></figure>`,
  // several flow charts behind tabs; without JS they simply stack
  flows: (b) => `<div class="fl-tabs reveal" data-flows>
      <div class="fl-bar" role="tablist" aria-label="Key flows" hidden>${b.items.map((f, k) => `<button type="button" role="tab" id="fl-t${k}" aria-controls="fl-p${k}" aria-selected="${k === 0}" tabindex="${k ? -1 : 0}">${esc(f.tab)}</button>`).join("")}</div>
      ${b.items.map((f, k) => `<div class="fl-panel" role="tabpanel" id="fl-p${k}" aria-labelledby="fl-t${k}">${sf.flowchart(f).replace(' reveal"', '"')}</div>`).join("")}
    </div>`,
  // type scale set in the product's own font
  type: (b) => `<figure class="tspec reveal">
      <p class="tspec-fam"><span>Aa</span><span><strong>${esc(b.family)}</strong><small>Regular 400 · Medium 500 · SemiBold 600</small></span></p>
      <ul>${b.rows.map(([px, w, use]) => `<li><span class="tspec-meta">${px} px · ${w}</span><span class="tspec-s" style="font-size:${px}px;font-weight:${w}">${esc(b.sample)}</span><span class="tspec-use">${esc(use)}</span></li>`).join("")}</ul>
    </figure>`,
  // the product's components, rebuilt in code from its tokens, each shown in its states
  components: () => {
    const plus = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 5.2v5.6M5.2 8h5.6"/></svg>`;
    const btn = (kind, st) => `<span class="dsk-b is-${kind} st-${st}">${plus}Add Lead</span>`;
    const row = (title, items) => `<div class="dsk-row"><p class="dsk-h">${title}</p><div class="dsk-items">${items.map(([el, cap]) => `<div class="dsk-i">${el}<small>${cap}</small></div>`).join("")}</div></div>`;
    const field = (st, val, help) => `<span class="dsk-f st-${st}"><span class="dsk-fl">Client name</span><span class="dsk-fv">${val}</span>${help ? `<span class="dsk-help">${help}</span>` : ""}</span>`;
    return `<figure class="dsk reveal">
      ${row("Primary button", ["default", "hover", "pressed", "disabled"].map((s) => [btn("primary", s), s[0].toUpperCase() + s.slice(1)]))}
      ${row("Secondary button", ["default", "hover", "pressed", "disabled"].map((s) => [btn("secondary", s), s[0].toUpperCase() + s.slice(1)]))}
      ${row("Text field", [[field("default", "Enter name"), "Default"], [field("focus", "Northwind Pay"), "Hover and focus"], [field("filled", "Northwind Pay"), "Filled"], [field("error", "", "Client name is required"), "Error"]])}
      ${row("Status and score", [[`<span class="dsk-pill is-prog">In Progress</span>`, "Status"], [`<span class="dsk-pill is-done">Completed</span>`, "Status"], [`<span class="dsk-pill is-ready">Ready To Submit</span>`, "Outline status"], [`<span class="dsk-pill is-score">90%</span>`, "AI winning score"]])}
      ${row("Tabs", [[`<span class="dsk-tabs"><span>Lead Details</span><span>Documents</span><span class="on">AI Scoring</span></span>`, "Active tab: 2 px primary underline on a 1 px baseline"]])}
      ${row("Search", [[`<span class="dsk-s"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5 14 14"/></svg>Search</span>`, "Search"], [`<span class="dsk-s on"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5 14 14"/></svg>Northwind<i aria-hidden="true">×</i></span>`, "Search, active"]])}
      <figcaption>Rebuilt in code from Steadfast's tokens: 10 px corners and 48 px filled fields, #605BFF with #7470FF hover, #3D38E3 pressed and #ACABBF disabled.</figcaption>
    </figure>`;
  },
  wrap: (b) => `<div class="sf-wrap reveal">
      <div><p class="label">What I delivered</p><ul class="sf-did">${b.did.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div><p class="label">What I learned</p><dl class="sf-learnt">${b.learnt.map(([t, x]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join("")}</dl></div>
    </div>`,
  sitemap: (b) => `<figure class="ia reveal">
      <div class="ia-root"><strong>${esc(b.root)}</strong><span>${esc(b.rootx)}</span></div>
      <ul class="ia-cols">${b.cols.map((c) => `<li style="--c:${esc(c.c)}"><strong>${esc(c.m)}</strong><ul>${c.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></li>`).join("")}</ul>
      <figcaption>${esc(b.cap)}</figcaption>
    </figure>`,
  // a swimlane timeline: a Person lane over an AI lane, read left to right along a centre track; start, decisions and
  // the end sit on the track. On phones it becomes a vertical list.
  flowchart: (b) => {
    const IC = { human: "user", ai: "spark", start: "play", end: "flag", decision: "help" };
    return `<figure class="fc sl-fc reveal" data-fc>
      <div class="fc-head"><p class="label">${esc(b.title)}</p><button class="flow-play" type="button" hidden>Play the flow</button></div>
      <div class="sl" style="--n:${b.nodes.length}">
        <span class="sl-band is-h" aria-hidden="true"><b>${ico("user")}</b>Person</span>
        <span class="sl-band is-a" aria-hidden="true"><b>${ico("spark")}</b>AI</span>
        <span class="sl-track" aria-hidden="true"></span>
        <ol class="fc-steps sl-steps">${b.nodes.map((n, k) => `<li class="fc-node is-${n.k}" style="--c:${k + 2}"><span class="sl-card"><span class="sl-ic">${ico(IC[n.k])}</span><span class="sl-x"><b class="fc-who">${WHO[n.k]}</b>${esc(n.x)}</span>${n.no ? `<span class="sl-no"><i>No</i>${esc(n.no)}</span>` : ""}</span></li>`).join("")}</ol>
      </div>
      <figcaption>${esc(b.cap)}</figcaption>
    </figure>`;
  },
  // add a lead with AI, rebuilt in code with example data: the AI fills the form, the person can edit any field
  leadDemo: (b) => `<figure class="sfd reveal" data-lead>
      <div class="fc-head"><p class="label">Try it: add a lead with AI</p><button class="flow-play" type="button" data-run hidden>Run the AI</button></div>
      <div class="sfd-app">
        <div class="sfd-in">
          <p class="sfd-k">Prompt</p>
          <p class="sfd-prompt" data-prompt>${esc(b.prompt)}</p>
          <p class="sfd-file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>${esc(b.file)}</p>
          <div class="sfd-prog" data-prog><p><span data-msg>Waiting for the AI</span><b data-pct>0%</b></p><i><em></em></i></div>
        </div>
        <form class="sfd-form" data-form novalidate>
          <p class="sfd-k">Lead details</p>
          <div class="sfd-grid">${b.fields.map(([l, v], k) => `<label><span>${esc(l)}</span><input name="f${k}" data-v="${esc(v)}" autocomplete="off"><small class="sfd-tag" aria-hidden="true"></small></label>`).join("")}</div>
          <div class="sfd-foot"><p class="sfd-result" data-result role="status" aria-live="polite"></p><button class="sfd-submit" type="submit" disabled>Submit lead</button></div>
        </form>
      </div>
      <figcaption>${esc(b.cap)}</figcaption>
    </figure>`,
  // drag to compare a wireframe with the screen it became
  compare: (b, r) => `<figure class="cmp reveal" data-cmp>
      <div class="cmp-stage" style="--x:50%;aspect-ratio:${b.ratio}">
        <img ${pic(r, b.after.src, WIDE)} alt="${esc(b.after.alt)}" width="${b.after.w}" height="${b.after.h}" loading="lazy" decoding="async">
        <div class="cmp-top"><img ${pic(r, b.before.src, WIDE)} alt="${esc(b.before.alt)}" width="${b.before.w}" height="${b.before.h}" loading="lazy" decoding="async"></div>
        <span class="cmp-tag l">Wireframe</span><span class="cmp-tag r">Final UI</span>
        <span class="cmp-bar" aria-hidden="true"><i>↔</i></span>
        <input type="range" min="0" max="100" value="50" aria-label="Compare the wireframe (left) with the final UI (right)">
      </div>
      <figcaption>${esc(b.cap)}</figcaption>
    </figure>`,
  // one task stepped through the task flow, showing who owns it at each state
  taskFlow: (b) => `<figure class="tf reveal" data-tf>
      <div class="fc-head"><p class="label">Click through a task's life</p><span class="tf-nav"><button type="button" class="flow-play" data-prev aria-label="Previous state">←</button><button type="button" class="flow-play" data-next aria-label="Next state">→</button></span></div>
      <ol class="tf-states">${b.states.map((s, i) => `<li><button type="button" class="tf-s is-${s.who}" aria-pressed="${i === 0}" data-i="${i}" data-owner="${esc(s.owner)}" data-x="${esc(s.x)}">${esc(s.n)}</button></li>`).join("")}</ol>
      <div class="tf-card is-${b.states[0].who}" aria-live="polite">
        <p class="tf-top"><span class="tf-type" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4.5 2.5h7a1 1 0 0 1 1 1v10l-4.5-2.8L3.5 13.5v-10a1 1 0 0 1 1-1z"/></svg></span><span class="tf-id">${esc(b.task.id)}</span><span class="tf-pill" data-state>${esc(b.states[0].n)}</span></p>
        <strong class="tf-title">${esc(b.task.t)}</strong>
        <ul class="tf-tags">${(b.task.tags || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <div class="tf-foot"><span class="tf-av" aria-hidden="true">+</span><span class="tf-who"><small>Owner</small><span data-owner>${esc(b.states[0].owner)}</span></span></div>
        <p class="tf-x" data-x>${esc(b.states[0].x)}</p>
      </div>
      <figcaption>${esc(b.cap)}</figcaption>
    </figure>`,
  // the estimation method as a live model with example numbers: switch lines on and off, change hours and sprints
  // the safeguards shown where they live: one lead screen with a numbered marker on each, and the list beside it
  guard: (b) => {
    const m = (n) => `<b class="gd-m" data-n="${n}" aria-hidden="true">${n}</b>`;
    return `<figure class="gd reveal">
      <div class="gd-ui" aria-hidden="true">
        <p class="gd-top"><b>STEAD<i>FAST</i></b><span>Vortex · Northwind Pay</span></p>
        <div class="gd-body">
          <div class="gd-col">
            <div class="gd-f">${m(1)}<span>Deal size</span><p>1.5M<i>AI</i>${ico("pen")}</p></div>
            <div class="gd-f"><span>Contact person</span><p>Priya Raman<i>AI</i>${ico("pen")}</p></div>
            <div class="gd-sug">${m(2)}<p>${ico("spark")}<span>Add <b>Payments compliance</b> to the scope?</span></p><p class="gd-btns"><em>Add</em><em class="is-ghost">Cancel</em></p></div>
            <div class="gd-score">${m(3)}<p><span>AI winning score</span><b>90%</b></p><ul><li>Clear brief</li><li>High deal size</li><li>Decision maker known</li></ul></div>
          </div>
          <div class="gd-col">
            <div class="gd-ask">${m(4)}<p><i>!</i><b>Needs a human</b></p><span>Which payment gateway should the app use?</span><p class="gd-btns"><em>Answer</em></p></div>
            <p class="gd-esc">${m(5)}${ico("arrowUp")}Escalate to delivery manager</p>
            <div class="gd-log">${m(6)}<p class="gd-k">Activity</p><ol><li><b>AI</b> filled 6 fields<time>10:42</time></li><li><b>Bonnie</b> edited Deal size<time>10:44</time></li><li><b>Bonnie</b> approved the lead<time>10:45</time></li></ol></div>
          </div>
        </div>
      </div>
      <ol class="gd-list">${b.items.map(([, t, x], k) => `<li data-n="${k + 1}" tabindex="0"><b class="gd-n">${k + 1}</b><span><strong>${esc(t)}</strong>${esc(x)}</span></li>`).join("")}</ol>
      <figcaption>${esc(b.cap)}</figcaption>
    </figure>`;
  },
  estimate: (b) => {
    const t = estTotals(b);
    return `<figure class="est reveal" data-est>
      <div class="fc-head"><p class="label">Try the estimation model</p><p class="est-total">Grand total <b data-total>${hrs(t.total)}</b></p></div>
      <div class="est-grid">
        <fieldset><legend>Engineering effort <b data-sub="base">${hrs(t.base)}</b></legend>${b.base.map(([l, h]) => `<label class="est-row"><span>${esc(l)}</span><input type="number" min="0" max="9999" step="10" value="${h}" data-h aria-label="${esc(l)}, hours"> h</label>`).join("")}</fieldset>
        ${b.groups.map((g, k) => `<fieldset class="est-g"><legend>${esc(g.g)} <b data-sub="${k}">${hrs(t.groups[k])}</b><button type="button" class="est-more" aria-expanded="false">${g.rows.length} lines</button></legend>${g.rows.map(([l, p, on]) => `<label class="est-row"><input type="checkbox" ${on ? "checked " : ""}data-p="${p}"><span>${esc(l)}</span><em>${p}%</em></label>`).join("")}</fieldset>`).join("")}
        <fieldset class="est-g"><legend>Agile ceremonies <b data-sub="agile">${hrs(t.agile)}</b><button type="button" class="est-more" aria-expanded="false">${b.agile.rows.length + 1} lines</button></legend><label class="est-row"><span>Sprints</span><input type="number" min="1" max="40" value="${b.agile.sprints}" data-sprints aria-label="Number of sprints"></label>${b.agile.rows.map(([l, h]) => `<label class="est-row"><input type="checkbox" checked data-ah="${h}"><span>${esc(l)}</span><em>${h} h a sprint</em></label>`).join("")}</fieldset>
      </div>
      <figcaption>${esc(b.cap)}</figcaption>
    </figure>`;
  },
};

// Descriptions: cut at a word boundary so search snippets end cleanly.
const clip = (t, n) => { const s = plain(t).replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[,;:.\s]+$/, "") + "…"; };
const SUMMARIES = {
  evento: "A concept for an event booking app: search, browse and pick concerts, sports and other events with less effort.",
  "sports-ecommerce": "A sports and fitness e-commerce storefront, designed in one week.",
  "next-messenger": "A concept for a cross-platform chat app for text, image, video and audio messages and stories.",
};
const ORDER = ["cyberdine", "titan", "steadfast", "erp", "payroll", "educonnect", "rang-clothing", "present-onboard", "sports-ecommerce", "redbus", "customerlabs", "m-music", "evento", "next-messenger", "slay"];

const fcPage = (key) => {
  const c = framerCases[key], r = "../";
  const proj = projects.find((p) => p.case === key) || {};
  const feat = featured.find((f) => f.key === key);
  const keys = ORDER.filter((k) => framerCases[k]), nextKey = keys[(keys.indexOf(key) + 1) % keys.length];
  const nextTitle = (projects.find((p) => p.case === nextKey) || {}).title || framerCases[nextKey].title;
  const title = proj.title || c.title;
  const name = title.split(":")[0];
  const summary = c.summary || proj.summary || SUMMARIES[key] || "";
  const desc = summary || (c.blocks.find((b) => b.t === "p") || {}).x || title;
  const h1 = feat ? feat.title : c.lead || title;
  const concept = isConcept(c);
  const eyebrow = [concept ? "Concept" : "Case study", ...(feat ? feat.meta.slice(1) : [c.client, durText(c.duration)])].filter(Boolean);
  const chapters = c.blocks.filter((b) => b.t === "h2").map((b) => b.x);
  // Flagship pages open on the real-UI visual from their card, so the same slide is skipped further down.
  const coverSrc = feat && feat.visual.src;
  const blocks = c.blocks.filter((b) => !(b.t === "img" && b.src === coverSrc));
  // Runs of tall screenshots sit side by side in a grid instead of one very long column.
  const units = [];
  for (const b of blocks) {
    const tall = b.t === "img" && b.h > b.w * 1.3 && !b.full, last = units[units.length - 1];
    if (tall && last && last.t === "tall") last.items.push(b);
    else units.push(tall ? { t: "tall", items: [b] } : b);
  }
  // Alt text names the section a screen sits in; on pages without sections, screens are numbered.
  const imgCount = blocks.reduce((k, b) => k + (b.t === "img" ? 1 : b.t === "pair" ? b.items.length : 0), 0);
  let section = "", n = 0;
  const alt = (cap) => (n++, cap ? `${name}: ${cap}` : section ? `${name}: ${section}` : `${name}: screen ${n} of ${imgCount}`);
  const shot = (b, sizes = WIDE) => `<a href="${r}${esc(b.src)}" target="_blank" rel="noopener" title="Open full size"><img ${pic(r, b.src, sizes)} width="${b.w}" height="${b.h}" alt="${esc(alt(b.cap))}" loading="lazy" decoding="async">${newTab}</a>`;
  const cap = (b) => (b.cap ? `<figcaption>${esc(b.cap)}</figcaption>` : "");
  const render = (b) =>
    // hand-built visual sections (Steadfast decisions and five-tools), written as HTML in the case file
    b.t === "raw" ? b.html
    : b.t === "img" ? `<figure class="shot reveal">${shot(b)}${cap(b)}</figure>`
    // two screens side by side, each with its caption (a wireframe and the screen it became, or a before and after)
    : b.t === "pair" ? `<div class="shot-pair reveal">${b.items.map((i) => `<figure class="shot">${shot(i, "(max-width:900px) 100vw, 580px")}${cap(i)}</figure>`).join("")}</div>`
    // the stages of one journey, each tagged with its module's colour
    : b.t === "journey" ? `<figure class="jmap reveal">${b.title ? `<figcaption class="label">${esc(b.title)}</figcaption>` : ""}<ol class="journey${b.items[0].before ? " is-map" : ""}">${b.items.map((i, k) => `<li style="--c:${esc(i.c)}"><span class="journey-n">${String(k + 1).padStart(2, "0")}${i.s ? ` · ${esc(i.s)}` : ""}</span><strong>${esc(i.m)}</strong>${i.before ? `<p class="j-before"><b>Before</b>${esc(i.before)}</p><p class="j-now"><b>With Steadfast</b>${esc(i.now)}</p>` : `<p>${esc(i.x)}</p>`}</li>`).join("")}</ol></figure>`
    : b.t === "palette" ? `<ul class="palette reveal">${b.items.map(([hex, l]) => `<li><i style="background:${esc(hex)}"></i><strong>${esc(l)}</strong><code>${esc(hex)}</code></li>`).join("")}</ul>`
    : b.t === "note" ? `<p class="cs-note reveal">${esc(b.x)}</p>`
    : b.t === "tall" ? `<div class="shot-grid reveal">${b.items.map((i) => `<figure class="shot">${shot(i, "(max-width:900px) 50vw, 400px")}</figure>`).join("")}</div>`
    : b.t === "h2" ? ((section = b.x), `<h2 class="krona cs-h2 reveal" id="${slug(b.x)}">${esc(b.x)}</h2>`)
    : b.t === "h3" ? `<h3 class="cs-h3 reveal">${esc(b.x)}</h3>`
    : b.t === "phones" ? `<div class="phones-panel wide reveal" tabindex="0" role="region" aria-label="${esc(name)} screens">${b.items.map((i) => `<figure><img ${pic(r, i.src, "(max-width:900px) 45vw, 240px")} alt="${esc(name)}: ${esc(i.cap)}" width="512" height="1100" loading="lazy" decoding="async"><figcaption class="label">${esc(i.cap)}</figcaption></figure>`).join("")}</div>`
    // a poster is one long board cut into slices: shown joined, in order, in a window you scroll inside
    : b.t === "poster" ? `<figure class="board reveal"><figcaption class="board-bar"><span class="board-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Full case-study board</span><span class="board-hint">${b.items.length} parts · scroll inside, click to open full size</span></figcaption><div class="board-scroll" tabindex="0" role="region" aria-label="${esc(name)}: full case-study board, scrollable">${b.items.map((i, k) => `<a href="${r}${esc(i.src)}" target="_blank" rel="noopener" title="Open full size"><img ${pic(r, i.src, WIDE)} width="${i.w}" height="${i.h}" alt="${esc(name)}: case-study board, part ${k + 1} of ${b.items.length}" loading="lazy" decoding="async">${newTab}</a>`).join("")}</div></figure>`
    : b.t === "demo" && feat ? `<figure class="case-demo reveal"><div class="case-demo-frame">${loadingDemo(feat.visual)}</div><figcaption>Live, built in code: the same request with a full-page loader (left) and skeleton states (right). Pause it with “Pause motion” on the home page.</figcaption></figure>`
    : b.t === "flow" ? tapFlow()
    // a video hosted on Behance (Adobe's player), loaded only when it nears the screen
    : b.t === "video" ? `<figure class="shot video reveal" style="aspect-ratio:${b.w}/${b.h}"><iframe src="${esc(b.src)}" title="${esc(b.x)}" loading="lazy" allowfullscreen sandbox="allow-same-origin allow-scripts allow-pointer-lock allow-forms"></iframe></figure>`
    : b.t === "chips" ? `<ul class="cs-chips reveal">${b.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`
    : b.t === "item" ? `<div class="cs-item reveal"><strong>${esc(b.l)}</strong><p>${esc(b.x)}</p></div>`
    : b.t === "module" ? sf.module({ ...b, render }, r)
    // detail for designers, closed by default so the main story stays short
    : b.t === "fold" ? `<details class="fold reveal"${b.id ? ` id="${esc(b.id)}"` : ""}><summary><span class="fold-ic" aria-hidden="true">${ico("layers")}</span><span class="fold-t"><b>${esc(b.title)}</b><small>${esc(b.x)}</small></span><span class="fold-btn"><span class="fold-open">Open it</span><span class="fold-close">Close</span>${ico("arrowUp")}</span></summary><div class="fold-body">${b.blocks.map(render).join("\n")}</div></details>`
    : sf[b.t] ? sf[b.t](b, r)
    : `<p class="cs-p reveal">${esc(b.x)}</p>`;
  // With the outcome numbers shown, the TL;DR keeps only Problem and What I did.
  const tldr = !briefs[key] && c.tldr && (feat ? c.tldr.filter(([k]) => k !== "Outcome") : c.tldr);
  const meta = (c.meta || [["Role", "UI/UX designer"], ["Client", c.client], ["Duration", durText(c.duration)], ["Type", /interview/i.test(c.client || "") ? "Time-boxed exercise" : concept ? "Concept, time-boxed" : "Client project"]]).filter(([, v]) => v);
  const path = `/work/${key}.html`, image = coverSrc ? coverSrc : `work/${thumb(proj.cover || key + ".png")}`;
  const pageTitle = `${title.replace(/^Case Study:\s*/i, "")} – ${concept ? "UI/UX Concept" : "UX Case Study"} | ${profile.brand}`;
  const pageDesc = clip(desc, 158);
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "CreativeWork", "@id": abs(`${path}#work`), url: abs(path), name: title, headline: plain(h1), description: pageDesc, image: abs(image), inLanguage: "en",
      genre: concept ? "UI/UX concept" : "UX case study", keywords: c.tags.join(", "), author: { "@id": PERSON_ID }, creator: { "@id": PERSON_ID }, isPartOf: { "@id": SITE_ID } },
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Portfolio", item: abs("/") },
      { "@type": "ListItem", position: 2, name, item: abs(path) }] },
  ] };
  return `${head({ title: pageTitle, desc: pageDesc, path, image, imageAlt: `${name}: ${concept ? "concept" : "case study"} by ${profile.brand}`, type: "article", ld, preload: c.theme === "sf" ? ["pxiByp8kv8JHgFVrLEj6Z1xlFd2JQEk", "pxiEyp8kv8JHgFVrJJfecnFHGPc"].map((f) => `${GF}poppins/v24/${f}.woff2`) : [] })}
${header(r)}
<main class="case${c.theme ? ` theme-${c.theme}` : ""}" id="main">
  ${c.hero ? caseHero(c, { r, name, h1, summary, eyebrow, feat }) : `<div class="wrap case-head canvas-pad">
    <nav class="crumbs label" aria-label="Breadcrumb"><a href="${r}index.html#work">Work</a><span aria-hidden="true">/</span><span aria-current="page">${esc(name)}</span></nav>
    <p class="frame rise"><span>${String(keys.indexOf(key) + 1).padStart(2, "0")}</span> ${eyebrow.map(esc).join(" · ")}</p>
    ${feat && feat.logo ? `<p class="prod-logo rise" style="--d:40ms"><img src="${r}${esc(withVer(feat.logo))}" alt="${esc(feat.name)} logo" decoding="async"></p>` : ""}
    ${feat ? `<p class="case-prod rise" style="--d:60ms"><b>${esc(feat.name)}</b><span>${esc(feat.what)}</span></p>` : ""}
    <h1 class="case-h1 rise" style="--d:80ms">${rich(h1)}</h1>
    ${summary && summary !== plain(h1) ? `<p class="case-sum rise" style="--d:160ms">${esc(summary)}</p>` : ""}
    ${!c.lead && !feat && c.tags.length ? `<ul class="cs-chips rise" style="--d:200ms">${c.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
  </div>`}
  <div class="wrap">
    ${c.hero ? "" : `<figure class="case-cover rise${feat && ["payroll", "educonnect"].includes(feat.visual.demo) ? " is-banner" : ""}" style="--d:240ms">${feat && ["payroll", "educonnect"].includes(feat.visual.demo)
      ? visual(feat.visual, r)
      : coverSrc
      ? `<img ${pic(r, coverSrc, WIDE)} alt="${esc(feat.visual.alt)}" width="1600" height="1000" decoding="async" fetchpriority="high">`
      : `<img ${pic(r, `work/${thumb(proj.cover || key + ".png")}`, WIDE)} alt="" width="1200" height="1200" decoding="async" fetchpriority="high">`}</figure>`}
    ${briefCard(briefs[key])}
    <dl class="case-meta reveal">${meta.map(([k, v]) => `<div><dt class="label">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    ${(feat && !c.hero) || tldr ? `<section class="glance reveal" aria-label="At a glance">
      ${feat && !c.hero ? outcomes(feat.outcomes) : ""}
      ${tldr ? `<dl class="tldr${tldr.length === 2 ? " two" : ""}">${tldr.map(([k, v]) => `<div><dt class="label">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
    </section>` : ""}
    <div class="case-body${chapters.length > 2 ? " has-toc" : ""}">
      ${chapters.length > 2 ? `<nav class="toc" aria-label="Chapters"><p class="label">Chapters</p><ol>${chapters.map((h) => `<li><a href="#${slug(h)}">${esc(h)}</a></li>`).join("")}</ol></nav>` : ""}
      <article class="cs">${units.map(render).join("\n")}
      ${(c.links || []).length ? `<div class="cs-links">${c.links.map(([l, h]) => `<a class="btn ghost" href="${esc(h)}" target="_blank" rel="noopener">${esc(l)} ↗${newTab}</a>`).join("")}</div>` : ""}</article>
    </div>
    <section class="cs-cta night reveal">
      ${frame("→", "Hiring a product designer?")}
      <h2 class="krona">Let's talk about <em>your product.</em></h2>
      <p>Open to Senior Product Designer, Product Designer and UI/UX roles. Immediate joiner, open to relocation or remote work.</p>
      <div class="contact-act"><a class="btn light" href="${mailto}">Email me</a>${resumeLink(r, "btn ghost-light", "Download resume")}<a class="btn ghost-light" href="${linkedin}" target="_blank" rel="noopener">LinkedIn ↗${newTab}</a><a class="btn ghost-light sn-btn" href="${behanceProfile}" target="_blank" rel="noopener"><span class="sn-ic-s" aria-hidden="true">${behanceIcon}</span>Behance ↗${newTab}</a></div>
    </section>
    <a class="next-case reveal" href="${nextKey}.html"><span class="label">Next case study</span><strong class="krona">${esc(nextTitle)}</strong><i aria-hidden="true">→</i></a>
  </div>
</main>
${footer(r)}`;
};

const archive = () => {
  const items = archiveAll().map((p) => ({ p, c: framerCases[p.case] || {}, concept: isConcept(framerCases[p.case] || {}) }));
  const nClient = items.filter((x) => !x.concept).length, nConcept = items.length - nClient;
  const deck = ARCHIVE_DECK.map((k) => items.find((x) => x.p.key === k)).filter(Boolean);
  const name = (p) => SHORT[p.key] || p.title.split(":")[0];
  return `${head({ title: `Archive: more work and concepts | ${profile.brand}`, desc: "More product design work by Kavuthamraj: client projects from two days to three months, plus self-initiated concepts.", path: "/archive.html" })}
${header("")}
<main id="main" class="ax">
<section class="wrap ax-hero-wrap">
  <div class="ax-hero">
    <div class="ax-copy">
      <a class="ax-back" href="index.html#work"><span aria-hidden="true">←</span> The four flagship case studies</a>
      <p class="label ax-k">Archive · ${items.length} projects</p>
      <h1 class="krona ax-h1">Everything <em>else.</em></h1>
      <p class="ax-lede">Shorter client work, from two days to three months, and concepts kept for range. Payroll, e-commerce, healthcare onboarding and more.</p>
      <dl class="ax-stats">
        <div><dt>${items.length}</dt><dd>projects</dd></div>
        <div><dt>${nClient}</dt><dd>client projects</dd></div>
        <div><dt>${nConcept}</dt><dd>concepts</dd></div>
      </dl>
    </div>
    <div class="ax-deck" aria-hidden="true">${deck.map(({ p }, i) => `<span class="ax-dcard" style="--i:${i}"><img ${pic("", `work/${thumb(p.cover)}`, "(max-width:700px) 60vw, 360px")} alt="" width="1200" height="900" decoding="async" fetchpriority="${i === deck.length - 1 ? "high" : "low"}"><b>${esc(name(p))}</b></span>`).join("")}</div>
    <div class="ar-ticker ax-ticker" aria-hidden="true"><span>${[0, 1].map(() => items.map(({ p }) => `<i>${esc(name(p))}</i>`).join("")).join("")}</span></div>
  </div>
</section>

<section class="wrap ax-list" aria-labelledby="ax-list-t">
  <div class="ax-bar">
    <h2 class="ax-list-t" id="ax-list-t">All projects</h2>
    <div class="ax-filter" role="group" aria-label="Filter projects">
      <button type="button" aria-pressed="true" data-f="all">All <span>${items.length}</span></button>
      <button type="button" aria-pressed="false" data-f="client">Client work <span>${nClient}</span></button>
      <button type="button" aria-pressed="false" data-f="concept">Concepts <span>${nConcept}</span></button>
    </div>
  </div>
  <ol class="ax-grid">
    ${items.map(({ p, c, concept }, i) => `<li class="ax-item reveal" data-kind="${concept ? "concept" : "client"}" style="--d:${(i % 3) * 70}ms">
      <a class="ax-card" href="work/${esc(p.case)}.html">
        <span class="ax-img"><img ${pic("", `work/${thumb(p.cover)}`, "(max-width:700px) 92vw, (max-width:1100px) 46vw, 380px")} alt="" width="1200" height="900" loading="lazy" decoding="async"><span class="ax-kind${concept ? " is-concept" : ""}">${concept ? "Concept" : "Client work"}</span></span>
        <span class="ax-body">
          <span class="ax-meta"><span class="ax-num">${String(i + 1).padStart(2, "0")}</span>${esc([concept ? "" : c.client, durText(c.duration)].filter(Boolean).join(" · ") || "Client project")}</span>
          <strong>${esc(p.title)}</strong>
          <span class="ax-tags">${p.tags.slice(0, 3).map((t) => `<em>${esc(t)}</em>`).join("")}</span>
        </span>
        <i class="ax-go" aria-hidden="true">→</i>
      </a>
    </li>`).join("\n    ")}
  </ol>
</section>

<section class="wrap ax-end">
  <div class="ax-end-in">
    <p class="label">Start with the best</p>
    <h2 class="krona">Four flagship <em>case studies.</em></h2>
    <ul>${homeFeatured.map((f) => `<li><a href="${esc(f.href)}">${f.logo ? `<img src="${esc(withVer(f.logo))}" alt="" loading="lazy" decoding="async">` : ""}<span><b>${esc(f.name)}</b><small>${esc(f.what)}</small></span><i aria-hidden="true">→</i></a></li>`).join("")}</ul>
  </div>
</section>
</main>
<script>
(() => {
  const btns = document.querySelectorAll(".ax-filter button"), items = document.querySelectorAll(".ax-item");
  btns.forEach((b) => b.addEventListener("click", () => {
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    items.forEach((it) => { it.hidden = b.dataset.f !== "all" && it.dataset.kind !== b.dataset.f; });
  }));
  // a soft spotlight that follows the pointer across each card
  document.querySelectorAll(".ax-card").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px");
  }));
})();
</script>
${footer("")}`;
};

// The 30-second summary card: shared by the generated case pages and the hand-built Cyberdine page.
const briefCard = (b) => b ? `<div class="brief" role="region" aria-labelledby="brief-t" style="--brief-acc:${esc(b.acc)}">
  <h2 class="brief-k" id="brief-t">The 30-second summary</h2>
  <dl class="brief-g">
    <div><dt>Problem</dt><dd>${esc(b.problem)}</dd></div>
    <div><dt>My role</dt><dd>${esc(b.role)}</dd></div>
    <div class="brief-dec"><dt>2 key decisions</dt><dd><ol>${b.decisions.map((d) => `<li>${esc(d)}</li>`).join("")}</ol></dd></div>
    <div><dt>Outcome</dt><dd>${esc(b.outcome)}</dd></div>
  </dl>
</div>` : "";

const notFound = () => `${head({ title: `Page not found | ${profile.brand}`, desc: "This page does not exist.", path: "/404.html", noindex: true })}
${header("")}
<main class="case" id="main"><div class="wrap case-head canvas-pad"><p class="frame"><span>404</span> Not found</p><h1 class="case-h1">This frame <em>doesn't exist.</em></h1><p class="case-sum"><a class="arrow-link" href="index.html">Back to the portfolio <span>→</span></a></p></div></main>
${footer("")}`;

// A private interview assignment lives outside the public repository (private/, ignored by git). scripts/lock.mjs
// runs this build with EXPORT_PRIVATE=1 to render its page, then encrypts it into static/private/assignment.enc.
// The site publishes only that encrypted file and a card in the home page's concepts list that opens a password
// dialog (static/main.js). The card is a button: no page, link, meta tag, sitemap entry or structured data exists for it.
const PRIVATE = ROOT + "private/assignment/";
const hasPrivate = existsSync(STATIC + "private/assignment.enc") && existsSync(STATIC + "work/covers/assignment-preview.webp");
const privateCard = () => hasPrivate ? `<li><button class="concept locked" type="button" data-private="assignment.enc" aria-haspopup="dialog">
          <span class="concept-img"><img src="${withVer("work/covers/assignment-preview.webp")}" alt="" width="960" height="540" loading="lazy" decoding="async"><span class="concept-time">Desktop app · 2 days</span><svg class="lock-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg></span>
          <span class="concept-body"><strong>Interview assignment</strong><span>Private · password on request</span></span>
        </button></li>` : "";
if (process.env.EXPORT_PRIVATE) {
  framerCases.assignment = (await import(PRIVATE + "case.mjs")).default;
  const html = fcPage("assignment");
  writeFileSync(PRIVATE + "export.html", html.slice(html.indexOf("<main"), html.indexOf("</main>") + 7));
  process.exit(0);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT + "work", { recursive: true });
// Headlines longer than four words read faster in sentence case than in capitals: they get the "long" class.
const sentenceCase = (html) => html.replace(/<(h[123]) class="([^"]*\b(?:h2|case-h1|hero-lead|cs-h2)\b[^"]*)"([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, cls, rest, inner) =>
  inner.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length > 4 ? `<${tag} class="${cls} long"${rest}>${inner}</${tag}>` : m);
writeFileSync(OUT + "index.html", sentenceCase(home()));
for (const k of Object.keys(framerCases)) writeFileSync(OUT + `work/${k}.html`, sentenceCase(fcPage(k)));
// Cyberdine's case study is its own hand-built page (src/cyberdine-case.html); its images are in static/work/cyberdine-case
writeFileSync(OUT + "work/cyberdine.html", readFileSync(ROOT + "src/cyberdine-case.html", "utf8")
  .replace("<!--BRIEF-->", briefCard(briefs.cyberdine))
  .replace("</style>", readFileSync(STATIC + "brief.css", "utf8") + "</style>"));
writeFileSync(OUT + "404.html", notFound());
writeFileSync(OUT + "archive.html", sentenceCase(archive()));
const ICONS = ["favicon.ico", "favicon-32.png", "favicon-96.png", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "og-image.jpg"];
for (const f of ["main.js", "profile.webp", "profile-portrait.jpg", ...ICONS]) cpSync(STATIC + f, OUT + f);
// the deployed stylesheet drops comments and spare whitespace (strings and url()s in it hold no such runs)
writeFileSync(OUT + "styles.css", (readFileSync(STATIC + "styles.css", "utf8") + readFileSync(STATIC + "brief.css", "utf8")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{};,>])\s*/g, "$1").replace(/;}/g, "}").trim());
// resume.pdf stays published too, so links shared before the rename keep working.
if (hasResume) for (const f of [resumeFile, "resume.pdf"]) cpSync(STATIC + "resume.pdf", OUT + f);
cpSync(STATIC + "logos", OUT + "logos", { recursive: true });
cpSync(STATIC + "work", OUT + "work", { recursive: true, filter: (src) => !/[\\/]work[\\/][^\\/]+\.(png|webp)$/.test(src) });
// Crawl files, all on the canonical origin. The 404 page is noindex and left out of the sitemap.
writeFileSync(OUT + "robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${abs("/sitemap.xml")}\n`);
const urls = ["/", "/archive.html", ...ORDER.filter((k) => framerCases[k]).map((k) => `/work/${k}.html`)];
writeFileSync(OUT + "sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${abs(u)}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(OUT + "site.webmanifest", JSON.stringify({
  name: `${profile.brand}, Product Design Portfolio`, short_name: profile.short, start_url: "/", display: "browser",
  background_color: "#f3efe8", theme_color: "#f3efe8",
  icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
}, null, 2) + "\n");
// llms.txt: a plain-text map of the portfolio for AI tools that read it (a courtesy, not a ranking signal).
const caseLine = (k) => { const pr = projects.find((p) => p.case === k) || {}; const c = framerCases[k]; const t = pr.title || c.title;
  return `- [${t.replace(/^Case Study:\s*/i, "")}](${abs(`/work/${k}.html`)}): ${clip(c.summary || pr.summary || SUMMARIES[k] || "", 150)}`; };
writeFileSync(OUT + "llms.txt", `# ${profile.brand} (${profile.name})

> ${homeDesc}

Based in Tiruppur, India. ${profile.availability}. Contact: ${profile.email}. Résumé: ${abs(`/${resumeFile}`)}

## Featured case studies
${homeFeatured.map((f) => caseLine(f.key)).join("\n")}

## More work and concepts
${ORDER.filter((k) => framerCases[k] && !HOME_KEYS.includes(k)).map(caseLine).join("\n")}

## Profiles
${profile.links.map((l) => `- [${l.label}](${l.href})`).join("\n")}
`);
if (testimonials.some((t) => t.placeholder)) console.warn("WARNING: placeholder testimonials are still in src/data.mjs. Replace them before going live.");
console.log(`Built ${urls.length + 1} pages → dist/`);

// Figma activity grid: every month since Jul 2021 is filled; shades are decorative, not counts.
function heatRows() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const now = new Date();
  return [2021, 2022, 2023, 2024, 2025, 2026].map((y) => ({
    y,
    cells: Array.from({ length: 12 }, (_, m) => {
      if (y === 2021 && m < 6) return 0;
      if (y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth())) return -1;
      return Math.min(4, 1 + Math.floor(rnd() * 3 + (y - 2021) * 0.3));
    }),
  }));
}

// Experience helpers: "Sep 2025 to present" -> "1 yr 2 mos"; total years since the first role.
function xpParse(t) {
  if (/present/i.test(t)) { const n = new Date(); return n.getFullYear() * 12 + n.getMonth(); }
  const [m, y] = t.trim().split(" ");
  return Number(y) * 12 + "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(m) / 3;
}
function xpDuration(dates) {
  const [a, b] = dates.split(" to ");
  const n = xpParse(b) - xpParse(a) + 1, y = Math.floor(n / 12), m = n % 12;
  return [y ? `${y} yr${y > 1 ? "s" : ""}` : "", m ? `${m} mo${m > 1 ? "s" : ""}` : ""].filter(Boolean).join(" ");
}
function xpYears() {
  const first = Math.min(...experience.map((e) => xpParse(e.dates.split(" to ")[0])));
  return Math.floor((xpParse("present") - first) / 12);
}

// Last step: drop CSS rules that no built page or script can match.
{
  const { pruneCss } = await import("./prune-css.mjs");
  const r = pruneCss(OUT);
  console.log(`CSS: ${Math.round(r.before / 1024)}KB → ${Math.round(r.after / 1024)}KB, ${r.removed} unused rules removed`);
}
