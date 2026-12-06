const SVG_NS = 'http://www.w3.org/2000/svg';

const PUZZLES = [
    {
        id: 'bowtie',
        name: '1. Bowtie',
        note: 'All corners have an even number of roads — start anywhere and return!',
        vertices: [
            { x: 170, y: 135 },
            { x: 170, y: 425 },
            { x: 400, y: 280 },
            { x: 630, y: 135 },
            { x: 630, y: 425 },
        ],
        edges: [
            { u: 0, v: 1 }, { u: 1, v: 2 }, { u: 2, v: 0 },
            { u: 2, v: 3 }, { u: 3, v: 4 }, { u: 4, v: 2 },
        ],
    },
    {
        id: 'house',
        name: '2. Classic House',
        note: 'The famous "House of Nicholas"! Look closely at the bottom two corners.',
        vertices: [
            { x: 400, y: 80 },
            { x: 240, y: 225 },
            { x: 560, y: 225 },
            { x: 240, y: 475 },
            { x: 560, y: 475 },
        ],
        edges: [
            { u: 0, v: 1 }, { u: 0, v: 2 }, { u: 1, v: 2 },
            { u: 1, v: 3 }, { u: 2, v: 4 }, { u: 3, v: 4 },
            { u: 1, v: 4 }, { u: 2, v: 3 },
        ],
    },
    {
        id: 'fish',
        name: '3. Paper Fish',
        note: 'Find the two corners with 3 roads — one is your start, the other is your finish.',
        vertices: [
            { x: 155, y: 280 },
            { x: 325, y: 140 },
            { x: 325, y: 420 },
            { x: 495, y: 280 },
            { x: 645, y: 165 },
            { x: 645, y: 395 },
        ],
        edges: [
            { u: 0, v: 1 }, { u: 0, v: 2 }, { u: 1, v: 2 },
            { u: 1, v: 3 }, { u: 2, v: 3 },
            { u: 3, v: 4 }, { u: 4, v: 5 }, { u: 5, v: 3 },
        ],
    },
    {
        id: 'star',
        name: '4. Five-Point Star',
        note: 'Every corner connects to all 4 others (degree 4). Any corner works!',
        vertices: Array.from({ length: 5 }, (_, i) => {
            const a = -Math.PI / 2 + (2 * Math.PI * i) / 5;
            return {
                x: Math.round(400 + 210 * Math.cos(a)),
                y: Math.round(290 + 210 * Math.sin(a)),
            };
        }),
        edges: (() => {
            const out = [];
            for (let i = 0; i < 5; i++) {
                for (let j = i + 1; j < 5; j++) out.push({ u: i, v: j });
            }
            return out;
        })(),
    },
    {
        id: 'gem',
        name: '5. Crystal Gem',
        note: 'A 3D octahedron flattened out — every corner has 4 roads.',
        vertices: [
            { x: 400, y: 68 },
            { x: 150, y: 470 },
            { x: 650, y: 470 },
            { x: 400, y: 395 },
            { x: 335, y: 280 },
            { x: 465, y: 280 },
        ],
        edges: [
            { u: 0, v: 1 }, { u: 1, v: 2 }, { u: 2, v: 0 },
            { u: 3, v: 4 }, { u: 4, v: 5 }, { u: 5, v: 3 },
            { u: 0, v: 4 }, { u: 0, v: 5 },
            { u: 1, v: 3 }, { u: 1, v: 4 },
            { u: 2, v: 3 }, { u: 2, v: 5 },
        ],
    },
    {
        id: 'window',
        name: '6. 2×2 Window',
        note: 'Can you trace this window frame? Try it — then check the corner counts!',
        vertices: [
            { x: 225, y: 105 }, { x: 400, y: 105 }, { x: 575, y: 105 },
            { x: 225, y: 280 }, { x: 400, y: 280 }, { x: 575, y: 280 },
            { x: 225, y: 455 }, { x: 400, y: 455 }, { x: 575, y: 455 },
        ],
        edges: [
            { u: 0, v: 1 }, { u: 1, v: 2 },
            { u: 3, v: 4 }, { u: 4, v: 5 },
            { u: 6, v: 7 }, { u: 7, v: 8 },
            { u: 0, v: 3 }, { u: 3, v: 6 },
            { u: 1, v: 4 }, { u: 4, v: 7 },
            { u: 2, v: 5 }, { u: 5, v: 8 },
        ],
    },
    {
        id: 'konigsberg7',
        name: '7. Königsberg (7 Bridges)',
        note: 'The 1736 puzzle that invented graph theory! Cross all 7 bridges once.',
        river: true,
        labels: [
            { x: 400, y: 66, text: 'North Bank' },
            { x: 235, y: 332, text: 'Island A' },
            { x: 400, y: 505, text: 'South Bank' },
            { x: 575, y: 332, text: 'Island B' },
        ],
        vertices: [
            { x: 400, y: 108 },
            { x: 235, y: 280 },
            { x: 400, y: 452 },
            { x: 575, y: 280 },
        ],
        edges: [
            { u: 0, v: 1, curve: -36 },
            { u: 0, v: 1, curve: 36 },
            { u: 2, v: 1, curve: -36 },
            { u: 2, v: 1, curve: 36 },
            { u: 1, v: 3, curve: 0 },
            { u: 0, v: 3, curve: 0 },
            { u: 2, v: 3, curve: 0 },
        ],
    },
    {
        id: 'konigsberg8',
        name: '8. Königsberg (+1 Bridge)',
        note: 'Add just 1 new bridge between North Bank and Island B. Suddenly it works!',
        river: true,
        labels: [
            { x: 400, y: 66, text: 'North Bank' },
            { x: 235, y: 332, text: 'Island A' },
            { x: 400, y: 505, text: 'South Bank' },
            { x: 575, y: 332, text: 'Island B' },
        ],
        vertices: [
            { x: 400, y: 108 },
            { x: 235, y: 280 },
            { x: 400, y: 452 },
            { x: 575, y: 280 },
        ],
        edges: [
            { u: 0, v: 1, curve: -36 },
            { u: 0, v: 1, curve: 36 },
            { u: 2, v: 1, curve: -36 },
            { u: 2, v: 1, curve: 36 },
            { u: 1, v: 3, curve: 0 },
            { u: 0, v: 3, curve: -34 },
            { u: 0, v: 3, curve: 34 },
            { u: 2, v: 3, curve: 0 },
        ],
    },
];

