#!/usr/bin/env node
/*
 * gimp-v-bezier.mjs
 * ------------------------------------------------------------
 * Pretvori poti, izvožene iz GIMP-a (Poti → desni klik → "Izvozi pot…"),
 * v dve obliki znaka:
 *
 *   1. js/znak-canvas.js  – funkcija narisiZnak(ctx), ki riše SAMO z
 *                           moveTo / bezierCurveTo / closePath
 *   2. <svg> značka       – vstavi se v index.html in znak.html
 *   3. favicon.svg        – ikona strani v zavihku brskalnika
 *                           med oznaki <!-- ZNAK-SVG:ZACETEK --> in
 *                           <!-- ZNAK-SVG:KONEC -->
 *
 * Uporaba:
 *   node orodja/gimp-v-bezier.mjs gimp/znak-poti.svg
 *
 * Možnosti:
 *   --obrni          obrne vrstni red risanja poti (če GIMP izvozi
 *                    zgornjo pot prvo in jo spodnje prekrijejo)
 *   --barva=#ffffff  privzeta barva poti, ki v imenu nima barve
 *
 * Barva poti: v GIMP-u pot preimenuj tako, da ime vsebuje hex barvo,
 * npr. "obroc #ffffff" ali "kriz #c8102e". Pot brez barve dobi --barva.
 *
 * Luknje (npr. notranjost obroča): obe krivulji (zunanji in notranji
 * krog) naj bosta v ISTI GIMP poti – riše se s pravilom "evenodd".
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOREN = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HTML_DATOTEKE = ['index.html', 'znak.html'];
const ZACETEK = '<!-- ZNAK-SVG:ZACETEK -->';
const KONEC = '<!-- ZNAK-SVG:KONEC -->';

// ---------- argumenti ----------
const argumenti = process.argv.slice(2);
const vhod = argumenti.find((a) => !a.startsWith('--'));
const obrni = argumenti.includes('--obrni');
const privzetaBarva =
	(argumenti.find((a) => a.startsWith('--barva=')) || '--barva=#ffffff').split('=')[1];

if (!vhod) {
	console.error('Uporaba: node orodja/gimp-v-bezier.mjs <gimp-izvoz.svg> [--obrni] [--barva=#hex]');
	process.exit(1);
}
if (!existsSync(vhod)) {
	console.error(`Datoteka ne obstaja: ${vhod}`);
	process.exit(1);
}

const svgBesedilo = readFileSync(vhod, 'utf8');

// ---------- branje <path> elementov ----------
function atribut(oznaka, ime) {
	const m = oznaka.match(new RegExp(`\\s${ime}\\s*=\\s*"([^"]*)"`, 'i'));
	return m ? m[1] : null;
}

const poti = [];
// <path .../>  ali  <path ...><title>ime</title></path>  (GIMP 3 shrani ime v <title>)
for (const m of svgBesedilo.matchAll(/<path\b[^>]*?(?:\/>|>([\s\S]*?)<\/path>)/gi)) {
	const oznaka = m[0].slice(0, m[0].indexOf('>') + 1);
	const d = atribut(oznaka, 'd');
	if (!d) continue;
	const naslov = (m[1] || '').match(/<title>([\s\S]*?)<\/title>/i);
	const ime = (naslov && naslov[1].trim()) || atribut(oznaka, 'id') || `pot ${poti.length + 1}`;
	const barvaIzImena = ime.match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/i);
	const fill = atribut(oznaka, 'fill');
	const barva = barvaIzImena
		? barvaIzImena[0]
		: fill && fill !== 'none'
			? fill
			: privzetaBarva;
	poti.push({ ime: ime.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/i, '').trim() || ime, barva, d });
}

if (poti.length === 0) {
	console.error('V datoteki ni nobene <path> z atributom d. Si izvozil poti iz GIMP-a?');
	process.exit(1);
}
if (obrni) poti.reverse();

// ---------- razčlenitev atributa d v absolutne kubične krivulje ----------
// Rezultat: seznam ukazov ['M', x, y] | ['C', c1x, c1y, c2x, c2y, x, y] | ['Z']
// GIMP izvaža samo M, C in Z – ostali ukazi (L, H, V, Q, S, T, relativni)
// so podprti za vsak primer, vsi pa se pretvorijo v kubične Bezierjeve.
function vKubicne(d) {
	const zetoni = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
	const ukazi = [];
	let i = 0;
	let ukaz = null;
	let x = 0, y = 0;          // trenutna točka
	let zx = 0, zy = 0;        // začetek podpoti
	let pc2x = null, pc2y = null; // zadnja kontrolna točka (za S)
	let pqx = null, pqy = null;   // zadnja kvadratna kontrolna točka (za T)

	const st = () => {
		const v = parseFloat(zetoni[i++]);
		if (Number.isNaN(v)) throw new Error(`Napačno število v poti blizu žetona ${i}`);
		return v;
	};
	const jeStevilo = () => i < zetoni.length && !/^[a-zA-Z]$/.test(zetoni[i]);
	const kubicna = (c1x, c1y, c2x, c2y, nx, ny) => {
		ukazi.push(['C', c1x, c1y, c2x, c2y, nx, ny]);
		pc2x = c2x; pc2y = c2y;
		x = nx; y = ny;
	};
	const crta = (nx, ny) => kubicna(x, y, nx, ny, nx, ny);
	const kvadratna = (qx, qy, nx, ny) => {
		kubicna(
			x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y),
			nx + (2 / 3) * (qx - nx), ny + (2 / 3) * (qy - ny),
			nx, ny,
		);
		pqx = qx; pqy = qy;
	};

	while (i < zetoni.length) {
		if (/^[a-zA-Z]$/.test(zetoni[i])) ukaz = zetoni[i++];
		else if (ukaz === null) throw new Error('Pot se ne začne z ukazom');

		const rel = ukaz === ukaz.toLowerCase();
		const U = ukaz.toUpperCase();
		const ox = rel ? x : 0;
		const oy = rel ? y : 0;
		let jeQ = false;
		let jeC = false;

		switch (U) {
			case 'M': {
				x = ox + st(); y = oy + st();
				zx = x; zy = y;
				ukazi.push(['M', x, y]);
				ukaz = rel ? 'l' : 'L'; // dodatni pari po M so črte
				break;
			}
			case 'L': crta(ox + st(), oy + st()); break;
			case 'H': crta(ox + st(), y); break;
			case 'V': crta(x, oy + st()); break;
			case 'C': {
				const a = [ox + st(), oy + st(), ox + st(), oy + st(), ox + st(), oy + st()];
				kubicna(...a); jeC = true;
				break;
			}
			case 'S': {
				const c1x = pc2x === null ? x : 2 * x - pc2x;
				const c1y = pc2y === null ? y : 2 * y - pc2y;
				const a = [ox + st(), oy + st(), ox + st(), oy + st()];
				kubicna(c1x, c1y, ...a); jeC = true;
				break;
			}
			case 'Q': {
				const a = [ox + st(), oy + st(), ox + st(), oy + st()];
				kvadratna(...a); jeQ = true;
				break;
			}
			case 'T': {
				const qx = pqx === null ? x : 2 * x - pqx;
				const qy = pqy === null ? y : 2 * y - pqy;
				kvadratna(qx, qy, ox + st(), oy + st()); jeQ = true;
				break;
			}
			case 'Z': {
				ukazi.push(['Z']);
				x = zx; y = zy;
				break;
			}
			case 'A':
				throw new Error('Ukaz A (lok) ni podprt – v GIMP-u lokov ni, nariši krivuljo z vozlišči.');
			default:
				throw new Error(`Neznan ukaz poti: ${ukaz}`);
		}
		if (!jeC) { pc2x = null; pc2y = null; }
		if (!jeQ) { pqx = null; pqy = null; }
		// če po ukazu ne sledi število, mora slediti nov ukaz
		if (U === 'Z' && jeStevilo()) throw new Error('Število po Z');
	}
	return ukazi;
}

// odstrani krivulje ničelne dolžine in prazne podpoti (GIMP jih izvozi npr. za
// točke brez obsega) – nič ne narišejo, le povečajo kodo
function pocisti(ukazi) {
	const izhod = [];
	let x = 0, y = 0;
	for (const u of ukazi) {
		if (u[0] === 'M') { x = u[1]; y = u[2]; izhod.push(u); continue; }
		if (u[0] === 'C') {
			const enake = u.slice(1).every((v, k) => Math.abs(v - (k % 2 ? y : x)) < 0.005);
			if (enake) continue;
			x = u[5]; y = u[6];
		}
		izhod.push(u);
	}
	// podpot, ki ima samo M (in morda Z), zavrzi
	const rezultat = [];
	for (let i = 0; i < izhod.length; i++) {
		const u = izhod[i];
		if (u[0] === 'M') {
			const nasl = izhod[i + 1];
			if (!nasl || nasl[0] === 'M') continue;
			if (nasl[0] === 'Z') { i++; continue; }
		}
		rezultat.push(u);
	}
	return rezultat;
}

for (const p of poti) p.ukazi = pocisti(vKubicne(p.d));

// ---------- okvir (bounding box) vseh točk ----------
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
for (const p of poti) {
	for (const u of p.ukazi) {
		for (let k = 1; k < u.length; k += 2) {
			minX = Math.min(minX, u[k]); maxX = Math.max(maxX, u[k]);
			minY = Math.min(minY, u[k + 1]); maxY = Math.max(maxY, u[k + 1]);
		}
	}
}
const rob = Math.max(maxX - minX, maxY - minY) * 0.01;
const okvir = {
	x: zaokrozi(minX - rob),
	y: zaokrozi(minY - rob),
	w: zaokrozi(maxX - minX + 2 * rob),
	h: zaokrozi(maxY - minY + 2 * rob),
};

function zaokrozi(v) {
	return Math.round(v * 100) / 100;
}
const n = (v) => String(zaokrozi(v));

// ---------- 1) js/znak-canvas.js ----------
let steviloKrivulj = 0;
const vrstice = [];
for (const p of poti) {
	vrstice.push('');
	vrstice.push(`\t// --- ${p.ime} ---`);
	vrstice.push('\tctx.beginPath();');
	for (const u of p.ukazi) {
		if (u[0] === 'M') vrstice.push(`\tctx.moveTo(${n(u[1])}, ${n(u[2])});`);
		else if (u[0] === 'C') {
			steviloKrivulj++;
			vrstice.push(`\tctx.bezierCurveTo(${u.slice(1).map(n).join(', ')});`);
		} else vrstice.push('\tctx.closePath();');
	}
	vrstice.push(`\tctx.fillStyle = barva || '${p.barva}';`);
	vrstice.push("\tctx.fill('evenodd');");
}

const canvasJs = `// =====================================================================
// SAMODEJNO GENERIRANO z orodja/gimp-v-bezier.mjs – ne urejaj ročno.
// Vir: ${vhod.replace(/\\/g, '/')}
// Poti: ${poti.length}, Bezierjevih krivulj: ${steviloKrivulj}
//
// Točke so prebrane iz GIMP-a (orodje Poti). Znak se riše samo z
// moveTo(x, y) in bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y).
// =====================================================================

// Okvir znaka v koordinatah GIMP slike (uporablja ga js/znak.js za skaliranje)
const ZNAK_OKVIR = { x: ${okvir.x}, y: ${okvir.y}, w: ${okvir.w}, h: ${okvir.h} };

/**
 * Nariše znak na podani 2D kontekst platna.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} [barva] če je podana, se vse poti pobarvajo s to barvo
 */
