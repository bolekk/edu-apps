const MIN_COUNT = 1;
const MAX_COUNT = 20;
const MAX_GROUP = 12;          // per group in "add two" mode, so 24 friends fit on stage
const QUICK_PICKS = [2, 5, 7, 10, 12];
const EMOJIS = ['🍎', '🐟', '⭐', '🍬', '🐸'];

const stage = document.getElementById('stage');
const quickRow = document.getElementById('quick-row');
const emojiRow = document.getElementById('emoji-row');
const actionBtn = document.getElementById('action-btn');
const equationEl = document.getElementById('equation');
const hintEl = document.getElementById('hint');
const bandA = document.getElementById('band-a');
const bandB = document.getElementById('band-b');
const verdictWord = document.getElementById('verdict-word');
const verdictSum = document.getElementById('verdict-sum');

let mode = 'single';   // 'single' | 'sum'
let count = 10;        // single mode
let a = 6, b = 5;      // sum mode
let step = 0;          // single: 0 loose, 1 paired.  sum: 0 loose, 1 paired per group, 2 all together
let emoji = EMOJIS[0];
let items = [];        // item elements: first `a` are group A in sum mode, rest are group B
let pods = [];         // pod elements, rebuilt whenever the plan changes

const lastStep = () => (mode === 'single' ? 1 : 2);
const emojiFor = g => (g === 'a' ? emoji : EMOJIS[(EMOJIS.indexOf(emoji) + 1) % EMOJIS.length]);

/* ---------- controls ---------- */

QUICK_PICKS.forEach(n => {
    const btn = document.createElement('button');
    btn.className = 'quick-btn';
    btn.textContent = n;
    btn.dataset.n = n;
    btn.addEventListener('click', () => setCount(n));
    quickRow.appendChild(btn);
});

EMOJIS.forEach(e => {
    const btn = document.createElement('button');
    btn.className = 'emoji-btn' + (e === emoji ? ' active' : '');
    btn.textContent = e;
    btn.addEventListener('click', () => {
        emoji = e;
        [...emojiRow.children].forEach(c => c.classList.toggle('active', c.textContent === e));
        items.forEach(el => el.textContent = emojiFor(el.dataset.group));
    });
    emojiRow.appendChild(btn);
});

document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

document.getElementById('count-down').addEventListener('click', () => setCount(count - 1));
document.getElementById('count-up').addEventListener('click', () => setCount(count + 1));
document.getElementById('a-down').addEventListener('click', () => setGroup('a', a - 1));
document.getElementById('a-up').addEventListener('click', () => setGroup('a', a + 1));
document.getElementById('b-down').addEventListener('click', () => setGroup('b', b - 1));
document.getElementById('b-up').addEventListener('click', () => setGroup('b', b + 1));

actionBtn.addEventListener('click', () => {
    step = (step + 1) % (lastStep() + 1);
    render();
});

window.addEventListener('resize', positionAll);

/* ---------- state ---------- */

function setMode(next) {
    if (next === mode) return;
    mode = next;
    step = 0;
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    document.getElementById('single-controls').hidden = mode !== 'single';
    document.getElementById('sum-controls').hidden = mode !== 'sum';
    render();
}

function setCount(n) {
    n = clamp(n, MIN_COUNT, MAX_COUNT);
    if (n === count) return;
    count = n;
    step = 0;
    render();
}

function setGroup(which, n) {
    n = clamp(n, MIN_COUNT, MAX_GROUP);
    if (which === 'a') {
        if (n === a) return;
        a = n;
    } else {
        if (n === b) return;
        b = n;
    }
    step = 0;
    render();
}

function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

/* ---------- rendering ---------- */

function render() {
    document.getElementById('count-display').textContent = count;
    document.getElementById('a-display').textContent = a;
    document.getElementById('b-display').textContent = b;
    equationEl.textContent = `${a} + ${b} = ${a + b}`;
    [...quickRow.children].forEach(el => el.classList.toggle('active', Number(el.dataset.n) === count));

    actionBtn.textContent = buttonLabel();
    actionBtn.classList.toggle('undo', step === lastStep());
    hintEl.textContent = mode === 'single'
        ? 'Even numbers make perfect pairs. Odd numbers always leave one friend alone.'
        : 'Two lonely friends can pair up with each other — that is why odd + odd is even.';

    buildItems();
    resetPods();
    positionAll();
    updateVerdict();
}

