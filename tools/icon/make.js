/* favicon.svg から PNG・ICO のアイコンを、ogp.html と index.html の絵巻から、リンクを貼ったときの絵 ogp.png を作る。
   node tools/icon/make.js （playwright が要る） */
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../.."), at = f => path.join(root, f);
(async () => {
  const svg = fs.readFileSync(at("favicon.svg"), "utf8");
  const b = await chromium.launch();
  const shot = async (html, w, h) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(html, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    if (html.includes("Shippori") && !(await p.evaluate(() => [...document.fonts].some(f => f.family.includes("Shippori") && f.status === "loaded")))) throw new Error("フォントが読めなかった");
    const buf = await p.screenshot({ omitBackground: true });
    await p.close();
    return buf;
  };
  const icon = (n, s) => shot(`<style>body{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${s}`, n, n);
  const full = svg.replace(' rx="20"', "");   // iPhone は自分で角を丸めるので、四角いまま渡す
  fs.writeFileSync(at("apple-touch-icon.png"), await icon(180, full));
  fs.writeFileSync(at("icon-512.png"), await icon(512, svg));
  const png = await icon(48, svg);            // favicon.ico は 48px の PNG を1枚入れたもの
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 48; head[7] = 48;
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  fs.writeFileSync(at("favicon.ico"), Buffer.concat([head, png]));
  const emaki = fs.readFileSync(at("index.html"), "utf8").match(/<svg class="emaki"[\s\S]*?<\/svg>/)[0];
  // 絵巻のお城を、アイコンと同じお城に替える（夜空に深緑の屋根がしずまないよう、白いふちを付ける）
  const shiro = svg.replace(/^[\s\S]*?<rect width="100"[^>]*>/, "").replace("</svg>", "");
  const roofs = shiro.match(/<path d="[^"]*" fill="#17523a"\/>/g).slice(0, 2).join("").replace(/fill="#17523a"/g, 'fill="none" stroke="#fffdf7" stroke-width="3" stroke-linejoin="round"');
  const oshiro = /<g transform="translate\(420 58\)">[\s\S]*?<\/g>/;
  if (!oshiro.test(emaki)) throw new Error("絵巻のお城の書き方が変わった？");
  const ogp = fs.readFileSync(path.join(__dirname, "ogp.html"), "utf8")
    .replace("<!--EMAKI-->", emaki.replace(oshiro, `<g transform="translate(436 37) scale(1.15)">${roofs}${shiro}</g>`));
  fs.writeFileSync(at("ogp.png"), await shot(ogp, 1200, 630));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