function narisiZnak(ctx, barva) {${vrstice.join('\n')}
}
`;
writeFileSync(join(KOREN, 'js', 'znak-canvas.js'), canvasJs);

// ---------- 2) <svg> značka ----------
function dAtribut(ukazi) {
	return ukazi
		.map((u) =>
			u[0] === 'Z' ? 'Z' : `${u[0]} ${u.slice(1).map(n).reduce((s, v, k) => s + (k ? (k % 2 ? ',' : ' ') : '') + v, '')}`,
		)
		.join(' ');
}

function svgZnacka(zamik) {
	const z = zamik;
	const potiSvg = poti
		.map(
			(p) =>
				`${z}\t<path data-ime="${p.ime.replace(/"/g, '')}" fill="${p.barva}" fill-rule="evenodd" d="${dAtribut(p.ukazi)}"></path>`,
		)
		.join('\n');
	return `<svg class="znak-svg" role="img" aria-label="Alfa Romeo" xmlns="http://www.w3.org/2000/svg" viewBox="${okvir.x} ${okvir.y} ${okvir.w} ${okvir.h}">
${potiSvg}
${z}</svg>`;
}

// favicon.svg – isti znak kot samostojna SVG datoteka (ikona v zavihku brskalnika)
writeFileSync(
	join(KOREN, 'favicon.svg'),
	`<?xml version="1.0" encoding="UTF-8"?>\n${svgZnacka('').replace(' role="img" aria-label="Alfa Romeo"', '').replace(' class="znak-svg"', '')}\n`,
);