const board = document.getElementById('board');
const riverLayer = document.getElementById('river-layer');
const edgesLayer = document.getElementById('edges-layer');
const vertsLayer = document.getElementById('verts-layer');
const walkerEl = document.getElementById('walker');
const puzzleListEl = document.getElementById('puzzle-list');
const showDegreesEl = document.getElementById('show-degrees');
const undoBtn = document.getElementById('undo-btn');
const resetBtn = document.getElementById('reset-btn');
const solveBtn = document.getElementById('solve-btn');
const edgeProgressEl = document.getElementById('edge-progress');
const degreeLegendEl = document.getElementById('degree-legend');
const verdictWord = document.getElementById('verdict-word');
const verdictSub = document.getElementById('verdict-sub');
const hintEl = document.getElementById('hint');
const evenCountEl = document.getElementById('even-count');
const oddCountEl = document.getElementById('odd-count');
const buildRuleTextEl = document.getElementById('build-rule-text');
const testCustomBtn = document.getElementById('test-custom-btn');

let mode = 'draw';                // 'draw' | 'build'
let currentPuzzleIdx = 0;
let usingCustomGraph = false;
let showDegrees = false;
let buildTool = 'dot';            // 'dot' | 'erase'
let selectedBuildVertex = null;

// Active graph state
let graph = {
    vertices: [],
    edges: [],
    river: false,
    labels: [],
};

// Custom build graph preserved when switching Build <-> Draw
let customGraph = {
    vertices: [
        { x: 260, y: 180 },
        { x: 540, y: 180 },
        { x: 540, y: 390 },
        { x: 260, y: 390 },
    ],
    edges: [
        { u: 0, v: 1, curve: 0 },
        { u: 1, v: 2, curve: 0 },
        { u: 2, v: 3, curve: 0 },
        { u: 3, v: 0, curve: 0 },
        { u: 0, v: 2, curve: 0 },
    ],
};

// Trace state in Draw mode
let currentVertex = null;
let traceEdges = [];              // array of { edgeIdx, from, to }
let solvedSet = new Set();        // puzzle IDs solved this session
let solveTimers = [];
let dragActive = false;

const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
};

/* ---------- graph helpers ---------- */

