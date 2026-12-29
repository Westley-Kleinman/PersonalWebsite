const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
const setMenu = open => menu.setAttribute('aria-expanded', String(open));
menu.hidden = false;
menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'false';
    setMenu(open);
    if (open) nav.querySelector('a').focus({ preventScroll: true });
});

const parts = [...document.querySelectorAll('.part button')];
function selectPart(selected) {
    parts.forEach(button => {
        const open = selected === button;
        button.setAttribute('aria-expanded', String(open));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
    });
}
parts.forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => selectPart(button.getAttribute('aria-expanded') === 'false' ? button : null));
});
document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
    if (!event.target.closest('.part')) selectPart(null);
});
document.addEventListener('focusin', event => {
    if (!event.target.closest('header')) setMenu(false);
    if (!event.target.closest('.hub')) selectPart(null);
});
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (menu.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menu.focus();
    }
    selectPart(null);
});

const theme = document.querySelector('.theme-switch');
const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
theme.hidden = false;
theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

// Previews use separate buttons so one tap on the card always opens the case study.
let playing;
const stopOffscreen = new IntersectionObserver(entries => {
    for (const entry of entries) {
        if (!entry.isIntersecting && playing?.video === entry.target) playing.stop();
    }
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) playing?.stop();
});
for (const video of document.querySelectorAll('.cover video')) {
    const card = video.closest('.interactive-card');
    const button = card.querySelector('.preview');
    const label = button.getAttribute('aria-label');
    button.hidden = false;
    stopOffscreen.observe(video);

    function stop() {
        video.pause();
        card.classList.remove('playing');
        button.querySelector('span').textContent = 'Play preview';
        button.querySelector('path').setAttribute('d', 'M6 4v16l14-8z');
        button.setAttribute('aria-label', label);
        if (playing?.video === video) playing = null;
    }
    function play() {
        playing?.stop();
        playing = { video, stop };
        video.currentTime = 0;
        video.muted = true;
        button.querySelector('span').textContent = 'Stop preview';
        button.querySelector('path').setAttribute('d', 'M5 5h14v14H5Z');
        button.setAttribute('aria-label', label.replace('Play', 'Stop'));
        video.play().catch(() => { if (playing?.video === video) stop(); });
    }
    video.addEventListener('playing', () => card.classList.add('playing'));
    video.addEventListener('ended', stop);
    video.addEventListener('error', () => { stop(); button.hidden = true; });
    button.addEventListener('click', () => playing?.video === video ? stop() : play());
    card.querySelector('.cover').addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse' && !reducedMotion.matches && !navigator.connection?.saveData && playing?.video !== video) play();
    });
    card.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse') stop();
    });
}

const terrain = document.querySelector('.terrain');
if (terrain) {
    let started = false;
    async function loadMap() {
        if (started) return;
        started = true;
        const hint = terrain.querySelector('.hint');
        hint.textContent = 'Loading Vail terrain…';
        try {
            const { showTerrain } = await import('./terrain.js');
            await showTerrain(terrain);
        } catch {
            hint.textContent = 'Showing the still preview. The interactive view requires WebGL and a connection to load the map.';
        }
    }
    const modal = terrain.closest('dialog');
    if (modal) {
        const open = document.querySelector('[aria-controls="map-dialog"]');
        const shortcut = document.createElement('button');
        shortcut.type = 'button';
        shortcut.setAttribute('aria-haspopup', 'dialog');
        shortcut.setAttribute('aria-label', 'Explore Monte in 3D');
        shortcut.setAttribute('aria-controls', modal.id);
        shortcut.innerHTML = 'Monte ' + open.querySelector('svg').outerHTML;
        document.getElementById('venture').replaceWith(shortcut);
        open.hidden = false;
        function showPreview() {
            playing?.stop();
            modal.showModal();
            loadMap();
        }
        open.addEventListener('click', showPreview);
        shortcut.addEventListener('click', showPreview);
        modal.querySelector('.close-map').addEventListener('click', () => modal.close());
        modal.addEventListener('click', event => {
            if (event.target === modal) modal.close();
        });
    } else {
        const nearby = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                nearby.disconnect();
                loadMap();
            }
        }, { rootMargin: '350px' });
        nearby.observe(terrain);
    }
}

