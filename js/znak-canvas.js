// =====================================================================
// SAMODEJNO GENERIRANO z orodja/gimp-v-bezier.mjs – ne urejaj ročno.
// Vir: gimp/primer-poti.svg
// Poti: 1, Bezierjevih krivulj: 8
//
// Točke so prebrane iz GIMP-a (orodje Poti). Znak se riše samo z
// moveTo(x, y) in bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y).
// =====================================================================

// Okvir znaka v koordinatah GIMP slike (uporablja ga js/znak.js za skaliranje)
const ZNAK_OKVIR = { x: 36, y: 36, w: 408, h: 408 };

/**
 * Nariše znak na podani 2D kontekst platna.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} [barva] če je podana, se vse poti pobarvajo s to barvo
 */
function narisiZnak(ctx, barva) {
	// --- obroc ---
	ctx.beginPath();
	ctx.moveTo(240, 40);
	ctx.bezierCurveTo(350.46, 40, 440, 129.54, 440, 240);
	ctx.bezierCurveTo(440, 350.46, 350.46, 440, 240, 440);
	ctx.bezierCurveTo(129.54, 440, 40, 350.46, 40, 240);
	ctx.bezierCurveTo(40, 129.54, 129.54, 40, 240, 40);
	ctx.closePath();
	ctx.moveTo(240, 62);
	ctx.bezierCurveTo(338.31, 62, 418, 141.69, 418, 240);
	ctx.bezierCurveTo(418, 338.31, 338.31, 418, 240, 418);
	ctx.bezierCurveTo(141.69, 418, 62, 338.31, 62, 240);
	ctx.bezierCurveTo(62, 141.69, 141.69, 62, 240, 62);
	ctx.closePath();
	ctx.fillStyle = barva || '#ffffff';
	ctx.fill('evenodd');
}