function assignCurves(edges) {
    // Auto-space parallel edges in custom graphs that don't specify explicit curves
    const groups = new Map();
    edges.forEach((e, i) => {
        const a = Math.min(e.u, e.v);
        const b = Math.max(e.u, e.v);
        const key = `${a}-${b}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(i);
    });
    return edges.map((e, i) => {
        if (typeof e.curve === 'number') return { ...e };
        const a = Math.min(e.u, e.v);
        const b = Math.max(e.u, e.v);
        const list = groups.get(`${a}-${b}`);
        if (list.length === 1) return { ...e, curve: 0 };
        const pos = list.indexOf(i);
        const spread = (pos - (list.length - 1) / 2) * 52;
        // Keep curve consistent with canonical orientation (a -> b)
        return { ...e, curve: e.u === a ? spread : -spread };
    });
}

function getDegrees(g) {
    const deg = new Array(g.vertices.length).fill(0);
    for (const e of g.edges) {
        deg[e.u]++;
        deg[e.v]++;
    }
    return deg;
}

function isConnected(g) {
    const active = [];
    const deg = getDegrees(g);
    for (let i = 0; i < g.vertices.length; i++) {
        if (deg[i] > 0) active.push(i);
    }
    if (active.length === 0) return false;
    const adj = Array.from({ length: g.vertices.length }, () => []);
    for (const e of g.edges) {
        adj[e.u].push(e.v);
        adj[e.v].push(e.u);
    }
    const seen = new Set([active[0]]);
    const q = [active[0]];
    while (q.length) {
        const v = q.shift();
        for (const nxt of adj[v]) {
            if (!seen.has(nxt)) {
                seen.add(nxt);
                q.push(nxt);
            }
        }
    }
    return active.every(v => seen.has(v));
}

function analyzeGraph(g) {
    const deg = getDegrees(g);
    const activeCount = deg.filter(d => d > 0).length;
    const oddVerts = [];
    const evenVerts = [];
    deg.forEach((d, i) => {
        if (d === 0) return;
        if (d % 2 === 1) oddVerts.push(i);
        else evenVerts.push(i);
    });
    const connected = g.edges.length > 0 && isConnected(g);
    const solvable = connected && (oddVerts.length === 0 || oddVerts.length === 2);
    return {
        deg,
        activeCount,
        oddVerts,
        evenVerts,
        connected,
        solvable,
        hasCircuit: connected && oddVerts.length === 0,
    };
}

function findEulerianTour(g) {
    const info = analyzeGraph(g);
    if (!info.solvable) return null;
    const start = info.oddVerts.length === 2
        ? info.oddVerts[0]
        : info.deg.findIndex(d => d > 0);

    const used = new Set();
    const stack = [{ v: start, viaEdge: null, from: null }];
    const result = [];

    while (stack.length) {
        const top = stack[stack.length - 1];
        let nextIdx = -1;
        for (let i = 0; i < g.edges.length; i++) {
            if (used.has(i)) continue;
            const e = g.edges[i];
            if (e.u === top.v || e.v === top.v) {
                nextIdx = i;
                break;
            }
        }
        if (nextIdx !== -1) {
            used.add(nextIdx);
            const e = g.edges[nextIdx];
            const nxt = e.u === top.v ? e.v : e.u;
            stack.push({ v: nxt, viaEdge: nextIdx, from: top.v });
        } else {
            const popped = stack.pop();
            if (popped.viaEdge !== null) {
                result.push({ edgeIdx: popped.viaEdge, from: popped.from, to: popped.v });
            }
        }
    }
    result.reverse();
    return { start, steps: result };
}

/* ---------- edge geometry ---------- */

function edgeGeometry(e) {
    const a = graph.vertices[e.u];
    const b = graph.vertices[e.v];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const c = e.curve || 0;
    const mx = (a.x + b.x) / 2 + nx * c;
    const my = (a.y + b.y) / 2 + ny * c;
    // Quadratic bezier control point to pass through (mx, my) at t=0.5:
    const cx = 2 * mx - (a.x + b.x) / 2;
    const cy = 2 * my - (a.y + b.y) / 2;
    const d = c === 0
        ? `M ${a.x} ${a.y} L ${b.x} ${b.y}`
        : `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
    return { d, mx, my };
}

/* ---------- controls ---------- */

document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

showDegreesEl.addEventListener('change', () => {
    showDegrees = showDegreesEl.checked;
    board.classList.toggle('show-degrees', showDegrees);
    degreeLegendEl.hidden = !showDegrees;
});

undoBtn.addEventListener('click', stepBack);
resetBtn.addEventListener('click', resetTrace);
solveBtn.addEventListener('click', watchSolution);

document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        buildTool = btn.dataset.tool;
        selectedBuildVertex = null;
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('active', b === btn));
        render();
    });
});

