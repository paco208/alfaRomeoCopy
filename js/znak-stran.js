// =====================================================================
// Stran znak.html – prikaz točk, števec krivulj in izpis kode
// =====================================================================
(() => {
	const platno = document.getElementById('znakCanvas');
	const preklop = document.getElementById('pokaziTocke');
	const stevec = document.getElementById('stevec');

	// 1) originalna slika: če lokalne datoteke ni, pokaži sliko z alfaromeo.si
	const original = document.getElementById('original');
	if (original) {
		const rezerva = () => {
			if (original.dataset.rezerva && original.src !== original.dataset.rezerva) {
				original.src = original.dataset.rezerva;
				document.getElementById('originalOpozorilo').hidden = false;
			}
		};
		original.addEventListener('error', rezerva);
		if (original.complete && original.naturalWidth === 0) rezerva();
	}

	// 2) preklop prikaza kontrolnih točk
	preklop?.addEventListener('change', () => {
		platno.dataset.tocke = preklop.checked ? 'da' : 'ne';
		izrisiZnakNaPlatno(platno, { tocke: preklop.checked });
	});

	// 3) števec krivulj
	if (stevec && typeof preberiKrivulje === 'function') {
		const krivulje = preberiKrivulje();
		const c = krivulje.filter((k) => k.tip === 'C').length;
		const m = krivulje.filter((k) => k.tip === 'M').length;
		stevec.textContent = `Bezierjevih krivulj: ${c} · obrisov (moveTo): ${m}`;
	}

	// 4) izpis kode
	const kodaCanvas = document.getElementById('kodaCanvas');
	if (kodaCanvas && typeof narisiZnak === 'function') {
		kodaCanvas.textContent = narisiZnak.toString();
	}
	const kodaSvg = document.getElementById('kodaSvg');
	const svg = document.querySelector('.znak-stage--svg .znak-svg');
	if (kodaSvg && svg) {
		kodaSvg.textContent = svg.outerHTML
			.replace(/>\s*</g, '>\n<')
			.replace(/<path/g, '\t<path')
			.replace(/ d="/g, '\n\t\td="')
			.replace(/ ([CMZ])(?=[ "])/g, '\n\t\t\t$1');
	}
})();
