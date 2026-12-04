# alfaRomeoCopy

Potek izdelave logota: [https://paco208.github.io/alfaRomeoCopy/znak.html](https://paco208.github.io/alfaRomeoCopy/znak.html) --glavno

Link do strani: [https://paco208.github.io/alfaRomeoCopy/ ](https://paco208.github.io/alfaRomeoCopy/)

Šolska kopija domače strani [alfaromeo.si](https://www.alfaromeo.si/) (HTML5, CSS, JavaScript).
Znak Alfa Romeo je narisan z Bezierjevimi krivuljami na dva načina:

1. **Canvas** – funkcija `narisiZnak(ctx)` v `js/znak-canvas.js` riše samo z
   `moveTo` in `bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)`.
2. **SVG** – značka `<svg>` s `<path d="M … C …">` (v glavi `index.html` in na `znak.html`).

Točke za oba znaka so prebrane iz GIMP-a (orodje *Poti*).

## Strani

| Datoteka | Vsebina |
| --- | --- |
| `index.html` | kopija domače strani: glava z mega menijem, drsnik, modeli, »klik stran«, ploščice, noga. `<svg>` znak je v glavi, canvas znak v nogi. |
| `znak.html` | izdelava znaka: originalna slika, canvas (`bezierCurveTo`, s prikazom kontrolnih točk) in `<svg>` drug ob drugem + izpis kode. |

## Izdelava znaka v GIMP-u

1. Shrani originalni znak kot **`img/alfa-romeo-original.png`**
   (npr. <https://www.alfaromeo.si/content/dam/alfa/cross/integrations/header/logo-alfa-white.png>).
   Slika originalnega znaka mora biti priložena nalogi.
2. Odpri jo v GIMP-u in z orodjem **Poti** (`B`) obkroži dele znaka.
   - klik = sidrna točka, vlečenje = ročici (kontrolni točki)
   - `Ctrl` + klik na prvo točko zapre obris
   - luknje (notranjost obroča, črk …) dodaj v **isto** pot kot zunanji obris – riše se s pravilom `evenodd`
3. Barvo poti določiš z imenom poti, npr. `obroc #ffffff`, `kriz #c8102e`. Pot brez barve je bela.
4. Okno *Poti* → desni klik → *Izvozi pot…* → *Izvozi vse poti iz te slike* → `gimp/znak-poti.svg`.
5. Zaženi:

   ```bash
   node orodja/gimp-v-bezier.mjs gimp/znak-poti.svg
   ```

   Skripta zapiše `js/znak-canvas.js` (klici `ctx.bezierCurveTo(...)`) in posodobi `<svg>`
   v `index.html` in `znak.html` (med oznakama `<!-- ZNAK-SVG:ZACETEK -->` in `<!-- ZNAK-SVG:KONEC -->`).
   - `--obrni` – obrne vrstni red risanja, če spodnje poti prekrijejo zgornje
   - `--barva=#hex` – privzeta barva za poti brez barve v imenu

Trenutni znak: `gimp/znak-poti.svg` – 7 poti, 220 Bezierjevih krivulj (`bezierCurveTo`). Original: `img/alfa-romeo-original.png`.

Skripta zapiše tudi `favicon.svg` (ikona v zavihku). Za brskalnike brez podpore SVG ikon sta zraven
`favicon-32.png` in `apple-touch-icon.png` (180 × 180, temno ozadje) – če znak spremeniš, ju ponovno izvozi
(npr. odpri `favicon.svg` v GIMP-u v velikosti 32 oz. 180 px → *Izvozi kot*).

GIMP 3 shrani ime poti v `<title>`, starejši GIMP pa v `id` – skripta prebere oboje.

## Zagon

Odpri `index.html` v brskalniku ali vključi GitHub Pages (Settings → Pages → `main` / root).

## Viri

- Fotografije vozil se nalagajo neposredno z alfaromeo.si.
- Pisavi Archivo in Inter (SIL Open Font License, glej `fonts/`).
- Stran je šolski projekt in ni uradna stran znamke Alfa Romeo.
