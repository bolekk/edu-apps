const SVG_NS = 'http://www.w3.org/2000/svg';

const MIN_DISCS = 3;
const MAX_DISCS = 7;
const PEG_X = [165, 420, 675];
const PEG_NAMES = ['Start', 'Helper', 'Goal ★'];
const BASE_Y = 368;
const PEG_TOP_Y = 122;
const LIFT_Y = 74;
const DISC_H = 26;
const DISC_GAP = 3;

const DISC_COLORS = [
    '#38bdf8', // 1 - sky
    '#34d399', // 2 - emerald
    '#a3e635', // 3 - lime
    '#fbbf24', // 4 - amber
    '#fb923c', // 5 - orange
    '#f472b6', // 6 - pink
    '#a78bfa', // 7 - violet
];

const STORAGE_KEY = 'edu-apps-hanoi-best-v1';

const board = document.getElementById('board');
const pegsLayer = document.getElementById('pegs-layer');
const discsLayer = document.getElementById('discs-layer');
const hintLayer = document.getElementById('hint-layer');
const discsDisplay = document.getElementById('discs-display');
const discsDownBtn = document.getElementById('discs-down');
const discsUpBtn = document.getElementById('discs-up');
const movesDisplay = document.getElementById('moves-display');
const minDisplay = document.getElementById('min-display');
const bestDisplay = document.getElementById('best-display');
const undoBtn = document.getElementById('undo-btn');
const restartBtn = document.getElementById('restart-btn');
const hintBtn = document.getElementById('hint-btn');
const solveBtn = document.getElementById('solve-btn');
const speedBtn = document.getElementById('speed-btn');
const verdictWord = document.getElementById('verdict-word');
const verdictSub = document.getElementById('verdict-sub');
const patternStrip = document.getElementById('pattern-strip');

let numDiscs = 3;
let pegs = [[], [], []];        // bottom -> top arrays of disc sizes (1 = smallest)
let history = [];               // stack of { from, to }
let selectedPeg = null;         // peg index whose top disc is lifted
let activeHint = null;          // { disc, from, to } or null
let autoSolveTimer = null;
let autoSpeed = 1;              // 1 | 2 | 4
let invalidWarning = '';
let drag = null;                // { peg, disc, startX, startY, curX, curY, moved, hoverPeg }
let suppressNextClick = false;
let usedAutoSolve = false;      // auto-solved games don't count toward best scores

const discEls = new Map();      // discSize -> <g class="disc">
const pegEls = [];              // 3 <g class="peg-zone">

let bestScores = loadBestScores();

const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
};

function loadBestScores() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
        return {};
    }
}

function saveBestScore(n, moves) {
    const prev = bestScores[n];
    if (prev === undefined || moves < prev) {
        bestScores[n] = moves;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(bestScores));
        } catch {
            // Ignore storage errors in private mode
        }
    }
}

/* ---------- game logic ---------- */

const minMovesFor = n => (1 << n) - 1;
const isWon = () => pegs[2].length === numDiscs;
const topDisc = p => (pegs[p].length ? pegs[p][pegs[p].length - 1] : null);

function canPlace(disc, targetPeg) {
    const top = topDisc(targetPeg);
    return top === null || disc < top;
}

function findOptimalNextMove(goalPeg = 2) {
    // Locate the disc in pegs[0..2]
    const posOf = new Map();
    for (let p = 0; p < 3; p++) {
        for (const d of pegs[p]) posOf.set(d, p);
    }

    function solveSub(k, target) {
        if (k === 0) return null;
        const pos = posOf.get(k);
        if (pos === target) return solveSub(k - 1, target);
        const aux = 3 - pos - target;
        const sub = solveSub(k - 1, aux);
        if (sub !== null) return sub;
        return { disc: k, from: pos, to: target };
    }

    return solveSub(numDiscs, goalPeg);
}