function buttonLabel() {
    if (mode === 'single') return step === 0 ? 'Pair them up!' : 'Mix them up!';
    return ['Pair each group!', 'Put them together!', 'Start over'][step];
}

function buildItems() {
    const total = mode === 'single' ? count : a + b;

    while (items.length > total) stage.removeChild(items.pop());
    while (items.length < total) {
        const el = document.createElement('div');
        el.className = 'item';
        el.dataset.fresh = '1';   // placed without sliding in from the corner
        stage.appendChild(el);
        items.push(el);
    }
    items.forEach((el, i) => {
        const group = mode === 'sum' && i >= a ? 'b' : 'a';
        el.dataset.group = group;
        el.textContent = emojiFor(group);
        el.classList.toggle('g-b', mode === 'sum' && group === 'b');
    });
}

// Pods belong to one step only, so drop them and let the new ones fade in.
function resetPods() {
    while (pods.length) stage.removeChild(pods.pop());
}

function syncPods(n) {
    while (pods.length > n) stage.removeChild(pods.pop());
    while (pods.length < n) {
        const el = document.createElement('div');
        el.className = 'pod';
        stage.appendChild(el);
        pods.push(el);
    }
}

/* ---------- layout ---------- */

// A pod plan is a list of { items: [indices], type }, where type is
// 'full' (a pair), 'half' (one friend with nobody to hold) or 'mixed' (one from each group).
function pairPlan(from, n) {
    const plan = [];
    for (let i = 0; i + 1 < n; i += 2) plan.push({ items: [from + i, from + i + 1], type: 'full' });
    if (n % 2 === 1) plan.push({ items: [from + n - 1], type: 'half' });
    return plan;
}

function combinedPlan() {
    const plan = [];
    for (let i = 0; i + 1 < a; i += 2) plan.push({ items: [i, i + 1], type: 'full' });
    for (let i = 0; i + 1 < b; i += 2) plan.push({ items: [a + i, a + i + 1], type: 'full' });

    const loneA = a % 2 === 1 ? a - 1 : -1;
    const loneB = b % 2 === 1 ? a + b - 1 : -1;
    if (loneA >= 0 && loneB >= 0) plan.push({ items: [loneA, loneB], type: 'mixed' });
    else if (loneA >= 0) plan.push({ items: [loneA], type: 'half' });
    else if (loneB >= 0) plan.push({ items: [loneB], type: 'half' });
    return plan;
}

// Biggest friend size that still lets `n` cells of cellW x cellH (in units of S) fit the box.
function fitSize(w, h, n, cellW, cellH, maxPerRow = Infinity) {
    for (let S = 72; S > 26; S--) {
        const perRow = Math.max(1, Math.min(maxPerRow, Math.floor(w / (cellW * S))));
        if (Math.ceil(n / perRow) * cellH * S <= h) return S;
    }
    return 26;
}

const SCATTER_CELL = [1.5, 1.4];
const POD_CELL = [3.06, 1.79];

// One size for every step of a mode, so friends never resize while they walk.
function sizeFor(W, H) {
    if (mode === 'single') {
        return Math.min(
            fitSize(W, H, count, ...SCATTER_CELL, 5),
            fitSize(W, H, Math.ceil(count / 2), ...POD_CELL)
        );
    }
    const half = H / 2 - 8;
    return Math.min(
        fitSize(W, half, a, ...SCATTER_CELL, 5),
        fitSize(W, half, b, ...SCATTER_CELL, 5),
        fitSize(W, half, Math.ceil(a / 2), ...POD_CELL),
        fitSize(W, half, Math.ceil(b / 2), ...POD_CELL),
        fitSize(W, H, combinedPlan().length, ...POD_CELL)
    );
}

