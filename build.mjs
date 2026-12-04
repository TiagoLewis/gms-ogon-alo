// Build da GM São Gonçalo: baixa as imagens do WordPress do Instituto Souto,
// converte para WebP no tamanho certo e gera a pasta dist/ servida pela Vercel.
import sharp from "sharp";
import { mkdir, cp, writeFile, readFile } from "node:fs/promises";
import { dirname } from "node:path";

const OUT = "dist";
const UP = "https://institutosouto.com.br/wp-content/uploads/";
const WX = "https://institutosouto.com.br/wp-content/webp-express/webp-images/uploads/";

// [origem, destino, largura, opções]
const IMGS = [
  [UP + "2026/07/ChatGPT-Image-Jul-24-2026-09_39_30-AM.png", "img/hero-desktop.webp", 1960, { q: 70 }],
  [UP + "2026/08/ChatGPT-Image-Aug-27-2026-09_49_15-AM.png", "img/hero-mobile.webp", 720, { q: 70, crop: { left: 0, top: 0, width: 978, height: 1027 } }],
  [UP + "2026/07/Design-sem-nome-53.png", "img/logo-gm-sg.webp", 240, { q: 72, crop: { left: 144, top: 17, width: 862, height: 862 }, extra: [120] }],
  [UP + "2026/07/Design-sem-nome-53.png", "img/brasao.webp", 96, { q: 80, crop: { left: 144, top: 17, width: 862, height: 862 } }],
  [UP + "2026/07/Design-sem-nome-53.png", "img/favicon.png", 64, { png: true, crop: { left: 144, top: 17, width: 862, height: 862 } }],
  [UP + "2026/07/Design-sem-nome-53.png", "img/apple-touch-icon.png", 180, { png: true, crop: { left: 144, top: 17, width: 862, height: 862 } }],
  [UP + "2026/07/ChatGPT-Image-Jul-24-2026-09_39_30-AM.png", "img/oferta-curso.webp", 640, { q: 72, crop: { left: 560, top: 0, width: 1280, height: 800 }, extra: [320] }],
  [WX + "2026/08/WhatsApp-Image-2026-08-26-at-12.16.40-1.jpeg.webp", "img/oferta-questoes.webp", 640, { q: 72, extra: [320] }],
  [WX + "2026/08/ChatGPT-Image-Aug-26-2026-11_47_29-AM-2.png.webp", "img/oferta-mentoria.webp", 640, { q: 72, extra: [320] }],
  [WX + "2026/08/ChatGPT-Image-Aug-26-2026-11_47_29-AM-3.png.webp", "img/oferta-plano.webp", 640, { q: 72, extra: [320] }],
  [WX + "2026/08/ChatGPT-Image-Aug-26-2026-11_47_29-AM-1.png.webp", "img/oferta-mapas.webp", 640, { q: 72, extra: [320] }],
  ["https://missao190.com.br/wp-content/uploads/2026/01/img-flashcards.webp", "img/oferta-flashcards.webp", 640, { q: 72, extra: [320] }],
  ["https://missao190.com.br/wp-content/uploads/2026/01/img-hackeando-a-banca.webp", "img/oferta-hackeando.webp", 640, { q: 72, extra: [320] }],
  [UP + "2026/09/bg2.webp", "img/bg-oferta.webp", 1600, { q: 62 }],
  [UP + "2026/08/ChatGPT-Image-Aug-27-2026-09_49_15-AM-2.png", "img/bg-preco.webp", 600, { q: 65 }],
  [UP + "2026/09/ChatGPT-Image-Sep-24-2026-05_35_23-PM.png", "img/prof-ismael.webp", 1400, { q: 70, extra: [800] }],
];
for (let i = 1; i <= 24; i++)
  IMGS.push([WX + `2026/09/Prancheta-${i}.png.webp`, `img/aprovados/gm-${i}.webp`, 320, { q: 70 }]);
for (const n of ["Frame-1437253672-1-1-1", "Frame-1437253672-1-1-1-1", "Frame-1437253672-1-1-2", "Frame-1437253672-1-1-3", "Frame-1437253672-1-1-4", "Frame-1437253672-1-1-5", "Frame-1437253672-1-1-6"])
  IMGS.push([UP + `2026/03/${n}.webp`, `img/aprovados/${n}.webp`, 320, { q: 70 }]);