function resetGame(n = numDiscs) {
    stopAutoSolve();
    numDiscs = Math.max(MIN_DISCS, Math.min(MAX_DISCS, n));
    pegs = [
        Array.from({ length: numDiscs }, (_, i) => numDiscs - i),
        [],
        [],
    ];
    history = [];
    usedAutoSolve = false;
    selectedPeg = null;
    activeHint = null;
    invalidWarning = '';
    drag = null;
    buildScene();
    render();
}

function executeMove(from, to) {
    if (from === to) return false;
    const disc = topDisc(from);
    if (disc === null) return false;
    if (!canPlace(disc, to)) {
        invalidWarning = `Disc ${disc} is bigger than disc ${topDisc(to)}! Smaller discs always go on top.`;
        render();
        return false;
    }

    pegs[from].pop();
    pegs[to].push(disc);
    history.push({ from, to });
    selectedPeg = null;
    activeHint = null;
    invalidWarning = '';

    if (isWon()) {
        stopAutoSolve();
        if (!usedAutoSolve) saveBestScore(numDiscs, history.length);
    }
    render();
    return true;
}

function undoMove() {
    if (history.length === 0) return;
    stopAutoSolve();
    const last = history.pop();
    const disc = pegs[last.to].pop();
    pegs[last.from].push(disc);
    selectedPeg = null;
    activeHint = null;
    invalidWarning = '';
    render();
}

/* ---------- auto-solve ---------- */

function stopAutoSolve() {
    if (autoSolveTimer !== null) {
        clearTimeout(autoSolveTimer);
        autoSolveTimer = null;
    }
}

function stepAutoSolve() {
    if (isWon()) {
        stopAutoSolve();
        render();
        return;
    }
    const move = findOptimalNextMove(2);
    if (!move) {
        stopAutoSolve();
        render();
        return;
    }
    executeMove(move.from, move.to);
    if (!isWon() && autoSolveTimer !== null) {
        const baseDelay = numDiscs >= 6 ? 210 : 380;
        autoSolveTimer = setTimeout(stepAutoSolve, Math.round(baseDelay / autoSpeed));
    }
}

function toggleAutoSolve() {
    if (autoSolveTimer !== null) {
        stopAutoSolve();
        render();
        return;
    }
    if (isWon()) resetGame(numDiscs);
    usedAutoSolve = true;
    selectedPeg = null;
    activeHint = null;
    invalidWarning = '';
    const baseDelay = numDiscs >= 6 ? 210 : 380;
    autoSolveTimer = setTimeout(stepAutoSolve, Math.round(baseDelay / autoSpeed));
    render();
}

/* ---------- controls ---------- */

discsDownBtn.addEventListener('click', () => resetGame(numDiscs - 1));
discsUpBtn.addEventListener('click', () => resetGame(numDiscs + 1));
undoBtn.addEventListener('click', undoMove);
restartBtn.addEventListener('click', () => resetGame(numDiscs));

hintBtn.addEventListener('click', () => {
    if (isWon()) return;
    stopAutoSolve();
    selectedPeg = null;
    invalidWarning = '';
    activeHint = findOptimalNextMove(2);
    render();
});

solveBtn.addEventListener('click', toggleAutoSolve);

speedBtn.addEventListener('click', () => {
    autoSpeed = autoSpeed === 1 ? 2 : autoSpeed === 2 ? 4 : 1;
    speedBtn.textContent = `${autoSpeed}×`;
});

window.addEventListener('keydown', e => {
    if (e.key === '1' || e.key === '2' || e.key === '3') {
        handlePegClick(Number(e.key) - 1);
    } else if (e.key === 'u' || e.key === 'U' || e.key === 'z' || e.key === 'Z') {
        undoMove();
    } else if (e.key === 'r' || e.key === 'R') {
        resetGame(numDiscs);
    }
});

/* ---------- peg & pointer interaction ---------- */

