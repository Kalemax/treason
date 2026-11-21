// Renders the card / coin art gallery to a static HTML file — no dev server needed.
//   npm run gallery        -> preview/gallery.html
// Open it (or screenshot it) to check artwork at every size it is used.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { CardGallery } from "../components/dev/CardGallery";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// Same sheets, same order as app/layout.tsx.
const sheets = ["theme", "cards", "coins", "topbar", "reference", "home", "lobby", "table", "prompt", "fx"];
const css = sheets.map((s) => readFileSync(join(root, "app/styles", `${s}.css`), "utf8")).join("\n");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Treason art gallery</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=Cinzel+Decorative:wght@700;900&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>:root{--font-display:"Cinzel";--font-logo:"Cinzel Decorative";--font-body:"Inter"}
${css}</style>
</head>
<body>${renderToStaticMarkup(<CardGallery />)}</body>
</html>`;

const out = join(root, "preview");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "gallery.html"), html);
console.log(`wrote ${join(out, "gallery.html")}`);
