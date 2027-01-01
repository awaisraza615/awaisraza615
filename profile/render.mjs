import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";
import * as icons from "simple-icons";
import subsetFont from "subset-font";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const config = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8"));
const dataUrl = new URL("./data/github.json", import.meta.url);
const data = existsSync(dataUrl) ? JSON.parse(await readFile(dataUrl, "utf8")) : null;

const sample = {
  fetchedAt: null,
  calendar: {
    totalContributions: 1248,
    weeks: Array.from({ length: 52 }, (_, w) => ({
      contributionDays: Array.from({ length: 7 }, (_, d) => {
        const date = new Date(Date.UTC(2026, 0, 1 + w * 7 + d));
        return {
          date: date.toISOString().slice(0, 10),
          contributionCount: (w * 7 + d) % 11 === 0 ? 0 : ((w + d) % 7) + 1,
          weekday: d
        };
      })
    }))
  },
  commits: 684,
  pullRequests: 72,
  issues: 31,
  stars: 46,
  repos: 18,
  followers: 96,
  languages: [
    { name: "JavaScript", size: 4200 },
    { name: "TypeScript", size: 3100 },
    { name: "Python", size: 2200 },
    { name: "HTML", size: 900 },
    { name: "CSS", size: 700 }
  ]
};
const github = data || sample;
const isSample = !data;

const palette = {
  light: {
    card: "#FBF3EC", border: "#EAD3CC", text: "#1E0B0C", secondary: "#7A5E5A",
    empty: "#F1E2DD", shades: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"]
  },
  dark: {
    card: "#140A0B", border: "#2E1A1C", text: "#FBF3EC", secondary: "#A98F8B",
    empty: "#24100F", shades: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"]
  }
};

const fontPath = new URL("./JetBrainsMono.ttf", import.meta.url);
const fontBuffer = await readFile(fontPath);

async function fontFace(text) {
  const subset = await subsetFont(fontBuffer, text, { targetFormat: "woff2", noHinting: true });
  return `@font-face{font-family:'JM';src:url(data:font/woff2;base64,${subset.toString("base64")}) format('woff2');font-weight:400 700;font-display:block}`;
}