testCustomBtn.addEventListener('click', () => {
    usingCustomGraph = true;
    setMode('draw');
});

document.getElementById('clear-build-btn').addEventListener('click', () => {
    customGraph = { vertices: [], edges: [] };
    selectedBuildVertex = null;
    loadActiveGraph();
    render();
});

window.addEventListener('keydown', e => {
    if (mode !== 'draw') return;
    if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBack();
    } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetTrace();
    }
});

/* ---------- mode & graph loading ---------- */

function setMode(next) {
    if (next === mode) return;
    stopSolveAnimation();
    mode = next;
    selectedBuildVertex = null;
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    document.getElementById('draw-controls').hidden = mode !== 'draw';
    document.getElementById('build-controls').hidden = mode !== 'build';

    if (mode === 'build') {
        usingCustomGraph = true;
        showDegrees = true;
        showDegreesEl.checked = true;
    }
    loadActiveGraph();
    render();
}

function loadPuzzle(idx) {
    stopSolveAnimation();
    currentPuzzleIdx = idx;
    usingCustomGraph = false;
    loadActiveGraph();
    renderPuzzleList();
    render();
}

function loadActiveGraph() {
    if (mode === 'build' || usingCustomGraph) {
        graph = {
            vertices: customGraph.vertices.map(v => ({ ...v })),
            edges: assignCurves(customGraph.edges),
            river: false,
            labels: [],
        };
    } else {
        const p = PUZZLES[currentPuzzleIdx];
        graph = {
            vertices: p.vertices.map(v => ({ ...v })),
            edges: assignCurves(p.edges),
            river: !!p.river,
            labels: p.labels || [],
        };
    }
    currentVertex = null;
    traceEdges = [];
}

function renderPuzzleList() {
    puzzleListEl.innerHTML = '';
    PUZZLES.forEach((p, idx) => {
        const btn = document.createElement('button');
        btn.className = 'puzzle-btn' + (!usingCustomGraph && idx === currentPuzzleIdx ? ' active' : '');
        const info = analyzeGraph({ vertices: p.vertices, edges: p.edges });
        let statusHTML = '';
        if (solvedSet.has(p.id)) {
            statusHTML = '<span class="puzzle-status solved">✓</span>';
        } else if (!info.solvable) {
            statusHTML = '<span class="puzzle-status impossible" title="Can it be done?">?</span>';
        }
        btn.innerHTML = `<span>${p.name}</span>${statusHTML}`;
        btn.addEventListener('click', () => loadPuzzle(idx));
        puzzleListEl.appendChild(btn);
    });
}

/* ---------- tracing logic ---------- */

function tracedEdgeSet() {
    return new Set(traceEdges.map(s => s.edgeIdx));
}

function availableEdgesFrom(v) {
    if (v === null) return [];
    const used = tracedEdgeSet();
    const out = [];
    graph.edges.forEach((e, idx) => {
        if (used.has(idx)) return;
        if (e.u === v || e.v === v) out.push(idx);
    });
    return out;
}

function startAtVertex(v) {
    stopSolveAnimation();
    if (traceEdges.length > 0) return;
    if (availableEdgesFrom(v).length === 0) return; // corner with no roads
    currentVertex = v;
    render();
}

function takeEdge(edgeIdx) {
    stopSolveAnimation();
    const used = tracedEdgeSet();
    if (used.has(edgeIdx)) return;
    const e = graph.edges[edgeIdx];

    if (currentVertex === null) {
        // Allow starting directly by clicking an edge: start at u and cross to v
        currentVertex = e.u;
    }
    if (e.u !== currentVertex && e.v !== currentVertex) return;

    const to = e.u === currentVertex ? e.v : e.u;
    traceEdges.push({ edgeIdx, from: currentVertex, to });
    currentVertex = to;

    if (traceEdges.length === graph.edges.length && !usingCustomGraph) {
        solvedSet.add(PUZZLES[currentPuzzleIdx].id);
        renderPuzzleList();
    }
    render();
}