// Centres of `n` cells laid out as a centred grid inside a region.
function gridCells(n, region, cellW, cellH, maxPerRow = Infinity) {
    const perRow = Math.max(1, Math.min(maxPerRow, Math.floor(region.w / cellW)));
    const rows = Math.ceil(n / perRow);
    const startY = region.y + region.h / 2 - (rows - 1) * cellH / 2;
    const cells = [];
    for (let i = 0; i < n; i++) {
        const row = Math.floor(i / perRow);
        const inRow = Math.min(perRow, n - row * perRow);
        const col = i - row * perRow;
        const startX = region.x + region.w / 2 - (inRow - 1) * cellW / 2;
        cells.push({ x: startX + col * cellW, y: startY + row * cellH });
    }
    return cells;
}

function layoutScatter(from, n, region, S, spots) {
    const cells = gridCells(n, region, SCATTER_CELL[0] * S, SCATTER_CELL[1] * S, 5);
    cells.forEach((c, i) => {
        spots[from + i] = {
            x: c.x + jitter(from + i) * S * 0.12,
            y: c.y + jitter(from + i + 7) * S * 0.12,
            state: 'loose'
        };
    });
}

function layoutPods(plan, region, S, spots, podRects) {
    const pad = S * 0.22;
    const podW = S * 2 + pad * 3;
    const podH = S + pad * 2;
    const cells = gridCells(plan.length, region, POD_CELL[0] * S, POD_CELL[1] * S);

    plan.forEach((pod, p) => {
        const c = cells[p];
        podRects.push({ x: c.x - podW / 2, y: c.y - podH / 2, w: podW, h: podH, type: pod.type });
        // A lonely friend keeps the left seat so the empty seat stays visible.
        spots[pod.items[0]] = { x: c.x - (S + pad) / 2, y: c.y, state: pod.type };
        if (pod.items.length === 2) spots[pod.items[1]] = { x: c.x + (S + pad) / 2, y: c.y, state: pod.type };
    });
}

function positionAll() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!W || !H) return;

    const S = sizeFor(W, H);
    const full = { x: 0, y: 0, w: W, h: H };
    const topBand = { x: 0, y: 0, w: W, h: H / 2 - 8 };
    const bottomBand = { x: 0, y: H / 2 + 8, w: W, h: H / 2 - 8 };

    const spots = [];
    const podRects = [];

    if (mode === 'single') {
        if (step === 0) layoutScatter(0, count, full, S, spots);
        else layoutPods(pairPlan(0, count), full, S, spots, podRects);
    } else if (step === 0) {
        layoutScatter(0, a, topBand, S, spots);
        layoutScatter(a, b, bottomBand, S, spots);
    } else if (step === 1) {
        layoutPods(pairPlan(0, a), topBand, S, spots, podRects);
        layoutPods(pairPlan(a, b), bottomBand, S, spots, podRects);
    } else {
        layoutPods(combinedPlan(), full, S, spots, podRects);
    }

    items.forEach((el, i) => {
        const spot = spots[i];
        if (!spot) return;
        if (el.dataset.fresh) {
            el.style.transition = 'none';
            requestAnimationFrame(() => { el.style.transition = ''; delete el.dataset.fresh; });
        }
        el.style.width = S + 'px';
        el.style.height = S + 'px';
        el.style.fontSize = (S * 0.55) + 'px';
        el.style.left = (spot.x - S / 2) + 'px';
        el.style.top = (spot.y - S / 2) + 'px';
        el.style.transitionDelay = step === 0 ? '0s' : (i * 0.04) + 's';
        el.classList.toggle('paired', spot.state === 'full');
        el.classList.toggle('lonely', spot.state === 'half');
        el.classList.toggle('friends', spot.state === 'mixed');
    });

    syncPods(podRects.length);
    pods.forEach((el, i) => {
        const rect = podRects[i];
        el.style.left = rect.x + 'px';
        el.style.top = rect.y + 'px';
        el.style.width = rect.w + 'px';
        el.style.height = rect.h + 'px';
        el.classList.toggle('empty-half', rect.type === 'half');
        el.classList.toggle('mixed', rect.type === 'mixed');
        // Fade the pods in once the friends have walked into them.
        el.style.transitionDelay = (0.25 + i * 0.04) + 's';
        requestAnimationFrame(() => el.classList.add('show'));
    });

    positionBands(S, topBand, bottomBand);
}

