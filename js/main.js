// =====================================================================
// Alfa Romeo kopija – meniji, hero drsnik, carousel modelov
// =====================================================================

// ---------- Spustni meniji (Modeli / Nakup / Lastniki / Alfa Svet) ----------
(() => {
	const topbar = document.getElementById('topbar');
	const buttons = [...document.querySelectorAll('.nav-btn')];
	const burger = document.getElementById('burger');
	if (!topbar || !buttons.length) return;

	function closeAll(except) {
		buttons.forEach((b) => {
			if (b === except) return;
			b.setAttribute('aria-expanded', 'false');
			document.getElementById(b.getAttribute('aria-controls'))?.classList.remove('open');
		});
	}

	function updateBar() {
		const anyOpen = buttons.some((b) => b.getAttribute('aria-expanded') === 'true');
		topbar.classList.toggle('is-open', anyOpen);
	}

	buttons.forEach((btn) => {
		btn.addEventListener('click', (e) => {
			e.stopPropagation();
			const panel = document.getElementById(btn.getAttribute('aria-controls'));
			const open = btn.getAttribute('aria-expanded') !== 'true';
			closeAll(btn);
			btn.setAttribute('aria-expanded', String(open));
			panel?.classList.toggle('open', open);
			updateBar();
		});
	});

	// klik izven menija ga zapre
	document.addEventListener('click', (e) => {
		if (!topbar.contains(e.target)) {
			closeAll();
			updateBar();
		}
	});

	document.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape') return;
		closeAll();
		updateBar();
		setBurger(false);
	});

	// hamburger na manjših zaslonih
	function setBurger(open) {
		if (!burger) return;
		document.body.classList.toggle('nav-open', open);
		burger.setAttribute('aria-expanded', String(open));
		burger.setAttribute('aria-label', open ? 'Zapri meni' : 'Odpri meni');
	}

	burger?.addEventListener('click', () => {
		setBurger(!document.body.classList.contains('nav-open'));
	});

	// ob povečanju okna na namizno širino zapri mobilni meni
	window.matchMedia('(min-width: 1001px)').addEventListener('change', (e) => {
		if (e.matches) setBurger(false);
	});
})();

// ---------- Hero drsnik ----------
(() => {
	const hero = document.getElementById('hero');
	if (!hero) return;
	const INTERVAL = 7000; // ms – kako dolgo je diapozitiv viden
	const slides = [...hero.querySelectorAll('.slide')];
	let current = 0;
	let timer;

	function goTo(index) {
		current = (index + slides.length) % slides.length;
		slides.forEach((s, i) => {
			s.classList.toggle('active', i === current);
			// skriti diapozitivi naj ne prejemajo fokusa (Tab)
			s.inert = i !== current;
			// sliko naslednjega diapozitiva naloži vnaprej
			if (i === (current + 1) % slides.length) {
				s.querySelector('img')?.removeAttribute('loading');
			}
		});
		restart();
	}

	function restart() {
		clearInterval(timer);
		timer = setInterval(() => goTo(current + 1), INTERVAL);
	}

	document.getElementById('heroPrev')?.addEventListener('click', () => goTo(current - 1));
	document.getElementById('heroNext')?.addEventListener('click', () => goTo(current + 1));

	// premor, ko je miška nad drsnikom
	hero.addEventListener('mouseenter', () => clearInterval(timer));
	hero.addEventListener('mouseleave', restart);

	goTo(0);
})();

// ---------- Carousel modelov ----------
(() => {
	const track = document.getElementById('modelsTrack');
	const prev = document.getElementById('modelsPrev');
	const next = document.getElementById('modelsNext');
	if (!track) return;

	function step() {
		const card = track.querySelector('.model-card');
		const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
		return card ? card.offsetWidth + gap : 300;
	}

	const bar = document.getElementById('modelsBar');

	function update() {
		const max = track.scrollWidth - track.clientWidth - 2;
		prev.disabled = track.scrollLeft <= 2;
		next.disabled = track.scrollLeft >= max;
		// progresna črta: širina = viden del, položaj = koliko smo pomaknili
		if (bar) {
			const vidno = track.clientWidth / track.scrollWidth;
			const pomik = max > 0 ? track.scrollLeft / max : 0;
			bar.style.width = vidno * 100 + '%';
			bar.style.left = pomik * (1 - vidno) * 100 + '%';
		}
	}

	prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
	next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
	track.addEventListener('scroll', update, { passive: true });
	window.addEventListener('resize', update);
	update();
})();