function esc(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function cssAnimations(duration = 12) {
  return `
    <style>
      @keyframes pop{0%,3%{opacity:0}68%,70%{opacity:1}72%,80%{opacity:0}84%,100%{opacity:1}}
      @keyframes popBack{0%,82%,100%{opacity:1}84%,96%{opacity:0}}
      @keyframes sweep{0%,8%{transform:translateX(-140px);opacity:0}12%{opacity:.7}30%{opacity:0}100%{opacity:0}}
      .pop{transform-box:fill-box;transform-origin:center;animation:pop ${duration}s cubic-bezier(.2,.8,.2,1) infinite}
      .sweep{animation:sweep ${duration}s ease-in-out infinite}
      @media(prefers-reduced-motion:reduce){.pop,.sweep{animation:none!important}.pop{opacity:1}.sweep{display:none}}
    </style>`;
}

function baseSvg(width, height, mode, text, body) {
  const p = palette[mode];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  ${cssAnimations()}
  <style>${fontFace ? "" : ""}</style>
  <rect width="${width}" height="${height}" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
  ${body}
</svg>`;
}

async function fontStyle(text) {
  return await fontFace(text);
}

function textElement(x, y, value, size = 18, colorName = "text", weight = 400, anchor = "start") {
  return `<text x="${x}" y="${y}" fill="${colorName}" font-family="JM,monospace" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${esc(value)}</text>`;
}

function sampleLabel(p) {
  return isSample ? `<rect x="18" y="18" width="108" height="26" rx="13" fill="${p.border}"/><text x="72" y="36" fill="${p.secondary}" font-family="JM,monospace" font-size="12" text-anchor="middle">Sample data</text>` : "";
}

function pixelName(name, x, y, p, scale = 7) {
  const patterns = {
    A:["01110","10001","10001","11111","10001","10001","10001"],
    B:["11110","10001","10001","11110","10001","10001","11110"],
    C:["01111","10000","10000","10000","10000","10000","01111"],
    D:["11110","10001","10001","10001","10001","10001","11110"],
    E:["11111","10000","10000","11110","10000","10000","11111"],
    F:["11111","10000","10000","11110","10000","10000","10000"],
    G:["01111","10000","10000","10111","10001","10001","01111"],
    H:["10001","10001","10001","11111","10001","10001","10001"],
    I:["11111","00100","00100","00100","00100","00100","11111"],
    J:["00111","00010","00010","00010","10010","10010","01100"],
    K:["10001","10010","10100","11000","10100","10010","10001"],
    L:["10000","10000","10000","10000","10000","10000","11111"],
    M:["10001","11011","10101","10101","10001","10001","10001"],
    N:["10001","11001","10101","10011","10001","10001","10001"],
    O:["01110","10001","10001","10001","10001","10001","01110"],
    P:["11110","10001","10001","11110","10000","10000","10000"],
    Q:["01110","10001","10001","10001","10101","10010","01101"],
    R:["11110","10001","10001","11110","10100","10010","10001"],
    S:["01111","10000","10000","01110","00001","00001","11110"],
    T:["11111","00100","00100","00100","00100","00100","00100"],
    U:["10001","10001","10001","10001","10001","10001","01110"],
    V:["10001","10001","10001","10001","10001","01010","00100"],
    W:["10001","10001","10001","10101","10101","10101","01010"],
    X:["10001","10001","01010","00100","01010","10001","10001"],
    Y:["10001","10001","01010","00100","00100","00100","00100"],
    Z:["11111","00001","00010","00100","01000","10000","11111"]
  };
  const letters = name.toUpperCase().slice(0, 8).split("");
  let out = "";
  letters.forEach((letter, li) => {
    const pattern = patterns[letter] || patterns["A"];
    pattern.forEach((row, ry) => {
      [...row].forEach((bit, rx) => {
        if (bit === "1") {
          const px = x + (li * 6 + rx) * scale;
          const py = y + ry * scale;
          const delay = (li * 6 + rx) * 0.045;
          out += `<rect class="pop" style="animation-delay:${delay}s" x="${px}" y="${py}" width="${scale - 1}" height="${scale - 1}" rx="1.5" fill="${p.shades[3]}"/>`;
        }
      });
    });
  });
  return out;
}

async function headerCard(mode) {
  const p = palette[mode];
  const photoUrl = new URL(config.photo, new URL("./", import.meta.url));
  const photoPath = existsSync(photoUrl) ? fileURLToPath(photoUrl) : fileURLToPath(new URL("../avatar.jpeg", import.meta.url));
  const { data: raw, info } = await sharp(photoPath)
    .resize(40, 40, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let squares = "";
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const i = (y * 40 + x) * info.channels;
      const r = raw[i], g = raw[i + 1], b = raw[i + 2];
      const lum = (r * 299 + g * 587 + b * 114) / 1000;
      const blueBackground = b > r * 1.08 && b > g * 1.08 && b > 90;
      if (blueBackground) continue;
      let shade;
      if (lum < 55) shade = 0;
      else if (lum < 95) shade = 1;
      else if (lum < 140) shade = 2;
      else if (lum < 185) shade = 3;
      else shade = 4;
      const px = 48 + x * 8;
      const py = 70 + y * 8;
      squares += `<rect class="pop" style="animation-delay:${((x + y) % 40) * 0.025}s" x="${px}" y="${py}" width="7" height="7" rx="1.5" fill="${p.shades[shade]}"/>`;
    }
  }
  const titleText = esc(config.name);
  const roleText = esc(config.role);
  const locationText = esc(config.location);
  const fontCSS = await fontStyle(`${titleText}${roleText}${locationText}`);
  const name = pixelName(config.name, 510, 58, p, 7);
  const role = textElement(510, 296, config.role, 20, p.text, 600);
  const location = textElement(510, 336, `@ ${config.location}`, 16, p.secondary, 400);
  const username = textElement(510, 374, `github.com/${config.username}`, 14, p.secondary, 400);
  return baseSvg(1280, 420, mode, "", `
    <style>${fontCSS}</style>
    ${squares}
    ${name}
    <rect class="sweep" x="510" y="58" width="45" height="49" rx="4" fill="#fff" opacity=".16"/>
    ${role}
    ${location}
    ${username}
  `.replaceAll('fill="#1E0B0C"', `fill="${p.text}"`).replaceAll('fill="#7A5E5A"', `fill="${p.secondary}"`));
}

async function aboutCard(mode) {
  const p = palette[mode];
  const fontCSS = await fontStyle(config.about.join(" ") + " HEAD -> main 2026 commit");
  let lines = "";
  config.about.slice(0, 4).forEach((message, i) => {
    const y = 92 + i * 64;
    const hash = [...message].reduce((a, c) => ((a * 31) + c.charCodeAt(0)) >>> 0, 7).toString(16).slice(0, 7).padEnd(7, "0");
    const date = ["Today", "This week", "Last month", "2024"][i];
    lines += `<rect class="pop" style="animation-delay:${i * 0.18}s" x="70" y="${y - 11}" width="12" height="12" rx="3" fill="${p.shades[3]}"/>
      <line class="pop" style="animation-delay:${i * 0.18}s" x1="76" y1="${y + 1}" x2="76" y2="${y + 64}" stroke="${p.border}" stroke-width="3"/>
      <text x="112" y="${y}" fill="${p.secondary}" font-family="JM,monospace" font-size="14">${hash}</text>
      <text x="230" y="${y}" fill="${p.text}" font-family="JM,monospace" font-size="17" font-weight="600">${esc(message)}${i === 0 ? " (HEAD -> main)" : ""}</text>
      <text x="1190" y="${y}" fill="${p.secondary}" font-family="JM,monospace" font-size="14" text-anchor="end">${date}</text>`;
  });
  return baseSvg(1280, 340, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="50" fill="${p.text}" font-family="JM,monospace" font-size="20" font-weight="700">git log --graph</text>
    ${lines}`);
}