function handlePegClick(pegIdx) {
    if (suppressNextClick) {
        suppressNextClick = false;
        return;
    }
    if (autoSolveTimer !== null || isWon()) return;

    if (selectedPeg === null) {
        if (pegs[pegIdx].length > 0) {
            selectedPeg = pegIdx;
            invalidWarning = '';
            render();
        }
        return;
    }

    if (selectedPeg === pegIdx) {
        selectedPeg = null;
        invalidWarning = '';
        render();
        return;
    }

    executeMove(selectedPeg, pegIdx);
}

function svgPointFromEvent(e) {
    const pt = board.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = board.getScreenCTM();
    if (!ctm) return { x: 420, y: 220 };
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
}

function nearestPeg(x) {
    let best = 0;
    let bestDist = Infinity;
    PEG_X.forEach((px, idx) => {
        const d = Math.abs(x - px);
        if (d < bestDist) {
            bestDist = d;
            best = idx;
        }
    });
    return best;
}

function startPegPointerDown(pegIdx, e) {
    if (autoSolveTimer !== null || isWon()) return;
    // If a different peg is already click-selected, clicking another peg places there on pointerup
    if (selectedPeg !== null && selectedPeg !== pegIdx) return;
    if (pegs[pegIdx].length === 0) return;

    const pt = svgPointFromEvent(e);
    drag = {
        peg: pegIdx,
        disc: topDisc(pegIdx),
        startX: pt.x,
        startY: pt.y,
        curX: pt.x,
        curY: pt.y,
        moved: false,
        hoverPeg: pegIdx,
    };
}

board.addEventListener('pointermove', e => {
    if (!drag) return;
    const pt = svgPointFromEvent(e);
    const dist = Math.hypot(pt.x - drag.startX, pt.y - drag.startY);
    if (dist > 8) drag.moved = true;
    if (!drag.moved) return;

    drag.curX = Math.max(70, Math.min(770, pt.x));
    drag.curY = Math.max(40, Math.min(390, pt.y));
    drag.hoverPeg = nearestPeg(drag.curX);

    const el = discEls.get(drag.disc);
    if (el) {
        discsLayer.appendChild(el);
        el.classList.add('dragging', 'selected');
        el.style.transform = `translate(${drag.curX}px, ${drag.curY}px)`;
    }
    updateDropHighlights();
});

window.addEventListener('pointerup', () => {
    if (!drag) return;
    const activeDrag = drag;
    drag = null;

    const el = discEls.get(activeDrag.disc);
    if (el) el.classList.remove('dragging');

    if (!activeDrag.moved) {
        // Treat as tap/click
        return;
    }

    suppressNextClick = true;
    setTimeout(() => { suppressNextClick = false; }, 0);

    if (activeDrag.hoverPeg !== activeDrag.peg) {
        executeMove(activeDrag.peg, activeDrag.hoverPeg);
    } else {
        selectedPeg = null;
        render();
    }
});

/* ---------- building SVG scene ---------- */

function discWidth(size) {
    const minW = 58;
    const maxW = 196;
    if (numDiscs <= 1) return minW;
    return Math.round(minW + ((size - 1) / (numDiscs - 1)) * (maxW - minW));
}