// Keep the actual numbers in the document and animate only on the first reveal.
const results = document.querySelector('.facts');
if (results && !reducedMotion.matches) {
    const reveal = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        reveal.disconnect();
        for (const value of results.querySelectorAll('dd')) {
            const original = value.textContent;
            const match = original.match(/^(~?)(\d+(?:\.\d+)?)( g| J| hours|%|×| MB|\+)?$/);
            if (!match || !match[3] || Number(match[2]) < 3) continue;
            const decimals = match[2].includes('.') ? 1 : 0;
            const start = performance.now();
            function update() {
                const t = Math.min(1, (performance.now() - start) / 550);
                const n = Number(match[2]) * (1 - (1 - t) ** 3);
                value.textContent = t === 1 ? original : match[1] + n.toFixed(decimals) + (match[3] || '');
                if (t < 1) requestAnimationFrame(update);
            }
            update();
        }
    });
    reveal.observe(results);
}

// Inspect the original photographs, including the full-resolution project poster.
const photos = [...document.querySelectorAll('.photo img')];
if (photos.length && typeof HTMLDialogElement !== 'undefined') {
    const viewer = document.createElement('dialog');
    viewer.setAttribute('aria-label', 'Project photographs');
    viewer.innerHTML = `
        <div class="viewer-bar">
            <span></span>
            <button type="button" class="prev">← Previous</button>
            <button type="button" class="next-photo">Next →</button>
            <a target="_blank" rel="noopener noreferrer" aria-label="Open full-size image in new tab">Original ↗</a>
            <button type="button" class="close">Close ×</button>
        </div>
        <figure><img alt=""><figcaption></figcaption></figure>`;
    document.body.append(viewer);

    const image = viewer.querySelector('img');
    const close = viewer.querySelector('.close');
    const previous = viewer.querySelector('.prev');
    const next = viewer.querySelector('.next-photo');
    previous.hidden = next.hidden = photos.length === 1;
    let index = 0;
    let opener;

    function display(number) {
        index = (number + photos.length) % photos.length;
        const photo = photos[index];
        image.src = photo.src;
        viewer.querySelector('a').href = photo.src;
        image.alt = photo.alt;
        viewer.querySelector('figcaption').textContent = photo.alt;
        viewer.querySelector('span').textContent = `${index + 1} / ${photos.length}`;
    }

    photos.forEach((photo, number) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'zoom';
        button.setAttribute('aria-label', 'Enlarge image: ' + photo.alt);
        button.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>';
        photo.parentElement.append(button);
        photo.parentElement.addEventListener('click', () => {
            opener = button;
            display(number);
            viewer.showModal();
            close.focus();
        });
    });
    close.addEventListener('click', () => viewer.close());
    previous.addEventListener('click', () => display(index - 1));
    next.addEventListener('click', () => display(index + 1));
    viewer.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') display(index - 1);
        if (event.key === 'ArrowRight') display(index + 1);
    });
    viewer.addEventListener('click', event => {
        if (event.target === viewer) viewer.close();
    });
    viewer.addEventListener('close', () => opener.focus({ preventScroll: true }));
}

const chart = document.querySelector('.energy');
if (chart) {
    const mass = chart.querySelector('#mass');
    const height = chart.querySelector('#height');
    const point = chart.querySelector('circle');
    const travel = 2;
    const capacity = 200;

    // SVG plot bounds are x = 36..344 (m) and y = 172..14 (J).
    function updateChart() {
        const force = Number(mass.value) * 9.81;
        const limit = Math.min(travel, capacity / force);
        height.max = Math.floor(limit * 1000) / 1000;
        const drop = Number(height.value);
        const energy = drop * force;
        const x = meters => 36 + 308 * meters / travel;
        const y = joules => 172 - 158 * joules / capacity;
        chart.querySelector('.slope').setAttribute('d', `M36 172L${x(limit)} ${y(limit * force)}`);
        chart.querySelector('.guide').setAttribute('d', `M36 ${y(energy)}H${x(drop)}V172`);
        point.setAttribute('cx', x(drop));
        point.setAttribute('cy', y(energy));
        chart.querySelector('#distance').textContent = drop.toFixed(3) + ' m';
        chart.querySelector('output').value = energy.toFixed(1) + ' J';
    }
    chart.hidden = false;
    chart.addEventListener('input', updateChart);
    updateChart();
}