function iconFor(name) {
  const aliases = {
    openai: "openai",
    linkedin: "linkedin",
    github: "github",
    instagram: "instagram",
    email: "email",
    java: "openjdk",
    "c++": "cplusplus",
    android: "android",
    xcode: "xcode"
  };
  const normalized = aliases[name.toLowerCase()] ||
    name.toLowerCase().replace(/[^a-z0-9]/g, "");

  for (const [exportName, icon] of Object.entries(icons)) {
    if (!icon || typeof icon !== "object" || typeof icon.path !== "string") continue;
    const exportNormalized = exportName
      .replace(/^si/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const titleNormalized = String(icon.title || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    if (exportNormalized === normalized || titleNormalized === normalized) return icon;
  }
  return null;
}

async function stackCard(mode) {
  const p = palette[mode];
  const names = config.stack.slice(0, 16);
  const fontCSS = await fontStyle(names.join(" "));
  let tiles = "";
  names.forEach((name, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    const x = 49 + col * 150, y = 78 + row * 138;
    const icon = iconFor(name);
    let logo = `<circle cx="${x + 75}" cy="${y + 42}" r="22" fill="${p.border}"/><path d="M${x + 63} ${y + 42}h24M${x + 75} ${y + 30}v24" stroke="${p.secondary}" stroke-width="3"/>`;
    if (name === "OpenAI") {
      logo = `<g fill="none" stroke="${p.text}" stroke-width="4" stroke-linejoin="round">
        <path d="M${x + 58} ${y + 28}l17-10 17 10v20l-17 10-17-10z"/>
        <path d="M${x + 58} ${y + 28}l17 10 17-10M${x + 75} ${y + 38}v20"/>
      </g>`;
    }
    if (icon) {
      logo = `<g transform="translate(${x + 52} ${y + 19}) scale(1.45)"><path d="${icon.path}" fill="${p.text}"/></g>`;
    }
    tiles += `<g class="pop" style="animation-delay:${i * 0.08}s">
      <rect x="${x}" y="${y}" width="132" height="120" rx="12" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
      ${logo}
      <text x="${x + 66}" y="${y + 96}" fill="${p.text}" font-family="JM,monospace" font-size="13" text-anchor="middle">${esc(name)}</text>
    </g>`;
  });
  return baseSvg(1280, 380, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="48" fill="${p.text}" font-family="JM,monospace" font-size="20" font-weight="700">stack</text>${tiles}`);
}

async function statsCard(mode) {
  const p = palette[mode];
  const stats = [
    ["commits", github.commits],
    ["PRs", github.pullRequests],
    ["issues", github.issues],
    ["stars", github.stars],
    ["repos", github.repos]
  ];
  const fontCSS = await fontStyle(stats.map(s => s.join("")).join(" "));
  const max = Math.max(...stats.map(s => s[1]), 1);
  let bars = "";
  stats.forEach((s, i) => {
    const x = 48 + i * 112;
    const logh = s[1] === 0
      ? 18
      : 42 + Math.log10(s[1] + 1) / Math.log10(max + 1) * 198;
    const blockCount = Math.max(2, Math.round(logh / 18));
    bars += `<text x="${x + 38}" y="${294 - logh}" fill="${p.text}" font-family="JM,monospace" font-size="16" font-weight="700" text-anchor="middle">${s[1]}</text>`;
    for (let b = 0; b < blockCount; b++) {
      bars += `<rect class="pop" style="animation-delay:${i * 0.12 + b * 0.035}s" x="${x}" y="${300 - b * 18}" width="76" height="14" rx="3" fill="${p.shades[Math.min(4, b % 5)]}"/>`;
    }
    bars += `<text x="${x + 38}" y="342" fill="${p.secondary}" font-family="JM,monospace" font-size="13" text-anchor="middle">${s[0]}</text>`;
  });
  return baseSvg(630, 380, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="48" fill="${p.text}" font-family="JM,monospace" font-size="20" font-weight="700">stats</text>${sampleLabel(p)}${bars}`);
}

async function languagesCard(mode) {
  const p = palette[mode];
  const langs = github.languages.slice(0, 5);
  const total = langs.reduce((sum, l) => sum + l.size, 0) || 1;
  const percents = langs.map(l => ({ ...l, pct: Math.round(l.size / total * 100) }));
  const fontCSS = await fontStyle(percents.map(l => l.name + l.pct).join(" "));
  let squares = "";
  let filled = 0;
  percents.forEach((l, li) => {
    for (let n = 0; n < l.pct && filled < 100; n++, filled++) {
      const x = 42 + (filled % 10) * 24;
      const y = 76 + Math.floor(filled / 10) * 24;
      squares += `<rect class="pop" style="animation-delay:${filled * 0.018}s" x="${x}" y="${y}" width="20" height="20" rx="4" fill="${p.shades[Math.min(4, li + 1)]}"/>`;
    }
  });
  let legend = "";
  percents.forEach((l, i) => {
    legend += `<rect x="330" y="${82 + i * 42}" width="12" height="12" rx="3" fill="${p.shades[Math.min(4, i + 1)]}"/>
      <text x="354" y="${93 + i * 42}" fill="${p.text}" font-family="JM,monospace" font-size="14">${esc(l.name)}</text>
      <text x="590" y="${93 + i * 42}" fill="${p.secondary}" font-family="JM,monospace" font-size="14" text-anchor="end">${l.pct}%</text>`;
  });
  return baseSvg(630, 380, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="48" fill="${p.text}" font-family="JM,monospace" font-size="20" font-weight="700">languages</text>${sampleLabel(p)}${squares}${legend}`);
}

async function streakCard(mode) {
  const p = palette[mode];
  const calendar = github.calendar?.weeks || sample.calendar.weeks;
  const days = calendar.flatMap(w => w.contributionDays);
  const fontCSS = await fontStyle(days.map(d => d.date).join(" ") + "streak contributions total longest");
  let squares = "";
  let monthLabels = "";
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let lastMonth = -1;
  calendar.forEach((week, weekIndex) => {
    const firstDay = week.contributionDays?.[0]?.date;
    if (!firstDay) return;
    const month = new Date(`${firstDay}T00:00:00Z`).getUTCMonth();
    if (month !== lastMonth) {
      monthLabels += `<text x="${42 + weekIndex * 14}" y="74" fill="${p.secondary}" font-family="JM,monospace" font-size="11">${monthNames[month]}</text>`;
      lastMonth = month;
    }
  });
  let longestStart = 0, longestLength = 0, run = 0, runStart = 0;
  days.forEach((day, i) => {
    if (day.contributionCount > 0) {
      if (run === 0) runStart = i;
      run++;
      if (run > longestLength) {
        longestLength = run;
        longestStart = runStart;
      }
    } else {
      run = 0;
    }
  });
  for (let i = 0; i < 365 && i < days.length; i++) {
    const week = Math.floor(i / 7), day = i % 7;
    const x = 42 + week * 14;
    const y = 88 + day * 14;
    const count = days[i]?.contributionCount || 0;
    const shade = count === 0 ? p.empty : p.shades[Math.min(4, Math.ceil(count / 3))];
    const inLongest = i >= longestStart && i < longestStart + longestLength;
    const highlightDelay = inLongest ? 2.5 + (i - longestStart) * 0.16 : i * 0.012;
    const highlightShade = inLongest ? p.shades[4] : shade;
    squares += `<rect class="pop" style="animation-delay:${highlightDelay}s" x="${x}" y="${y}" width="11" height="11" rx="2" fill="${highlightShade}"/>`;
  }
  const total = github.calendar?.totalContributions ?? sample.calendar.totalContributions;
  let current = 0;
  const longest = longestLength;
  for (let i = days.length - 1; i >= 0 && days[i]?.contributionCount > 0; i--) current++;
  const longestEnd = longestStart + longest - 1;
  const formatDate = (index) => days[index]?.date
    ? new Date(`${days[index].date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    : "";
  const stats = [
    ["total contributions", total],
    ["current streak", `${current} days`],
    ["longest streak", `${longest} days`]
  ];
  let right = "";
  stats.forEach((s, i) => {
    const y = 145 + i * 78;
    const date = i === 0 ? "" : i === 1
      ? `through ${formatDate(days.length - 1)}`
      : `${formatDate(longestStart)} – ${formatDate(longestEnd)}`;
    right += `<text x="800" y="${y}" fill="${p.text}" font-family="JM,monospace" font-size="28" font-weight="700">${s[1]}</text>
      <text x="800" y="${y + 25}" fill="${p.secondary}" font-family="JM,monospace" font-size="14">${esc(s[0])}</text>
      ${date ? `<text x="800" y="${y + 48}" fill="${p.secondary}" font-family="JM,monospace" font-size="12">${esc(date)}</text>` : ""}`;
  });
  return baseSvg(1280, 400, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="48" fill="${p.text}" font-family="JM,monospace" font-size="20" font-weight="700">contribution graph</text>${sampleLabel(p)}${monthLabels}${squares}${right}`);
}

async function headingCard(mode) {
  const p = palette[mode];
  const fontCSS = await fontStyle("projects");
  return baseSvg(1280, 90, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="58" fill="${p.text}" font-family="JM,monospace" font-size="24" font-weight="700">projects</text>
    <text x="1238" y="58" fill="${p.secondary}" font-family="JM,monospace" font-size="14" text-anchor="end">selected repositories</text>`);
}

async function projectCard(project, index, mode) {
  const p = palette[mode];
  const text = [project.name, project.description, project.language, ...project.tags].join(" ");
  const fontCSS = await fontStyle(text);
  const tags = project.tags.slice(0, 3).map((tag, i) => {
    const x = 42 + i * 118;
    return `<rect x="${x}" y="206" width="108" height="30" rx="15" fill="${p.border}"/><text x="${x + 54}" y="226" fill="${p.secondary}" font-family="JM,monospace" font-size="12" text-anchor="middle">${esc(tag)}</text>`;
  }).join("");
  return baseSvg(630, 260, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="54" fill="${p.text}" font-family="JM,monospace" font-size="20" font-weight="700">${esc(project.name)}</text>
    <text x="42" y="92" fill="${p.secondary}" font-family="JM,monospace" font-size="15">${esc(project.description)}</text>
    <circle cx="48" cy="145" r="7" fill="${p.shades[3]}"/>
    <text x="64" y="151" fill="${p.text}" font-family="JM,monospace" font-size="14">${esc(project.language)}</text>
    ${tags}`);
}

async function linksCard(mode) {
  const p = palette[mode];
  const fontCSS = await fontStyle("Instagram GitHub LinkedIn Email");
  const names = ["Instagram", "GitHub", "LinkedIn", "Email"];
  let cards = "";
  names.forEach((name, i) => {
    const x = 42 + i * 306;
    const icon = iconFor(name);
    const logo = icon
      ? `<g transform="translate(${x + 42} 58) scale(1.55)"><path d="${icon.path}" fill="${p.text}"/></g>`
      : `<circle cx="${x + 68}" cy="98" r="22" fill="${p.border}"/><path d="M${x + 56} 98h24M${x + 68} 86v24" stroke="${p.secondary}" stroke-width="3"/>`;
    cards += `<g class="pop" style="animation-delay:${i * 0.12}s"><rect x="${x}" y="42" width="270" height="116" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>${logo}<text x="${x + 135}" y="126" fill="${p.text}" font-family="JM,monospace" font-size="18" font-weight="600" text-anchor="middle">${name}</text></g>`;
  });
  return baseSvg(1280, 200, mode, "", `<style>${fontCSS}</style>${cards}`);
}

async function linkCard(key, label, mode) {
  const p = palette[mode];
  const fontCSS = await fontStyle(label);
  const icon = iconFor(label);
  let logo;
  if (label === "LinkedIn") {
    logo = `<g transform="translate(92 52) scale(.82)" fill="${p.text}">
      <circle cx="42" cy="10" r="7"/>
      <rect x="35" y="24" width="14" height="34" rx="4"/>
      <path d="M57 24h13v6c5-7 15-9 21-5 7 4 9 12 9 21v12H86V48c0-7-2-11-8-11-7 0-8 6-8 12v9H57z"/>
    </g>`;
  } else if (label === "Email") {
    const gmail = iconFor("Gmail");
    logo = gmail
      ? `<g transform="translate(134 58) scale(1.10)"><path d="${gmail.path}" fill="${p.text}"/></g>`
      : `<g fill="none" stroke="${p.text}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="104" y="48" width="86" height="58" rx="10"/>
        <path d="M108 53l39 32 39-32"/>
      </g>`;
  } else if (icon) {
    logo = `<g transform="translate(126 49) scale(1.55)"><path d="${icon.path}" fill="${p.text}"/></g>`;
  } else {
    logo = `<g fill="none" stroke="${p.text}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="104" y="48" width="86" height="58" rx="18"/>
      <circle cx="147" cy="77" r="15"/>
      <circle cx="176" cy="59" r="4" fill="${p.text}" stroke="none"/>
    </g>`;
  }
  return baseSvg(294, 170, mode, "", `<style>${fontCSS}</style>
    <g class="pop"><rect x="2" y="2" width="290" height="166" rx="16" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>${logo}
    <text x="147" y="126" fill="${p.text}" font-family="JM,monospace" font-size="18" font-weight="600" text-anchor="middle">${esc(label)}</text></g>`);
}

async function footerCard(mode) {
  const p = palette[mode];
  const fontCSS = await fontStyle("git push origin main Everything up-to-date");
  let bars = "";
  for (let i = 0; i < 32; i++) {
    bars += `<rect class="pop" style="animation-delay:${i * 0.025}s" x="${490 + i * 10}" y="78" width="7" height="7" rx="2" fill="${p.shades[Math.min(4, i % 5)]}"/>`;
  }
  return baseSvg(1280, 170, mode, "", `<style>${fontCSS}</style>
    <text x="42" y="88" fill="${p.text}" font-family="JM,monospace" font-size="18">$ git push origin main</text>${bars}
    <text x="1238" y="88" fill="${p.secondary}" font-family="JM,monospace" font-size="16" text-anchor="end">Everything up-to-date</text>`);
}

async function writeCards() {
  const cardDir = new URL("./cards/", import.meta.url);
  await rm(cardDir, { recursive: true, force: true });
  await mkdir(cardDir, { recursive: true });
  const cards = {
    "header": headerCard,
    "about": aboutCard,
    "stack": stackCard,
    "stats": statsCard,
    "languages": languagesCard,
    "streak": streakCard,
    "projects-heading": headingCard,
    "links": linksCard,
    "footer": footerCard
  };
  const projectCards = config.projects.slice(0, 4);
  for (const mode of ["light", "dark"]) {
    for (const [name, maker] of Object.entries(cards)) {
      const svg = await maker(mode);
      await writeFile(new URL(`./cards/${name}-${mode}.svg`, import.meta.url), svg);
    }
    for (let i = 0; i < projectCards.length; i++) {
      const svg = await projectCard(projectCards[i], i, mode);
      await writeFile(new URL(`./cards/project-${i + 1}-${mode}.svg`, import.meta.url), svg);
    }
    for (const [key, label] of [["instagram", "Instagram"], ["github", "GitHub"], ["linkedin", "LinkedIn"], ["email", "Email"]]) {
      const svg = await linkCard(key, label, mode);
      await writeFile(new URL(`./cards/link-${key}-${mode}.svg`, import.meta.url), svg);
    }
  }
  return projectCards;
}

function picture(name, alt, width = "100%") {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${width}" alt="${esc(alt)}"></picture>`;
}

const projects = await writeCards();
const pairs = `
<p align="center">
${picture("stats", "GitHub activity statistics", "49%")}
${picture("languages", "GitHub language distribution", "49%")}
</p>
`;
const projectPairs = [];
for (let i = 0; i < projects.length; i += 2) {
  projectPairs.push(`<p align="center">
<a href="${esc(projects[i].link)}">${picture(`project-${i + 1}`, `${projects[i].name} project card`, "49%")}</a>
${projects[i + 1] ? `<a href="${esc(projects[i + 1].link)}">${picture(`project-${i + 2}`, `${projects[i + 1].name} project card`, "49%")}</a>` : ""}
</p>`);
}
const linkNames = [
  ["instagram", "Instagram"],
  ["github", "GitHub"],
  ["linkedin", "LinkedIn"],
  ["email", "Email"]
];
const links = `<p align="center">
${linkNames.map(([key, label]) => {
  const card = picture(`link-${key}`, `${label} link button`, "23%");
  const url = config.links[key];
  return url ? `<a href="${esc(url)}" aria-label="${label}">${card}</a>` : card;
}).join("\n")}
</p>`;

// Links are separate cards, as required by GitHub's SVG rules.
let linkCardButtons = "";
for (let i = 0; i < 4; i++) {
  const key = linkNames[i][0];
  linkCardButtons += "";
}

const readme = `<div align="center">

${picture("header", "Profile header with portrait and name")}
${picture("about", "Git log style about section")}
${picture("stack", "Technology stack")}
${pairs}
${picture("streak", "Contribution streak graph")}
${picture("projects-heading", "Projects section heading")}
${projectPairs.join("\n")}
${links}
${picture("footer", "Footer status")}

</div>
`;

await writeFile(new URL("../README.md", import.meta.url), readme);
console.log(`Rendered ${Object.keys(await import("node:fs")).length >= 0 ? "profile cards" : "cards"}.`);
