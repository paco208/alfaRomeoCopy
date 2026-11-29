// =====================================================================
// Izris znaka na <canvas> s funkcijo narisiZnak(ctx) iz js/znak-canvas.js
// (ta uporablja samo moveTo in bezierCurveTo).
// =====================================================================

/**
 * Nariše znak, da zapolni platno (ostro tudi na zaslonih z visokim DPI).
 * @param {HTMLCanvasElement} canvas
 * @param {{ tocke?: boolean, barva?: string }} [moznosti]
 *        tocke – nariše še sidrne in kontrolne točke Bezierjevih krivulj
 */
function izrisiZnakNaPlatno(canvas, moznosti = {}) {
	if (typeof narisiZnak !== 'function' || typeof ZNAK_OKVIR === 'undefined') return;

	// velikost v CSS pikslih × gostota zaslona
	const dpr = window.devicePixelRatio || 1;
	const css = canvas.getBoundingClientRect();
	const w = Math.round((css.width || canvas.width) * dpr);
	const h = Math.round((css.height || canvas.height) * dpr);
	if (canvas.width !== w || canvas.height !== h) {
		canvas.width = w;
		canvas.height = h;
	}

	const ctx = canvas.getContext('2d');
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, w, h);

	// prilagodi koordinate GIMP slike velikosti platna (ohrani razmerje)
	const merilo = Math.min(w / ZNAK_OKVIR.w, h / ZNAK_OKVIR.h);
	const zamikX = (w - ZNAK_OKVIR.w * merilo) / 2;
	const zamikY = (h - ZNAK_OKVIR.h * merilo) / 2;
	ctx.translate(zamikX, zamikY);
	ctx.scale(merilo, merilo);
	ctx.translate(-ZNAK_OKVIR.x, -ZNAK_OKVIR.y);

	narisiZnak(ctx, moznosti.barva);

	if (moznosti.tocke) narisiKontrolneTocke(ctx, merilo);
}

/**
 * "Posnemovalnik" konteksta: namesto risanja si zapomni vse krivulje,
 * da lahko prikažemo točke, ki smo jih prebrali v GIMP-u.
 */
function preberiKrivulje() {
	const krivulje = [];
	let zadnja = [0, 0];
	let zacetek = [0, 0];
	const snemalnik = {
		fillStyle: '',
		beginPath() {},
		fill() {},
		moveTo(x, y) {
			zadnja = [x, y];
			zacetek = [x, y];
			krivulje.push({ tip: 'M', p: [x, y] });
		},
		bezierCurveTo(c1x, c1y, c2x, c2y, x, y) {
			krivulje.push({ tip: 'C', p0: zadnja, c1: [c1x, c1y], c2: [c2x, c2y], p: [x, y] });
			zadnja = [x, y];
		},
		closePath() {
			zadnja = zacetek;
		},
	};
	narisiZnak(snemalnik);
	return krivulje;
}

function narisiKontrolneTocke(ctx, merilo) {
	const px = 1 / merilo; // 1 zaslonski piksel v koordinatah GIMP slike
	const dpr = window.devicePixelRatio || 1;
	const krivulje = preberiKrivulje();

	ctx.save();
	ctx.lineWidth = 1 * px * dpr;

	// ročice (premice do kontrolnih točk)
	ctx.strokeStyle = 'rgba(120, 190, 255, 0.85)';
	ctx.beginPath();
	for (const k of krivulje) {
		if (k.tip !== 'C') continue;
		ctx.moveTo(...k.p0);
		ctx.lineTo(...k.c1);
		ctx.moveTo(...k.p);
		ctx.lineTo(...k.c2);
	}
	ctx.stroke();

	// obris krivulj
	ctx.strokeStyle = '#ff3b4e';
	ctx.lineWidth = 1.5 * px * dpr;
	ctx.beginPath();
	for (const k of krivulje) {
		if (k.tip === 'M') ctx.moveTo(...k.p);
		else ctx.bezierCurveTo(...k.c1, ...k.c2, ...k.p);
	}
	ctx.stroke();

	// kontrolne točke (modri kvadratki) in sidrne točke (bele pike)
	const r = 2.6 * px * dpr;
	ctx.fillStyle = '#78beff';
	for (const k of krivulje) {
		if (k.tip !== 'C') continue;
		for (const c of [k.c1, k.c2]) ctx.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r);
	}
	ctx.fillStyle = '#fff';
	ctx.strokeStyle = '#ff3b4e';
	for (const k of krivulje) {
		ctx.beginPath();
		ctx.arc(k.p[0], k.p[1], r * 1.2, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
	ctx.restore();
}

// ---------- samodejni izris vseh platen z razredom .znak-canvas ----------
(() => {
	const platna = [...document.querySelectorAll('canvas.znak-canvas')];
	if (!platna.length) return;

	const izrisiVse = () =>
		platna.forEach((c) => izrisiZnakNaPlatno(c, { tocke: c.dataset.tocke === 'da' }));

	izrisiVse();
	window.addEventListener('resize', izrisiVse);
	if (document.fonts) document.fonts.ready.then(izrisiVse);
})();
