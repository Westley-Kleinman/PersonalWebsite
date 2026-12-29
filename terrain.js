// Vail uses the published Monte elevation grid and geographic trail coordinates.
import * as THREE from './vendor/three.module.min.js';

const clamp = THREE.MathUtils.clamp;
const radius = 5;
const base = -1.32;
const relief = 2.45;

function makeTerrain(data, runs) {
    const { gridWidth: width, gridHeight: height, elevations, minElevation, maxElevation, usedBounds } = data;
    const { minLat, maxLat, minLng, maxLng } = usedBounds;
    const group = new THREE.Group();

    // Monte's Vail bounds are square in ground distance. Row zero faces north.
    function elevation(x, z) {
        const col = (x / 10 + .5) * (width - 1);
        const row = (z / 10 + .5) * (height - 1);
        const i = Math.floor(col);
        const j = Math.floor(row);
        const sample = (a, b) => elevations[Math.min(b, height - 1) * width + Math.min(a, width - 1)];
        const across = k => THREE.MathUtils.lerp(sample(i, k), sample(i + 1, k), col - i);
        const meters = THREE.MathUtils.lerp(across(j), across(j + 1), row - j);
        return (meters - minElevation) / (maxElevation - minElevation) * relief - 1;
    }

    // One canvas texture keeps the routes registered to the relief in every view.
    const texture = document.createElement('canvas');
    const size = texture.width = texture.height = 2048;
    const ctx = texture.getContext('2d');
    ctx.lineWidth = 6;
    ctx.lineCap = ctx.lineJoin = 'round';
    const colors = { easy: '#36804a', intermediate: '#1164c1', advanced: '#1e2330' };
    for (const [difficulty, points] of runs) {
        ctx.beginPath();
        ctx.strokeStyle = colors[difficulty];
        for (const [lng, lat] of points) {
            ctx.lineTo(size * (lng - minLng) / (maxLng - minLng), size * (maxLat - lat) / (maxLat - minLat));
        }
        ctx.stroke();
    }
    const map = new THREE.CanvasTexture(texture);
    map.colorSpace = THREE.SRGBColorSpace;

    const plane = new THREE.PlaneGeometry(10, 10, width - 1, height - 1);
    plane.rotateX(-Math.PI / 2);
    const { position, uv } = plane.attributes;
    for (let i = 0; i < position.count; i++) {
        let x = position.getX(i), z = position.getZ(i);
        const scale = radius / Math.max(radius, Math.hypot(x, z));
        x *= scale;
        z *= scale;
        position.setXYZ(i, x, elevation(x, z), z);
        uv.setXY(i, x / 10 + .5, .5 - z / 10);
    }
    plane.computeVertexNormals();
    const surface = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ color: 0xfaf8f5, roughness: .88 }));
    const routes = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({
        map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
    }));
    const mesh = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({
        color: 0x223751, wireframe: true, transparent: true, opacity: .58
    }));
    mesh.position.y = .008;
    group.add(surface, routes, mesh);

    function wall(points, color) {
        const vertices = [], indices = [];
        for (const [x, z] of points) {
            const n = vertices.length / 3;
            vertices.push(x, base, z, x, elevation(x, z), z);
            if (n) indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
        }
        const shape = new THREE.BufferGeometry();
        shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        shape.setIndex(indices);
        shape.computeVertexNormals();
        const strip = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }));
        group.add(strip);
        return strip;
    }
    const rim = wall(Array.from({ length: 361 }, (_, i) => {
        const angle = i * Math.PI / 180;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
    }), 0xe7e2db);
    const cut = wall(Array.from({ length: width }, (_, i) => [10 * i / (width - 1) - radius, 0]), 0xff6327);
    const section = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
    return { group, routes, surface, setMode(mode) {
        mesh.visible = mode === 'mesh';
        routes.visible = !mesh.visible;
        cut.visible = mode === 'cut';
        for (const part of [surface, routes, rim]) {
            part.material.clippingPlanes = cut.visible ? section : null;
        }
    }};
}