for (const f of ["143043", "143141", "143214", "143244"])
  IMGS.push([WX + `2025/11/Screenshot-2025-11-14-${f}.png.webp`, `img/depo/${f}.webp`, 420, { q: 70 }]);

async function get(url) {
  for (let t = 1; t <= 3; t++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (build gmsaogoncalo)" } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (t === 3) throw new Error(`Falha ao baixar ${url}: ${e.message}`);
      await new Promise(res => setTimeout(res, 1500 * t));
    }
  }
}

await mkdir(OUT, { recursive: true });
await cp("index.html", `${OUT}/index.html`);
await cp("img", `${OUT}/img`, { recursive: true });
await cp("video", `${OUT}/video`, { recursive: true });

const cache = new Map();
let total = 0;
await Promise.all(IMGS.map(async ([src, dest, w, o]) => {
  if (!cache.has(src)) cache.set(src, get(src));
  let img = sharp(await cache.get(src));
  if (o.crop) img = img.extract(o.crop);
  if (o.extra) for (const ew of o.extra) {
    const eb = await (o.crop ? sharp(await cache.get(src)).extract(o.crop) : sharp(await cache.get(src))).resize({ width: ew, withoutEnlargement: true }).webp({ quality: o.q ?? 72, effort: 6 }).toBuffer();
    const ed = dest.replace(/\.webp$/, `-${ew}.webp`);
    await mkdir(dirname(`${OUT}/${ed}`), { recursive: true });
    await writeFile(`${OUT}/${ed}`, eb); total += eb.length;
  }
  img = img.resize({ width: w, withoutEnlargement: true });
  const buf = o.png ? await img.png({ compressionLevel: 9 }).toBuffer()
                    : await img.webp({ quality: o.q ?? 72, effort: 6 }).toBuffer();
  await mkdir(dirname(`${OUT}/${dest}`), { recursive: true });
  await writeFile(`${OUT}/${dest}`, buf);
  total += buf.length;
}));

// ---- fontes do Google servidas localmente (pasta fonts/), sem bloquear a renderização ----
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@700&display=swap";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
let css = (await (await fetch(FONT_CSS, { headers: { "User-Agent": UA } })).text());
// fonte larga dos titulos no estilo do video (opcional: se falhar, a pagina usa a fonte padrao)
try {
  const r = await fetch("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800&display=swap", { headers: { "User-Agent": UA } });
  if (r.ok) css += "\n" + await r.text(); else console.warn("Archivo indisponivel: HTTP " + r.status);
} catch (e) { console.warn("Archivo indisponivel: " + e.message); }
const blocks = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)].filter(m => m[1] === "latin").map(m => m[2]);
if (!blocks.length) throw new Error("Não encontrei as fontes latin no CSS do Google");
await mkdir(`${OUT}/fonts`, { recursive: true });
const saved = new Map(); let fontCss = "", preload = "";
for (const blk of blocks) {
  const url = blk.match(/url\((https:[^)]+\.woff2)\)/)[1];
  const fam = blk.match(/font-family:\s*'([^']+)'/)[1].replace(/\s+/g, "");
  if (!saved.has(url)) {
    const name = `fonts/${fam}-${saved.size + 1}.woff2`;
    await writeFile(`${OUT}/${name}`, await get(url));
    saved.set(url, name);
    if (fam === "PlusJakartaSans") preload += `<link rel="preload" href="${name}" as="font" type="font/woff2" crossorigin>\n`;
  }
  fontCss += blk.replace(url, saved.get(url)).replace(/\s+/g, " ") + "\n";
}
const html = (await readFile(`${OUT}/index.html`, "utf8")).replace("<!--FONTS-->", `${preload}<style>${fontCss}</style>`);
if (html.includes("<!--FONTS-->")) throw new Error("marcador de fontes não substituído");
await writeFile(`${OUT}/index.html`, html);
console.log(`Fontes locais: ${saved.size} arquivo(s)`);
console.log(`OK: ${IMGS.length} imagens otimizadas (${(total / 1024).toFixed(0)} KB no total)`);