function clickVertexInDraw(v) {
    if (currentVertex === null) {
        startAtVertex(v);
        return;
    }
    if (v === currentVertex) return;
    // Find first untraced edge connecting currentVertex and v
    const avail = availableEdgesFrom(currentVertex);
    const match = avail.find(idx => {
        const e = graph.edges[idx];
        return (e.u === currentVertex && e.v === v) || (e.v === currentVertex && e.u === v);
    });
    if (match !== undefined) takeEdge(match);
}

function stepBack() {
    stopSolveAnimation();
    if (traceEdges.length === 0) {
        currentVertex = null;
    } else {
        const last = traceEdges.pop();
        currentVertex = last.from;
        if (traceEdges.length === 0) {
            // Keep the starting corner selected so user can pick a different first road
        }
    }
    render();
}

function resetTrace() {
    stopSolveAnimation();
    currentVertex = null;
    traceEdges = [];
    render();
}

function stopSolveAnimation() {
    solveTimers.forEach(t => clearTimeout(t));
    solveTimers = [];
}

function watchSolution() {
    stopSolveAnimation();
    const tour = findEulerianTour(graph);
    if (!tour) {
        // Reveal corner degrees to explain why it's impossible
        showDegrees = true;
        showDegreesEl.checked = true;
        render();
        return;
    }
    currentVertex = tour.start;
    traceEdges = [];
    render();

    tour.steps.forEach((step, idx) => {
        const t = setTimeout(() => {
            traceEdges.push(step);
            currentVertex = step.to;
            if (traceEdges.length === graph.edges.length && !usingCustomGraph) {
                solvedSet.add(PUZZLES[currentPuzzleIdx].id);
                renderPuzzleList();
            }
            render();
        }, (idx + 1) * 340);
        solveTimers.push(t);
    });
}

/* ---------- build mode logic ---------- */

function svgPointFromEvent(e) {
    const pt = board.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = board.getScreenCTM();
    if (!ctm) return { x: 400, y: 280 };
    const p = pt.matrixTransform(ctm.inverse());
    return {
        x: Math.max(45, Math.min(755, Math.round(p.x / 10) * 10)),
        y: Math.max(45, Math.min(515, Math.round(p.y / 10) * 10)),
    };
}

function handleBoardClickInBuild(e) {
    if (e.target.closest('.vertex-group') || e.target.closest('.edge-group')) return;
    if (buildTool !== 'dot') return;
    const { x, y } = svgPointFromEvent(e);
    // Avoid overlapping an existing vertex
    const tooClose = customGraph.vertices.some(v => Math.hypot(v.x - x, v.y - y) < 34);
    if (tooClose) return;
    customGraph.vertices.push({ x, y });
    if (selectedBuildVertex !== null) {
        const newIdx = customGraph.vertices.length - 1;
        customGraph.edges.push({ u: selectedBuildVertex, v: newIdx });
        selectedBuildVertex = newIdx;
    } else {
        selectedBuildVertex = customGraph.vertices.length - 1;
    }
    loadActiveGraph();
    render();
}

function handleVertexClickInBuild(idx) {
    if (buildTool === 'erase') {
        customGraph.vertices.splice(idx, 1);
        customGraph.edges = customGraph.edges
            .filter(ed => ed.u !== idx && ed.v !== idx)
            .map(ed => ({
                u: ed.u > idx ? ed.u - 1 : ed.u,
                v: ed.v > idx ? ed.v - 1 : ed.v,
            }));
        selectedBuildVertex = null;
        loadActiveGraph();
        render();
        return;
    }
    if (selectedBuildVertex === null) {
        selectedBuildVertex = idx;
    } else if (selectedBuildVertex === idx) {
        selectedBuildVertex = null;
    } else {
        // Limit parallel edges between two vertices to 3 for clarity
        const existing = customGraph.edges.filter(
            ed => (ed.u === selectedBuildVertex && ed.v === idx) || (ed.v === selectedBuildVertex && ed.u === idx)
        );
        if (existing.length < 3) {
            customGraph.edges.push({ u: selectedBuildVertex, v: idx });
        }
        selectedBuildVertex = idx;
    }
    loadActiveGraph();
    render();
}

function handleEdgeClickInBuild(edgeIdx) {
    if (buildTool !== 'erase') return;
    customGraph.edges.splice(edgeIdx, 1);
    loadActiveGraph();
    render();
}

