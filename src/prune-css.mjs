// Removes CSS rules that cannot match anything on the built site. A selector stays when every class and id it names
// appears somewhere in the built pages or main.js (as a word, or as a prefix main.js joins at runtime, like "p-" + key).
// Runs on the minified stylesheet after every page is written. At-rules other than @media/@supports are kept as they are.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

export function pruneCss(outDir) {
  const files = walk(outDir).filter((p) => /\.(html|js)$/.test(p));
  const text = files.map((p) => readFileSync(p, "utf8")).join("\n");
  const words = new Set(text.match(/[A-Za-z_][\w-]*/g));
  const js = readFileSync(join(outDir, "main.js"), "utf8");
  const prefixes = [...js.matchAll(/["'`]([a-z][\w-]*-)["'`]\s*\+|`([a-z][\w-]*-)\$\{/g)].map((m) => m[1] || m[2]);
  const known = (t) => words.has(t) || prefixes.some((p) => t.startsWith(p));
  // tokens inside :is(), :where(), :not() and :has() are alternatives or exclusions, so they never decide removal
  const stripGroups = (sel) => { let out = "", d = 0; for (let i = 0; i < sel.length; i++) { const m = d === 0 && sel.slice(i).match(/^:(is|where|not|has)\(/); if (m) { d = 1; i += m[0].length - 1; continue; } if (d) { if (sel[i] === "(") d++; else if (sel[i] === ")") d--; continue; } out += sel[i]; } return out; };
  const keepSel = (sel) => [...stripGroups(sel).matchAll(/[.#](-?[_a-zA-Z][\w-]*)/g)].every((m) => known(m[1]));
  const splitTop = (s) => { const out = []; let d = 0, cur = ""; for (const c of s) { if (c === "(") d++; if (c === ")") d--; if (c === "," && !d) { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out; };

  let removed = 0;
  const parse = (css) => {
    let i = 0, out = "";
    while (i < css.length) {
      const open = css.indexOf("{", i);
      if (open < 0) { out += css.slice(i); break; }
      const prelude = css.slice(i, open).trim();
      // find the matching close brace
      let d = 1, j = open + 1;
      while (j < css.length && d) { if (css[j] === "{") d++; else if (css[j] === "}") d--; j++; }
      const body = css.slice(open + 1, j - 1);
      if (/^@(media|supports|container|layer)\b/.test(prelude)) {
        const inner = parse(body);
        if (inner.trim()) out += `${prelude}{${inner}}`;
      } else if (prelude.startsWith("@")) {
        out += `${prelude}{${body}}`;
      } else {
        const sels = splitTop(prelude).filter((s) => keepSel(s));
        if (sels.length) out += `${sels.join(",")}{${body}}`; else removed++;
      }
      i = j;
    }
    return out;
  };

  const path = join(outDir, "styles.css"), before = readFileSync(path, "utf8"), after = parse(before);
  writeFileSync(path, after);
  return { before: before.length, after: after.length, removed };
}