let posodobljene = 0;
for (const ime of HTML_DATOTEKE) {
	const pot = join(KOREN, ime);
	if (!existsSync(pot)) continue;
	let html = readFileSync(pot, 'utf8');
	const re = new RegExp(`([ \\t]*)${ZACETEK}[\\s\\S]*?${KONEC}`, 'g');
	let zadetki = 0;
	html = html.replace(re, (_, zamik) => {
		zadetki++;
		return `${zamik}${ZACETEK}\n${zamik}${svgZnacka(zamik)}\n${zamik}${KONEC}`;
	});
	if (zadetki) {
		writeFileSync(pot, html);
		posodobljene += zadetki;
		console.log(`  ${ime}: posodobljenih <svg> znakov: ${zadetki}`);
	}
}

console.log(`\nPrebranih poti: ${poti.length}`);
for (const p of poti) {
	const c = p.ukazi.filter((u) => u[0] === 'C').length;
	console.log(`  - ${p.ime.padEnd(20)} barva ${p.barva}  krivulj: ${c}`);
}
console.log(`Skupaj bezierCurveTo klicev: ${steviloKrivulj}`);
console.log(`Okvir (viewBox): ${okvir.x} ${okvir.y} ${okvir.w} ${okvir.h}`);
console.log('Zapisano: js/znak-canvas.js, favicon.svg' + (posodobljene ? ' + <svg> v HTML' : ''));
