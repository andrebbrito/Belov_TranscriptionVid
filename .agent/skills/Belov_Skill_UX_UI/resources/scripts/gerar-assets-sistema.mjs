#!/usr/bin/env node
/**
 * gerar-assets-sistema.mjs — Gerador oficial de assets visuais de sistemas Belov
 * (Skill Belov_Skill_UX_UI). Funciona igual no Gemini/Antigravity e no Claude Code.
 *
 * O que faz (a partir de um arquivo de configuração do sistema):
 *   1. Monta os SVGs vetoriais oficiais (esfera 1:1 do sistema e logos BELOV);
 *   2. Rasteriza a esfera para PNG (via @resvg/resvg-js — sem node-gyp);
 *   3. Empacota o favicon.ico multi-tamanho (16/32/48) com um empacotador ICO próprio.
 *   (Na Tela de Login, o componente BelovSystemBrand compõe ícone + título + linha + BelovLogo
 *   em HTML/CSS responsivo — sem transformar a marca em PNG composto. Use --com-lockup-png
 *   somente para sistemas legados que exijam sis_<slug>.png estático.)
 *
 * Uso (executar dentro da pasta raiz da aplicação Next.js, ex.: App/):
 *   npm i -D @resvg/resvg-js
 *   node scripts/gerar-assets-sistema.mjs                         # usa assets-src/sistema.json
 *   node scripts/gerar-assets-sistema.mjs --config caminho.json
 *   node scripts/gerar-assets-sistema.mjs --somente-raster        # não regera SVGs (usa os de public/img)
 *   node scripts/gerar-assets-sistema.mjs --com-lockup-png        # opcional: exporta sis_<slug>.svg/.png (legado)
 *   node scripts/gerar-assets-sistema.mjs --font C:/Fontes/PlayfairDisplay-Italic.ttf
 *
 * Formato de assets-src/sistema.json:
 *   {
 *     "slug": "frotas",                   // a-z, 0-9 e "-"; usado nos nomes dos arquivos
 *     "nome": "frotas",                   // nome curto da aplicação
 *     "corClara": "#26C6DA",              // cor do brilho (quadrante superior esquerdo)
 *     "corEscura": "#006064",             // cor profunda (quadrante inferior direito)
 *     "corGlifo": "#FFFFFF",              // #FFFFFF (padrão) ou #0F62AC se a esfera for pérola/prata
 *     "glifo": "glifo_frotas.svg"         // fragmento SVG (sem <svg>) no sistema 512x512, relativo ao json
 *   }
 *
 * Regra do glifo: desenhado em viewBox 0 0 512 512, centrado em (256,256), ocupando 50% a 58%
 * do diâmetro (≈ 256 a 297 px), usando "currentColor" (o script aplica corGlifo).
 *
 * Saídas padrão (relativas à pasta atual):
 *   public/img/icone_<slug>.svg | .png (512x512)
 *   public/img/logo_belov.svg (branco, sidebar escura) e public/img/logo_belov_azul.svg (#0F62AC)
 *   public/favicon.ico (16/32/48) | public/favicon.png (64x64)
 *   src/app/icon.png (192x192) | src/app/apple-icon.png (180x180, fundo branco exigido pelo iOS)
 *   (com --com-lockup-png: também gera public/img/sis_<slug>.svg/.png e sis_<slug>_dark.svg/.png)
 *
 * IMPORTANTE: as cores de MARCA abaixo espelham references/identidade-visual-belov.md
 * (fonte única editável no Harness). Ao mudar a identidade, atualize este bloco.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

// ---------------------------------------------------------------------------
// Tokens de marca (sincronizar com identidade-visual-belov.md)
// ---------------------------------------------------------------------------
const MARCA = {
  azulInstitucional: "#0F62AC",
  branco: "#FFFFFF",
  azulDestaqueDark: "#4AA3E8",
  nomeSistemaLight: "#2D333A",
  nomeSistemaDark: "#E2E8F0",
  fonteNomeSistema: "Georgia, 'Playfair Display', 'Times New Roman', serif",
  brilho: { cx: "32%", cy: "28%" },
};

// ---------------------------------------------------------------------------
// Argumentos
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
// Logo BELOV (símbolo 2x2 + palavra) desenhado 100% em vetores (sem fontes)
// Sistema de coordenadas: viewBox 0 0 569 100
// ---------------------------------------------------------------------------
export const LOGO_LARGURA = 569;
export const LOGO_ALTURA = 100;

function logoBelovGrupo(cor) {
  const quadrados = [
    [0, 0],
    [54, 0],
    [0, 54],
    [54, 54],
  ]
    .map(([x, y]) => `<rect x="${x + 6}" y="${y + 6}" width="34" height="34" rx="5" ry="5"/>`)
    .join("");
  return (
    `<g fill="none" stroke="${cor}" stroke-width="12">${quadrados}</g>` +
    `<g transform="translate(126 0)" fill="none" stroke="${cor}" stroke-width="20" stroke-linejoin="miter" stroke-linecap="butt">` +
    // B
    `<path d="M10 50 H45 A20 20 0 0 0 45 10 H10 V90 H50 A20 20 0 0 0 50 50 H10"/>` +
    // E
    `<path d="M159 10 H104 V90 H159 M104 50 H150"/>` +
    // L
    `<path d="M183 0 V90 H235"/>` +
    // O
    `<circle cx="299" cy="50" r="40"/>` +
    `</g>` +
    // V (polígono sólido)
    `<polygon transform="translate(489 0)" fill="${cor}" points="0,0 22,0 40,70 58,0 80,0 51,100 29,100"/>`
  );
}

function svgLogoBelov(cor) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOGO_LARGURA} ${LOGO_ALTURA}" width="${LOGO_LARGURA}" height="${LOGO_ALTURA}" role="img" aria-label="Belov Engenharia">` +
    `<title>Belov Engenharia</title>${logoBelovGrupo(cor)}</svg>\n`
  );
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
// Lockup 3:1 (1400 x 467): esfera à esquerda (~36%) + nome itálico / linha / BELOV
// ---------------------------------------------------------------------------
function svgLockup(cfg, glifo, modo) {
  const escuro = modo === "dark";
  const corTexto = escuro ? MARCA.nomeSistemaDark : MARCA.nomeSistemaLight;
  const corLogo = escuro ? MARCA.azulDestaqueDark : MARCA.azulInstitucional;
  const id = `lockup-${cfg.slug}-${modo}`;
  const diametro = 430;
  const escalaEsfera = diametro / 512;
  const xEsfera = (504 - diametro) / 2; // bloco esquerdo = 36% de 1400 = 504
  const yEsfera = (467 - diametro) / 2;
  const xDireita = 556;
  const xFim = 1372;
  const escalaLogo = 0.78;
  const larguraLogo = LOGO_LARGURA * escalaLogo;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 467" width="1400" height="467" role="img" aria-label="${escaparXml(cfg.nome)} — Belov Engenharia">` +
    `<title>${escaparXml(cfg.nome)} — Belov Engenharia</title>` +
    `<defs>${defsEsfera(id, cfg.corClara, cfg.corEscura)}</defs>` +
    `<g transform="translate(${xEsfera} ${yEsfera}) scale(${escalaEsfera})">${grupoEsfera(id, glifo, cfg.corGlifo)}</g>` +
    `<text x="${xDireita}" y="205" font-family="${MARCA.fonteNomeSistema}" font-style="italic" font-size="132" fill="${corTexto}">${escaparXml(cfg.nome.toLowerCase())}</text>` +
    `<rect x="${xDireita}" y="248" width="${xFim - xDireita}" height="4" fill="${corTexto}"/>` +
    `<g transform="translate(${xFim - larguraLogo} 300) scale(${escalaLogo})">${logoBelovGrupo(corLogo)}</g>` +
    `</svg>\n`
  );
}

// ---------------------------------------------------------------------------
// Empacotador ICO (entradas PNG — suportado por todos os navegadores modernos)
// ---------------------------------------------------------------------------
function empacotarIco(imagens) {
  const cabecalho = Buffer.alloc(6);
  cabecalho.writeUInt16LE(0, 0); // reservado
  cabecalho.writeUInt16LE(1, 2); // tipo 1 = ícone
  cabecalho.writeUInt16LE(imagens.length, 4);
  const entradas = [];
  let deslocamento = 6 + imagens.length * 16;
  for (const { tamanho, png } of imagens) {
    const e = Buffer.alloc(16);
    e.writeUInt8(tamanho >= 256 ? 0 : tamanho, 0);
    e.writeUInt8(tamanho >= 256 ? 0 : tamanho, 1);
    e.writeUInt8(0, 2); // paleta
    e.writeUInt8(0, 3); // reservado
    e.writeUInt16LE(1, 4); // planos
    e.writeUInt16LE(32, 6); // bits por pixel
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

  const arq = {
    esfera: path.join(dirImg, `icone_${cfg.slug}.svg`),
    lockup: path.join(dirImg, `sis_${cfg.slug}.svg`),
    lockupDark: path.join(dirImg, `sis_${cfg.slug}_dark.svg`),
    logo: path.join(dirImg, "logo_belov.svg"),
    logoAzul: path.join(dirImg, "logo_belov_azul.svg"),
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
      await writeFile(arq.lockup, svgLockup(cfg, glifo, "light"));
      await writeFile(arq.lockupDark, svgLockup(cfg, glifo, "dark"));
    }
    await writeFile(arq.logo, svgLogoBelov(MARCA.branco));
    await writeFile(arq.logoAzul, svgLogoBelov(MARCA.azulInstitucional));
    console.log("✔ SVGs gerados em public/img/");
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