/* ---------- drag-to-trace support ---------- */

board.addEventListener('pointerdown', e => {
    if (mode === 'build') {
        handleBoardClickInBuild(e);
        return;
    }
    if (mode === 'draw' && currentVertex !== null) {
        dragActive = true;
    }
});

board.addEventListener('pointermove', e => {
    if (!dragActive || mode !== 'draw' || currentVertex === null) return;
    const pt = svgPointFromEvent(e);
    // Check if pointer is close to an available edge midpoint or target vertex
    const avail = availableEdgesFrom(currentVertex);
    for (const idx of avail) {
        const edge = graph.edges[idx];
        const target = edge.u === currentVertex ? edge.v : edge.u;
        const tv = graph.vertices[target];
        const { mx, my } = edgeGeometry(edge);
        const nearMid = avail.filter(i => {
            const ed = graph.edges[i];
            return (ed.u === currentVertex && ed.v === target) || (ed.v === currentVertex && ed.u === target);
        }).length > 1;

        if (Math.hypot(pt.x - mx, pt.y - my) < 26) {
            takeEdge(idx);
            return;
        }
        if (!nearMid && Math.hypot(pt.x - tv.x, pt.y - tv.y) < 26) {
            takeEdge(idx);
            return;
        }
    }
});

window.addEventListener('pointerup', () => {
    dragActive = false;
});

/* ---------- rendering ---------- */

function drawRiverBackground() {
    riverLayer.innerHTML = '';
    if (!graph.river) return;
    // Pregel river flowing around Island A and Island B
    const mainRiver = svgEl('path', {
        class: 'river-water',
        d: 'M -20 190 Q 180 175 240 205 Q 320 245 405 245 Q 500 245 585 205 Q 670 170 820 195 L 820 365 Q 670 390 585 355 Q 500 315 405 315 Q 320 315 240 355 Q 180 385 -20 370 Z',
    });
    const islandA = svgEl('ellipse', {
        cx: 235, cy: 280, rx: 72, ry: 50,
        fill: '#1e293b', stroke: 'rgba(56, 189, 248, 0.25)', 'stroke-width': 2,
    });
    const islandB = svgEl('ellipse', {
        cx: 575, cy: 280, rx: 68, ry: 48,
        fill: '#1e293b', stroke: 'rgba(56, 189, 248, 0.25)', 'stroke-width': 2,
    });
    riverLayer.append(mainRiver, islandA, islandB);

    graph.labels.forEach(lbl => {
        const t = svgEl('text', { x: lbl.x, y: lbl.y, class: 'land-label' });
        t.textContent = lbl.text;
        riverLayer.appendChild(t);
    });
}