function positionBands(S, topBand, bottomBand) {
    const show = mode === 'sum' && step < 2;
    bandA.hidden = bandB.hidden = !show;
    if (!show) return;
    bandA.textContent = a;
    bandB.textContent = '+ ' + b;
    bandA.style.top = (topBand.y + 4) + 'px';
    bandB.style.top = (bottomBand.y + 4) + 'px';
}

// Deterministic pseudo-random offset in [-1, 1] so the pile looks the same each time.
function jitter(i) {
    const v = Math.sin(i * 12.9898) * 43758.5453;
    return (v - Math.floor(v)) * 2 - 1;
}

/* ---------- words ---------- */

const parityWord = n => (n % 2 === 0 ? 'even' : 'odd');

function describe(n) {
    const pairs = Math.floor(n / 2);
    if (n % 2 === 0) return `${n} makes ${pairs} ${pairs === 1 ? 'pair' : 'pairs'} with nobody left over`;
    return pairs === 0 ? '1 has nobody to pair with' : `${n} makes ${pairs} ${pairs === 1 ? 'pair' : 'pairs'} and 1 left alone`;
}

function updateVerdict() {
    if (mode === 'single') return singleVerdict();
    return sumVerdict();
}

function singleVerdict() {
    const pairs = Math.floor(count / 2);
    const isEven = count % 2 === 0;

    if (step === 0) {
        verdictWord.className = '';
        verdictWord.textContent = `${count} ${count === 1 ? 'friend' : 'friends'}`;
        verdictSum.textContent = 'Can everyone find a partner?';
        return;
    }

    verdictWord.className = isEven ? 'even' : 'odd';
    if (isEven) {
        verdictWord.textContent = `${count} is EVEN 🎉`;
        verdictSum.textContent = count === 10
            ? '10 makes 5 perfect pairs: 5 + 5 = 10. Nobody is left out!'
            : `${pairs} ${pairs === 1 ? 'pair' : 'pairs'}, nobody left over: ${pairs} + ${pairs} = ${count}`;
    } else {
        verdictWord.textContent = `${count} is ODD`;
        verdictSum.textContent = pairs === 0
            ? 'Just one friend — there is nobody to pair with!'
            : `${pairs} ${pairs === 1 ? 'pair' : 'pairs'} and 1 left alone: ${pairs} + ${pairs} + 1 = ${count}`;
    }
}

function sumVerdict() {
    const total = a + b;
    const pa = parityWord(a), pb = parityWord(b);

    if (step === 0) {
        verdictWord.className = '';
        verdictWord.textContent = `${a} + ${b} = ?`;
        verdictSum.textContent = 'Pair up each group first.';
        return;
    }

    if (step === 1) {
        verdictWord.className = '';
        verdictWord.textContent = `${a} is ${pa.toUpperCase()}, ${b} is ${pb.toUpperCase()}`;
        verdictSum.textContent = `${describe(a)}. ${describe(b)}.`;
        return;
    }

    const isEven = total % 2 === 0;
    verdictWord.className = isEven ? 'even' : 'odd';
    verdictWord.textContent = `${a} + ${b} = ${total} is ${isEven ? 'EVEN 🎉' : 'ODD'}`;

    if (pa === 'even' && pb === 'even') {
        verdictSum.textContent = 'even + even = even — no lonely friends anywhere, so every pod is full.';
    } else if (pa === 'odd' && pb === 'odd') {
        verdictSum.textContent = 'odd + odd = even — the two lonely friends found each other!';
    } else {
        verdictSum.textContent = `${pa} + ${pb} = odd — one friend still has nobody to pair with.`;
    }
}

render();
