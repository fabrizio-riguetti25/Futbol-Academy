// Genera íconos de la app (PNG) y la imagen para redes (Open Graph) a partir del escudo SVG.
// Uso: node scripts/generar-recursos.mjs   (requiere Playwright con Chromium)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const raiz = resolve(import.meta.dirname, "..");
const escudo = readFileSync(`${raiz}/public/brand/escudo-badge.svg`, "utf8");
const foto = `data:image/jpeg;base64,${readFileSync(`${raiz}/public/img/portada.jpg`).toString("base64")}`;
const navegador = await chromium.launch();

async function png(html, ancho, alto, salida) {
  const p = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: "networkidle" });
  await p.screenshot({ path: `${raiz}/${salida}`, omitBackground: false });
  await p.close();
}

const icono = (pad, fondo) => `<body style="margin:0;display:grid;place-items:center;width:100vw;height:100vh;background:${fondo}">
<div style="width:${100 - pad * 2}vmin">${escudo.replace("<svg ", '<svg style="width:100%;height:auto;display:block" ')}</div></body>`;

await png(icono(9, "#163a75"), 192, 192, "public/brand/icono-192.png");
await png(icono(9, "#163a75"), 512, 512, "public/brand/icono-512.png");
await png(icono(18, "#163a75"), 512, 512, "public/brand/icono-maskable-512.png");
await png(icono(9, "#163a75"), 180, 180, "src/app/apple-icon.png");

const og = `<html><head><link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Barlow:wght@500;600&display=block" rel="stylesheet"></head>
<body style="margin:0;width:1200px;height:630px;display:grid;grid-template-columns:1fr 430px;background:#163a75;
background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.4px);background-size:7px 7px;font-family:Barlow,sans-serif;color:#fff">
<div style="padding:64px 0 0 72px">
<div style="width:96px">${escudo.replace("<svg ", '<svg style="width:100%;height:auto;display:block" ')}</div>
<h1 style="font-family:'Alfa Slab One';font-weight:400;font-size:78px;line-height:.98;margin:34px 0 0">¡Únete a la<br>élite del<br><span style="background:#d4243a;padding:0 10px;margin-left:-10px">fútbol!</span></h1>
<p style="font-size:27px;font-weight:500;margin:28px 0 0;color:#dbe4f3">Academia de fútbol en Arequipa · Clase de prueba gratis</p>
</div>
<div style="position:relative;margin:48px 56px 48px 0;border-radius:18px;overflow:hidden;background:url(${foto}) center 30%/cover"></div>
</body></html>`;
await png(og, 1200, 630, "src/app/opengraph-image.png");
await navegador.close();
console.log("Recursos generados.");
