#!/usr/bin/env node
/**
 * gerar-assets-sistema.mjs — Gerador oficial de assets visuais de sistemas Belov
 * (Skill Belov_Skill_UX_UI). Funciona igual no Gemini/Antigravity e no Claude Code.
 *
 * O que faz (a partir de assets-src/sistema.json):
 *   1. Monta o SVG vetorial oficial da esfera 1:1 do sistema (icone_<slug>.svg);
 *   2. Rasteriza a esfera para PNG (via @resvg/resvg-js — sem node-gyp);
 *   3. Empacota o favicon.ico multi-tamanho (16/32/48) com empacotador ICO próprio;
 *   4. Confere se os 4 SVGs oficiais da Logo Belov foram replicados do Harness para public/img/.
 *
 * IMPORTANTE SOBRE A LOGO DA BELOV:
 *   Este script NÃO gera nem desenha logos da Belov por código.
 *   Toda referência à Logo da Belov deve usar os 4 SVGs oficiais replicados de img/ (Harness)
 *   para App/public/img/:
 *     - logobelov_modoclaro.svg       (completa, modo claro)
 *     - logobelov_modoescuro.svg      (completa, modo escuro)
 *     - logobelovreduz_modoclaro.svg  (reduzida, modo claro)
 *     - logobelovreduz_modoescuro.svg (reduzida, modo escuro)
 *
 * Uso (executar dentro da pasta raiz da aplicação Next.js, ex.: App/):
 *   npm i -D @resvg/resvg-js
 *   node scripts/gerar-assets-sistema.mjs                         # usa assets-src/sistema.json
 *   node scripts/gerar-assets-sistema.mjs --config caminho.json
 *   node scripts/gerar-assets-sistema.mjs --somente-raster        # não regera SVGs (usa os de public/img)
 *   node scripts/gerar-assets-sistema.mjs --com-lockup-png        # opcional: exporta sis_<slug>.svg/.png (legado)
 *   node scripts/gerar-assets-sistema.mjs --font C:/Fontes/PlayfairDisplay-Italic.ttf
 *
 * Saídas padrão (relativas à pasta atual, ex.: App/):
 *   public/img/icone_<slug>.svg | .png (512x512)
 *   public/favicon.ico (16/32/48) | public/favicon.png (64x64)
 *   src/app/icon.png (192x192) | src/app/apple-icon.png (180x180, fundo branco exigido pelo iOS)
 *   (com --com-lockup-png: também gera public/img/sis_<slug>.svg/.png e sis_<slug>_dark.svg/.png
 *    incorporando public/img/logobelov_modoclaro.svg e logobelov_modoescuro.svg)
 *
 * Tokens de MARCA espelham references/identidade-visual-belov.md (fonte única no Harness).
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

// ---------------------------------------------------------------------------
// Tokens de marca (sincronizar com identidade-visual-belov.md)
// ---------------------------------------------------------------------------
const MARCA = {
  branco: "#FFFFFF",
  nomeSistemaLight: "#2D333A",
  nomeSistemaDark: "#E2E8F0",
  fonteNomeSistema: "Georgia, 'Playfair Display', 'Times New Roman', serif",
  brilho: { cx: "32%", cy: "28%" },
};

const LOGOS_OFICIAIS_BELOV = [
  "logobelov_modoclaro.svg",
  "logobelov_modoescuro.svg",
  "logobelovreduz_modoclaro.svg",
  "logobelovreduz_modoescuro.svg",
];

// ---------------------------------------------------------------------------
// Argumentos e validação
// ---------------------------------------------------------------------------
function lerArgs(argv) {
  const args = { config: "assets-src/sistema.json", somenteRaster: false, comLockupPng: false, fontes: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--config") args.config = argv[++i];
    else if (a === "--somente-raster") args.somenteRaster = true;
    else if (a === "--com-lockup-png") args.comLockupPng = true;
    else if (a === "--font") args.fontes.push(argv[++i]);
    else if (a === "--help" || a === "-h") args.ajuda = true;
  }
  return args;
}

function validarHex(valor, campo) {
  if (!/^#[0-9a-fA-F]{6}$/.test(valor || "")) {
    throw new Error(`Campo "${campo}" inválido (${valor}). Use hexadecimal #RRGGBB.`);
  }
  return valor.toUpperCase();
}

function escaparXml(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---------------------------------------------------------------------------
// Esfera oficial (estilo Belov Hub)
// ---------------------------------------------------------------------------
function defsEsfera(id, corClara, corEscura) {
  return (
    `<radialGradient id="${id}-corpo" cx="${MARCA.brilho.cx}" cy="${MARCA.brilho.cy}" r="78%" fx="${MARCA.brilho.cx}" fy="${MARCA.brilho.cy}">` +
    `<stop offset="0%" stop-color="${corClara}"/>` +
    `<stop offset="45%" stop-color="${corClara}" stop-opacity="1"/>` +
    `<stop offset="100%" stop-color="${corEscura}"/>` +
    `</radialGradient>` +
    `<radialGradient id="${id}-brilho" cx="${MARCA.brilho.cx}" cy="${MARCA.brilho.cy}" r="34%" fx="${MARCA.brilho.cx}" fy="${MARCA.brilho.cy}">` +
    `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.38"/>` +
    `<stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>` +
    `</radialGradient>`
  );
}

function grupoEsfera(id, glifo, corGlifo) {
  return (
    `<circle cx="256" cy="256" r="256" fill="url(#${id}-corpo)"/>` +
    `<circle cx="256" cy="256" r="256" fill="url(#${id}-brilho)"/>` +
    `<g color="${corGlifo}" fill="none" stroke="${corGlifo}">${glifo}</g>`
  );
}

function svgEsfera(cfg, glifo) {
  const id = `esfera-${cfg.slug}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="Ícone do sistema ${escaparXml(cfg.nome)}">` +
    `<title>${escaparXml(cfg.nome)}</title>` +
    `<defs>${defsEsfera(id, cfg.corClara, cfg.corEscura)}</defs>` +
    grupoEsfera(id, glifo, cfg.corGlifo) +
    `</svg>\n`
  );
}

// ---------------------------------------------------------------------------
// Lockup 3:1 legado (--com-lockup-png): usa os SVGs oficiais logobelov_modoclaro/escuro.svg
// ---------------------------------------------------------------------------
function svgLockup(cfg, glifo, modo, logoSvgBruto) {
  const escuro = modo === "dark";
  const corTexto = escuro ? MARCA.nomeSistemaDark : MARCA.nomeSistemaLight;
  const id = `lockup-${cfg.slug}-${modo}`;
  const diametro = 430;
  const escalaEsfera = diametro / 512;
  const xEsfera = (504 - diametro) / 2;
  const yEsfera = (467 - diametro) / 2;
  const xDireita = 556;
  const xFim = 1372;
  const alturaLogo = 90;
  const larguraLogo = Math.round((alturaLogo * 776) / 183);
  const logoBase64 = Buffer.from(logoSvgBruto, "utf8").toString("base64");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 467" width="1400" height="467" role="img" aria-label="${escaparXml(cfg.nome)} — Belov Engenharia">` +
    `<title>${escaparXml(cfg.nome)} — Belov Engenharia</title>` +
    `<defs>${defsEsfera(id, cfg.corClara, cfg.corEscura)}</defs>` +
    `<g transform="translate(${xEsfera} ${yEsfera}) scale(${escalaEsfera})">${grupoEsfera(id, glifo, cfg.corGlifo)}</g>` +
    `<text x="${xDireita}" y="205" font-family="${MARCA.fonteNomeSistema}" font-style="italic" font-size="132" fill="${corTexto}">${escaparXml(cfg.nome.toLowerCase())}</text>` +
    `<rect x="${xDireita}" y="248" width="${xFim - xDireita}" height="4" fill="${corTexto}"/>` +
    `<image x="${xFim - larguraLogo}" y="294" width="${larguraLogo}" height="${alturaLogo}" href="data:image/svg+xml;base64,${logoBase64}"/>` +
    `</svg>\n`
  );
}

// ---------------------------------------------------------------------------
// Empacotador ICO (entradas PNG — suportado por todos os navegadores modernos)
// ---------------------------------------------------------------------------
function empacotarIco(imagens) {
  const cabecalho = Buffer.alloc(6);
  cabecalho.writeUInt16LE(0, 0);
  cabecalho.writeUInt16LE(1, 2);
  cabecalho.writeUInt16LE(imagens.length, 4);
  const entradas = [];
  let deslocamento = 6 + imagens.length * 16;
  for (const { tamanho, png } of imagens) {
    const e = Buffer.alloc(16);
    e.writeUInt8(tamanho >= 256 ? 0 : tamanho, 0);
    e.writeUInt8(tamanho >= 256 ? 0 : tamanho, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(png.length, 8);
    e.writeUInt32LE(deslocamento, 12);
    deslocamento += png.length;
    entradas.push(e);
  }
  return Buffer.concat([cabecalho, ...entradas, ...imagens.map((i) => i.png)]);
}

// ---------------------------------------------------------------------------
// Execução
// ---------------------------------------------------------------------------
async function main() {
  const args = lerArgs(process.argv.slice(2));
  if (args.ajuda) {
    console.log("Uso: node scripts/gerar-assets-sistema.mjs [--config assets-src/sistema.json] [--somente-raster] [--com-lockup-png] [--font arquivo.ttf]");
    return;
  }

  let Resvg;
  try {
    ({ Resvg } = await import("@resvg/resvg-js"));
  } catch {
    console.error("Dependência ausente. Execute: npm i -D @resvg/resvg-js");
    process.exit(1);
  }

  const raiz = process.cwd();
  const caminhoConfig = path.resolve(raiz, args.config);
  if (!existsSync(caminhoConfig)) throw new Error(`Configuração não encontrada: ${caminhoConfig}`);
  const bruto = JSON.parse(await readFile(caminhoConfig, "utf8"));

  const cfg = {
    slug: String(bruto.slug || "").trim(),
    nome: String(bruto.nome || bruto.slug || "").trim(),
    corClara: validarHex(bruto.corClara, "corClara"),
    corEscura: validarHex(bruto.corEscura, "corEscura"),
    corGlifo: validarHex(bruto.corGlifo || MARCA.branco, "corGlifo"),
    glifo: bruto.glifo,
  };
  if (!/^[a-z0-9-]+$/.test(cfg.slug)) throw new Error(`slug inválido: "${cfg.slug}" (use a-z, 0-9 e "-")`);

  const dirImg = path.join(raiz, "public", "img");
  const dirPublic = path.join(raiz, "public");
  const dirApp = path.join(raiz, "src", "app");
  await mkdir(dirImg, { recursive: true });
  await mkdir(dirApp, { recursive: true });

  const logosAusentes = LOGOS_OFICIAIS_BELOV.filter((f) => !existsSync(path.join(dirImg, f)));
  if (logosAusentes.length > 0) {
    console.warn(
      `⚠ Logos oficiais Belov ausentes em public/img/: ${logosAusentes.join(", ")}.\n` +
        `  Replique os 4 SVGs oficiais da pasta img/ da raiz do Harness para App/public/img/.`,
    );
  }

  const arq = {
    esfera: path.join(dirImg, `icone_${cfg.slug}.svg`),
    lockup: path.join(dirImg, `sis_${cfg.slug}.svg`),
    lockupDark: path.join(dirImg, `sis_${cfg.slug}_dark.svg`),
  };

  if (!args.somenteRaster) {
    if (!cfg.glifo) throw new Error('Campo "glifo" obrigatório (fragmento SVG 512x512).');
    const caminhoGlifo = path.resolve(path.dirname(caminhoConfig), cfg.glifo);
    const glifo = (await readFile(caminhoGlifo, "utf8"))
      .replace(/<\?xml[^>]*>/g, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .trim();
    await writeFile(arq.esfera, svgEsfera(cfg, glifo));
    if (args.comLockupPng) {
      const arqClaro = path.join(dirImg, "logobelov_modoclaro.svg");
      const arqEscuro = path.join(dirImg, "logobelov_modoescuro.svg");
      if (!existsSync(arqClaro) || !existsSync(arqEscuro)) {
        throw new Error(
          "Para usar --com-lockup-png, replique primeiro logobelov_modoclaro.svg e logobelov_modoescuro.svg da raiz img/ para public/img/.",
        );
      }
      const logoClaro = await readFile(arqClaro, "utf8");
      const logoEscuro = await readFile(arqEscuro, "utf8");
      await writeFile(arq.lockup, svgLockup(cfg, glifo, "light", logoClaro));
      await writeFile(arq.lockupDark, svgLockup(cfg, glifo, "dark", logoEscuro));
    }
    console.log("✔ SVG da esfera gerado em public/img/");
  }

  const fontes = {
    loadSystemFonts: true,
    fontFiles: args.fontes.map((f) => path.resolve(raiz, f)),
    defaultFontFamily: "Georgia",
    serifFamily: "Georgia",
  };

  const rasterizar = async (arquivoSvg, largura, fundo) => {
    const svg = await readFile(arquivoSvg, "utf8");
    const r = new Resvg(svg, {
      fitTo: { mode: "width", value: largura },
      font: fontes,
      ...(fundo ? { background: fundo } : {}),
    });
    return r.render().asPng();
  };

  const saidas = [
    [arq.esfera, 512, path.join(dirImg, `icone_${cfg.slug}.png`)],
    ...(args.comLockupPng
      ? [
          [arq.lockup, 1400, path.join(dirImg, `sis_${cfg.slug}.png`)],
          [arq.lockupDark, 1400, path.join(dirImg, `sis_${cfg.slug}_dark.png`)],
        ]
      : []),
    [arq.esfera, 64, path.join(dirPublic, "favicon.png")],
    [arq.esfera, 192, path.join(dirApp, "icon.png")],
  ];
  for (const [origem, largura, destino] of saidas) {
    await writeFile(destino, await rasterizar(origem, largura));
    console.log(`✔ ${path.relative(raiz, destino)} (${largura}px)`);
  }

  // apple-icon: o iOS preenche transparência com preto; usa fundo branco com respiro de 10%.
  const svgEsferaTexto = await readFile(arq.esfera, "utf8");
  const svgApple =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" fill="#FFFFFF"/>` +
    `<image x="18" y="18" width="144" height="144" href="data:image/svg+xml;base64,${Buffer.from(svgEsferaTexto).toString("base64")}"/></svg>`;
  const apple = new Resvg(svgApple, { fitTo: { mode: "width", value: 180 }, font: fontes }).render().asPng();
  await writeFile(path.join(dirApp, "apple-icon.png"), apple);
  console.log("✔ src/app/apple-icon.png (180px)");

  const icoImagens = [];
  for (const tamanho of [16, 32, 48]) icoImagens.push({ tamanho, png: await rasterizar(arq.esfera, tamanho) });
  await writeFile(path.join(dirPublic, "favicon.ico"), empacotarIco(icoImagens));
  console.log("✔ public/favicon.ico (16, 32, 48)");

  console.log(`\nAssets do sistema "${cfg.nome}" gerados com sucesso.`);
}

main().catch((erro) => {
  console.error(`✖ ${erro.message}`);
  process.exit(1);
});