function buildScene() {
    pegsLayer.innerHTML = '';
    discsLayer.innerHTML = '';
    discEls.clear();
    pegEls.length = 0;

    // Base platform
    pegsLayer.appendChild(svgEl('rect', {
        x: 45, y: BASE_Y, width: 750, height: 22, rx: 11, class: 'base-bar',
    }));

    // 3 Pegs
    PEG_X.forEach((px, idx) => {
        const g = svgEl('g', {
            class: 'peg-zone' + (idx === 2 ? ' goal-peg' : ''),
        });

        const highlight = svgEl('rect', {
            x: px - 108, y: 92, width: 216, height: 274, rx: 18, class: 'peg-highlight',
        });
        const pole = svgEl('rect', {
            x: px - 8, y: PEG_TOP_Y, width: 16, height: BASE_Y - PEG_TOP_Y + 4, rx: 8, class: 'peg-pole',
        });
        const label = svgEl('text', {
            x: px, y: BASE_Y + 46, class: 'peg-label',
        });
        label.textContent = PEG_NAMES[idx];

        const keyHint = svgEl('text', {
            x: px, y: PEG_TOP_Y - 14, class: 'peg-key',
        });
        keyHint.textContent = `[${idx + 1}]`;

        const hit = svgEl('rect', {
            x: px - 115, y: 50, width: 230, height: 350, class: 'peg-hit',
        });

        g.append(highlight, pole, label, keyHint, hit);

        g.addEventListener('pointerdown', e => startPegPointerDown(idx, e));
        g.addEventListener('click', () => handlePegClick(idx));

        pegsLayer.appendChild(g);
        pegEls.push(g);
    });

    // Discs (created once per game, moved smoothly via CSS transform)
    for (let size = numDiscs; size >= 1; size--) {
        const w = discWidth(size);
        const color = DISC_COLORS[(size - 1) % DISC_COLORS.length];
        const g = svgEl('g', { class: 'disc' });

        const body = svgEl('rect', {
            x: -w / 2, y: -DISC_H / 2, width: w, height: DISC_H, rx: 12,
            fill: color, class: 'disc-body',
        });
        const shine = svgEl('rect', {
            x: -w / 2 + 8, y: -DISC_H / 2 + 3, width: Math.max(12, w - 16), height: 6, rx: 3,
            class: 'disc-shine',
        });
        const num = svgEl('text', { x: 0, y: 0, class: 'disc-num' });
        num.textContent = String(size);

        g.append(body, shine, num);
        discsLayer.appendChild(g);
        discEls.set(size, g);
    }
}

/* ---------- rendering ---------- */

function updateDropHighlights() {
    const movingDisc = drag ? drag.disc : (selectedPeg !== null ? topDisc(selectedPeg) : null);
    const sourcePeg = drag ? drag.peg : selectedPeg;

    pegEls.forEach((el, idx) => {
        el.classList.toggle('source-peg', idx === sourcePeg);
        const isHoverTarget = drag && drag.moved && idx === drag.hoverPeg && idx !== sourcePeg;
        const isValid = movingDisc !== null && idx !== sourcePeg && canPlace(movingDisc, idx);
        const isInvalid = movingDisc !== null && idx !== sourcePeg && !canPlace(movingDisc, idx);

        el.classList.toggle('valid-drop', Boolean(isValid && (!drag || isHoverTarget)));
        el.classList.toggle('invalid-drop', Boolean(isInvalid && (isHoverTarget || !drag)));
    });
}

function renderPatternStrip() {
    patternStrip.innerHTML = '';
    for (let n = MIN_DISCS; n <= MAX_DISCS; n++) {
        const minM = minMovesFor(n);
        const best = bestScores[n];
        const btn = document.createElement('button');
        btn.className = [
            'pattern-chip',
            n === numDiscs ? 'active' : '',
            best !== undefined ? 'solved' : '',
        ].filter(Boolean).join(' ');

        const star = best === undefined ? '' : (best === minM ? '★' : '✓');
        btn.innerHTML = `<span>${n} discs → <b>${minM}</b></span><span class="chip-star">${star}</span>`;
        btn.addEventListener('click', () => resetGame(n));
        patternStrip.appendChild(btn);
    }
}

function renderHintArc() {
    hintLayer.innerHTML = '';
    if (!activeHint) return;
    const x1 = PEG_X[activeHint.from];
    const x2 = PEG_X[activeHint.to];
    const mx = (x1 + x2) / 2;
    const arc = svgEl('path', {
        class: 'hint-arc',
        d: `M ${x1} 82 Q ${mx} 24 ${x2} 82`,
        'marker-end': 'url(#hint-arrow)',
    });
    hintLayer.appendChild(arc);
}