function render() {
    edgesLayer.innerHTML = '';
    vertsLayer.innerHTML = '';
    board.classList.toggle('show-degrees', showDegrees || mode === 'build');
    degreeLegendEl.hidden = !(showDegrees || mode === 'build');

    drawRiverBackground();

    const info = analyzeGraph(graph);
    const used = tracedEdgeSet();
    const avail = new Set(availableEdgesFrom(currentVertex));
    const complete = mode === 'draw' && graph.edges.length > 0 && traceEdges.length === graph.edges.length;
    const stuck = mode === 'draw' && currentVertex !== null && !complete && avail.size === 0;

    // Map edgeIdx -> step number (1-based)
    const stepNumbers = new Map();
    traceEdges.forEach((s, i) => stepNumbers.set(s.edgeIdx, i + 1));

    // Render edges
    graph.edges.forEach((e, idx) => {
        const { d, mx, my } = edgeGeometry(e);
        const isTraced = used.has(idx);
        const isAvail = mode === 'draw' && !isTraced && (currentVertex === null || avail.has(idx));

        const g = svgEl('g', {
            class: [
                'edge-group',
                isTraced ? 'traced' : '',
                isAvail ? 'available' : '',
                complete ? 'complete' : '',
                mode === 'build' && buildTool === 'erase' ? 'erasable' : '',
            ].filter(Boolean).join(' '),
        });

        const base = svgEl('path', { d, class: 'edge-base' });
        const traced = svgEl('path', { d, class: 'edge-traced' });
        const hit = svgEl('path', { d, class: 'edge-hit' });

        g.append(base, traced, hit);

        if (isTraced) {
            const bg = svgEl('circle', { cx: mx, cy: my, r: 12, class: 'edge-step-bg' });
            const txt = svgEl('text', { x: mx, y: my, class: 'edge-step-num' });
            txt.textContent = String(stepNumbers.get(idx));
            g.append(bg, txt);
        }

        g.addEventListener('click', ev => {
            ev.stopPropagation();
            if (mode === 'draw') {
                if (isAvail) takeEdge(idx);
            } else {
                handleEdgeClickInBuild(idx);
            }
        });

        edgesLayer.appendChild(g);
    });

    // Adjacent target vertices for pulsing hints
    const nextTargets = new Set();
    avail.forEach(idx => {
        const e = graph.edges[idx];
        nextTargets.add(e.u === currentVertex ? e.v : e.u);
    });

    // Render vertices
    graph.vertices.forEach((v, idx) => {
        const d = info.deg[idx];
        const isCurrent = mode === 'draw' && idx === currentVertex;
        const startChoice = mode === 'draw' && currentVertex === null && d > 0;
        const isTarget = mode === 'draw' && nextTargets.has(idx);
        const isSelected = mode === 'build' && selectedBuildVertex === idx;

        const g = svgEl('g', {
            class: [
                'vertex-group',
                isCurrent ? 'current' : '',
                complete && isCurrent ? 'complete-end' : '',
                startChoice ? 'start-choice' : '',
                isTarget ? 'next-target' : '',
                isSelected ? 'selected' : '',
                mode === 'build' && buildTool === 'erase' ? 'erasable' : '',
            ].filter(Boolean).join(' '),
        });

        const halo = svgEl('circle', { cx: v.x, cy: v.y, r: 22, class: 'vertex-halo' });
        const dot = svgEl('circle', { cx: v.x, cy: v.y, r: 14, class: 'vertex-dot' });
        const hit = svgEl('circle', { cx: v.x, cy: v.y, r: 26, class: 'vertex-hit' });

        g.append(halo, dot, hit);

        // Degree badge offset outward slightly from center (400, 280)
        const ox = v.x - 400;
        const oy = v.y - 280;
        const olen = Math.hypot(ox, oy);
        // A corner at the exact centre has no outward direction: push the badge up-right
        const ux = olen > 0 ? ox / olen : Math.SQRT1_2;
        const uy = olen > 0 ? oy / olen : -Math.SQRT1_2;
        const bx = v.x + ux * 25;
        const by = v.y + uy * 25;

        const badge = svgEl('g', { class: 'deg-badge' });
        const degCircle = svgEl('circle', {
            cx: bx,
            cy: by,
            r: 12,
            class: `deg-circle ${d % 2 === 0 ? 'even' : 'odd'}`,
        });
        const degText = svgEl('text', { x: bx, y: by, class: 'deg-text' });
        degText.textContent = String(d);
        badge.append(degCircle, degText);
        g.appendChild(badge);

        g.addEventListener('pointerdown', () => {
            if (mode === 'draw' && currentVertex === null) {
                startAtVertex(idx);
                dragActive = true;
            }
        });

        g.addEventListener('click', ev => {
            ev.stopPropagation();
            if (mode === 'draw') clickVertexInDraw(idx);
            else handleVertexClickInBuild(idx);
        });

        vertsLayer.appendChild(g);
    });

    // Update persistent walker indicator so CSS transform glides smoothly
    if (mode === 'draw' && currentVertex !== null && graph.vertices[currentVertex]) {
        const cv = graph.vertices[currentVertex];
        walkerEl.removeAttribute('hidden');
        walkerEl.classList.toggle('complete', complete);
        walkerEl.style.transform = `translate(${cv.x}px, ${cv.y}px)`;
    } else {
        walkerEl.setAttribute('hidden', '');
    }

    // Update UI indicators
    updateStatus(info, complete, stuck);
}