export async function showTerrain(element) {
    const read = async file => {
        const response = await fetch('images/Monte/vail-' + file + '.json');
        if (!response.ok) throw new Error('Missing terrain data');
        return response.json();
    };
    const [data, runs] = await Promise.all([read('terrain'), read('trails')]);
    const canvas = element.querySelector('canvas');
    const stage = canvas.parentElement;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.localClippingEnabled = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const camera = new THREE.OrthographicCamera(-6, 6, 5, -5, .1, 80);
    const scene = new THREE.Scene();
    const terrain = makeTerrain(data, runs);
    const key = new THREE.DirectionalLight(0xfff8ea, 1.94);
    key.position.set(-5, 6, -2);
    scene.add(terrain.group, key, new THREE.HemisphereLight(0xf8fbff, 0xb5c3de, 1.42));

    let yaw, pitch, zoom, aspect = 1;
    const marker = new THREE.Mesh(new THREE.SphereGeometry(.09), new THREE.MeshBasicMaterial({ color: 0xff4a06 }));
    const probe = document.createElement('output');
    probe.className = 'probe';
    stage.append(probe);
    scene.add(marker);
    function clearMarker() {
        marker.visible = false;
        probe.hidden = true;
    }
    function frame() {
        camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(22);
        camera.lookAt(0, 0, 0);
        // Leave room for the lifted trails and the base as the camera tilts overhead.
        const halfHeight = 5 * Math.sin(pitch) + (1.32 + terrain.routes.position.y / 2) * Math.cos(pitch) + .42;
        camera.right = Math.max(5.85, halfHeight * aspect);
        camera.left = -camera.right;
        camera.top = camera.right / aspect;
        camera.bottom = -camera.top;
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
    }
    function reset() {
        clearMarker();
        yaw = 2.85;
        pitch = .68;
        zoom = 1;
    }
    function resize() {
        const { clientWidth: w, clientHeight: h } = stage;
        if (!w || !h) return;
        aspect = w / h;
        renderer.setSize(w, h, false);
        frame();
    }
    reset();
    new ResizeObserver(resize).observe(stage);

    // Select a point on the visible surface, then undo the display exaggeration.
    const ray = new THREE.Raycaster();
    function inspect(x, y) {
        const rect = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: (x - rect.left) * 2 / rect.width - 1, y: 1 - (y - rect.top) * 2 / rect.height }, camera);
        const point = ray.intersectObject(terrain.surface).find(hit => !terrain.surface.material.clippingPlanes || hit.point.z <= 0)?.point;
        if (!point) return clearMarker();
        marker.position.copy(point);
        marker.visible = true;
        const ratio = (point.y - terrain.group.position.y + 1) / relief;
        const meters = THREE.MathUtils.lerp(data.minElevation, data.maxElevation, ratio);
        probe.textContent = '≈ ' + Math.round(meters).toLocaleString('en-US') + ' m';
        probe.hidden = false;
    }
    let drag, start;
    canvas.addEventListener('pointerdown', event => {
        if (!event.isPrimary) return;
        canvas.setPointerCapture(event.pointerId);
        start = drag = [event.clientX, event.clientY];
    });
    canvas.addEventListener('pointerup', event => {
        if (event.isPrimary && start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) < 4) {
            inspect(event.clientX, event.clientY);
            frame();
        }
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    canvas.addEventListener('pointermove', event => {
        if (!drag || !event.isPrimary) return;
        yaw -= (event.clientX - drag[0]) * .012;
        pitch = clamp(pitch + (event.clientY - drag[1]) * .009, .09, 1.56);
        drag = [event.clientX, event.clientY];
        frame();
    });
    function move(action) {
        if (action === 'reset') reset();
        if (action === 'left') yaw += .16;
        if (action === 'right') yaw -= .16;
        if (action === 'up' || action === 'down') pitch = clamp(pitch + (action === 'up' ? .12 : -.12), .09, 1.56);
        if (action === 'out' || action === 'in') zoom = clamp(zoom * (action === 'in' ? 1.2 : 1 / 1.2), .7, 3);
        frame();
    }
    const keys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Home: 'reset', '+': 'in', '=': 'in', '-': 'out' };
    canvas.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            const rect = canvas.getBoundingClientRect();
            inspect(rect.left + rect.width / 2, rect.top + rect.height / 2);
            frame();
            return;
        }
        if (!Object.hasOwn(keys, event.key)) return;
        event.preventDefault();
        move(keys[event.key]);
    });
    element.querySelectorAll('[data-camera]').forEach(button => button.addEventListener('click', () => move(button.dataset.camera)));

    const notes = {
        solid: 'Drag to rotate. Tap a point or press Enter at center for elevation. Relief is exaggerated.',
        mesh: 'The wireframe shows the triangles built from a 120 × 120 elevation grid.',
        cut: 'A slice through the center reveals the relief above the display base.',
        lift: 'The trail layer lifts away from the terrain to show how the data lines up.'
    };
    const modes = element.querySelectorAll('[data-mode]');
    let animation;
    function select(mode) {
        cancelAnimationFrame(animation);
        clearMarker();
        terrain.setMode(mode);
        modes.forEach(b => b.setAttribute('aria-pressed', String(mode === b.dataset.mode)));
        element.querySelector('.hint').textContent = notes[mode];
        if (mode === 'cut') { yaw = .16; pitch = .36; zoom = 1; }
        if (mode === 'lift') { yaw = 2.85; pitch = .45; zoom = .94; }
        if (mode === 'solid' || mode === 'mesh') reset();
        const start = performance.now();
        const from = terrain.routes.position.y;
        const to = mode === 'lift' ? 2 : 0;
        const instant = from === to || matchMedia('(prefers-reduced-motion: reduce)').matches;
        function tick() {
            const t = instant ? 1 : Math.min(1, (performance.now() - start) / 550);
            terrain.routes.position.y = from + (to - from) * (1 - (1 - t) ** 3);
            terrain.group.position.y = -terrain.routes.position.y / 2;
            frame();
            if (t < 1) animation = requestAnimationFrame(tick);
        }
        tick();
    }
    modes.forEach(button => button.addEventListener('click', () => select(button.dataset.mode)));
    select('solid');
    resize();
    element.querySelectorAll('canvas, .camera, .modes').forEach(control => { control.hidden = false; });
    element.querySelector('img').hidden = true;
}