function render() {
    // Position discs
    for (let p = 0; p < 3; p++) {
        pegs[p].forEach((size, slot) => {
            const el = discEls.get(size);
            if (!el) return;
            const isTop = slot === pegs[p].length - 1;
            const lifted = isTop && selectedPeg === p;
            const x = PEG_X[p];
            const y = lifted ? LIFT_Y : BASE_Y - DISC_H / 2 - 2 - slot * (DISC_H + DISC_GAP);
            el.classList.toggle('selected', lifted);
            el.style.transform = `translate(${x}px, ${y}px)`;
        });
    }

    updateDropHighlights();
    renderHintArc();
    renderPatternStrip();

    // Update sidebar
    const minM = minMovesFor(numDiscs);
    const best = bestScores[numDiscs];
    discsDisplay.textContent = numDiscs;
    discsDownBtn.disabled = numDiscs <= MIN_DISCS;
    discsUpBtn.disabled = numDiscs >= MAX_DISCS;
    movesDisplay.textContent = history.length;
    minDisplay.textContent = minM;
    bestDisplay.textContent = best === undefined ? '—' : `${best} move${best === 1 ? '' : 's'}${best === minM ? ' ★' : ''}`;

    undoBtn.disabled = history.length === 0;
    hintBtn.disabled = isWon();
    solveBtn.textContent = autoSolveTimer !== null ? '⏸ Pause' : '▶ Auto-Solve';
    solveBtn.classList.toggle('running', autoSolveTimer !== null);

    // Update verdict
    if (isWon() && usedAutoSolve) {
        verdictWord.textContent = `Auto-solved in ${history.length} moves`;
        verdictWord.className = 'good';
        verdictSub.textContent = 'Now try it yourself! Auto-solved games don\'t count toward Your Best.';
    } else if (isWon()) {
        const perfect = history.length === minM;
        verdictWord.textContent = perfect
            ? `Perfect! Solved in ${history.length} moves!`
            : `Tower Complete in ${history.length} moves!`;
        verdictWord.className = 'good';
        verdictSub.textContent = perfect
            ? `You hit the exact mathematical minimum (2^${numDiscs} − 1 = ${minM}). Try ${numDiscs < MAX_DISCS ? numDiscs + 1 + ' discs next!' : 'beat your speed!'}`
            : `Awesome! Can you also find the ${minM}-move shortest solution?`;
    } else if (invalidWarning) {
        verdictWord.textContent = 'Not allowed!';
        verdictWord.className = 'warn';
        verdictSub.textContent = invalidWarning;
    } else if (autoSolveTimer !== null) {
        verdictWord.textContent = 'Watch the recursive pattern...';
        verdictWord.className = '';
        verdictSub.textContent = `Moving top ${numDiscs - 1} discs out of the way, shifting the biggest disc, then stacking back!`;
    } else if (activeHint) {
        verdictWord.textContent = `Hint: Move disc ${activeHint.disc} from ${PEG_NAMES[activeHint.from].replace(' ★', '')} → ${PEG_NAMES[activeHint.to].replace(' ★', '')}`;
        verdictWord.className = '';
        verdictSub.textContent = 'Follow the dashed golden arrow!';
    } else if (selectedPeg !== null) {
        const d = topDisc(selectedPeg);
        verdictWord.textContent = `Holding disc ${d}`;
        verdictWord.className = '';
        verdictSub.textContent = 'Tap another peg to drop it there (or tap the same peg to cancel).';
    } else {
        verdictWord.textContent = 'Move the tower to the Goal peg!';
        verdictWord.className = '';
        verdictSub.textContent = 'Tap a peg (or drag its top disc) to pick up a disc.';
    }
}

/* ---------- init ---------- */

resetGame(3);