function updateStatus(info, complete, stuck) {
    const total = graph.edges.length;
    const traced = traceEdges.length;

    edgeProgressEl.textContent = `${traced} / ${total} road${total === 1 ? '' : 's'} traced`;
    edgeProgressEl.classList.toggle('done', complete);

    undoBtn.disabled = currentVertex === null;
    resetBtn.disabled = currentVertex === null;

    if (mode === 'build') {
        evenCountEl.textContent = `${info.evenVerts.length} even`;
        oddCountEl.textContent = `${info.oddVerts.length} odd`;
        testCustomBtn.disabled = total === 0;

        if (total === 0) {
            buildRuleTextEl.textContent = 'Add corners and roads to test Euler\'s rule!';
            buildRuleTextEl.className = 'rule-text';
            verdictWord.textContent = 'Build your own map';
            verdictWord.className = '';
            verdictSub.textContent = 'Tap anywhere to drop corners and connect them with roads.';
        } else if (!info.connected) {
            buildRuleTextEl.textContent = 'All roads must connect into one piece.';
            buildRuleTextEl.className = 'rule-text warn';
            verdictWord.textContent = 'Disconnected roads';
            verdictWord.className = 'warn';
            verdictSub.textContent = 'Connect the separate pieces so one stroke can reach everything.';
        } else if (info.oddVerts.length === 0) {
            buildRuleTextEl.textContent = '0 odd corners → Euler circuit! Start anywhere and finish where you began.';
            buildRuleTextEl.className = 'rule-text good';
            verdictWord.textContent = '0 odd corners — Always works!';
            verdictWord.className = 'good';
            verdictSub.textContent = 'Click "Try Drawing It →" to trace your creation!';
        } else if (info.oddVerts.length === 2) {
            buildRuleTextEl.textContent = '2 odd corners → Euler path! Start at one orange corner, end at the other.';
            buildRuleTextEl.className = 'rule-text good';
            verdictWord.textContent = '2 odd corners — Solvable!';
            verdictWord.className = 'good';
            verdictSub.textContent = 'Remember to start at one of the two orange corners.';
        } else {
            buildRuleTextEl.textContent = `${info.oddVerts.length} odd corners → Impossible! At most 2 odd corners are allowed.`;
            buildRuleTextEl.className = 'rule-text warn';
            verdictWord.textContent = `${info.oddVerts.length} odd corners — Impossible!`;
            verdictWord.className = 'bad';
            verdictSub.textContent = 'Connect two orange corners together to make them both even!';
        }
        hintEl.innerHTML = 'Euler\'s Discovery (1736): every pass through a corner uses <b>2</b> roads (in + out), so middle corners must be even.';
        return;
    }

    // Draw mode
    solveBtn.textContent = info.solvable ? 'Watch Solution' : 'Why Impossible?';

    if (complete) {
        const closed = traceEdges[0].from === traceEdges[traceEdges.length - 1].to;
        verdictWord.textContent = closed ? 'Perfect Loop! Every road traced!' : 'Awesome! Every road traced!';
        verdictWord.className = 'good';
        verdictSub.textContent = closed
            ? 'You even returned to your starting corner — an Eulerian circuit!'
            : 'All roads visited in one continuous stroke — an Eulerian path!';
    } else if (stuck) {
        if (!info.solvable) {
            verdictWord.textContent = `Stuck! ${info.oddVerts.length} odd corners make this impossible`;
            verdictWord.className = 'bad';
            verdictSub.textContent = 'Turn on "Show corner counts": a single path only has 1 start and 1 end, so >2 odd corners can never work!';
        } else if (info.oddVerts.length === 2 && traceEdges.length > 0 && !info.oddVerts.includes(traceEdges[0].from)) {
            verdictWord.textContent = 'Dead end! Try starting at an odd corner';
            verdictWord.className = 'warn';
            verdictSub.textContent = 'Turn on "Show corner counts" and start at one of the two orange corners.';
        } else {
            verdictWord.textContent = 'Dead end — roads left unvisited!';
            verdictWord.className = 'warn';
            verdictSub.textContent = 'Step back or reset to try a different turn, or click Watch Solution.';
        }
    } else if (currentVertex === null) {
        verdictWord.textContent = 'Pick a starting corner!';
        verdictWord.className = '';
        verdictSub.textContent = usingCustomGraph
            ? 'Tap any glowing dot to start tracing your custom map.'
            : PUZZLES[currentPuzzleIdx].note;
    } else {
        verdictWord.textContent = `${total - traced} road${total - traced === 1 ? '' : 's'} left`;
        verdictWord.className = '';
        verdictSub.textContent = 'Tap a glowing road (or drag along it) to keep going without lifting your pen.';
    }

    hintEl.innerHTML = 'Tap a dot to start, then click or drag along roads. Keys: <b>Z</b> step back, <b>R</b> reset.';
}

/* ---------- init ---------- */

renderPuzzleList();
loadPuzzle(0);
