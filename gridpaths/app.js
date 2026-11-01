const MIN_SIZE = 1;
const MAX_SIZE = 6;
const CELL = 100;          // board units per street block
const PAD = 70;            // room for the robot, the treasure and the numbers

const board = document.getElementById('board');
const foundStrip = document.getElementById('found-strip');
const foundWrap = document.getElementById('found-wrap');
const foundLabel = document.getElementById('found-label');
const hintEl = document.getElementById('hint');
const verdictWord = document.getElementById('verdict-word');
const verdictSub = document.getElementById('verdict-sub');
const rightBtn = document.getElementById('go-right');
const downBtn = document.getElementById('go-down');
const undoBtn = document.getElementById('undo-btn');
const revealBtn = document.getElementById('reveal-btn');
const fillAllBtn = document.getElementById('fill-all-btn');

let cols = 3, rows = 2;
let mode = 'walk';                 // 'walk' | 'count' | 'rocks'
let rocks = new Set();             // dot keys the robot may not stand on
let path = [{ x: 0, y: 0 }];       // dots visited, always starting at the corner
let found = [];                    // move strings ("RRDRD") of complete paths
let revealed = new Set();          // dot keys showing their number, in count mode
let fillTimers = [];               // pending "fill in all" reveals
let resetTimer = null;             // pending walk-again after a win

const dotEls = new Map();          // key -> <g class="dot">
let pathLine, walker, treasure;

const key = (x, y) => `${x},${y}`;
const isRock = (x, y) => rocks.has(key(x, y));
const atGoal = d => d.x === cols && d.y === rows;
const head = () => path[path.length - 1];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const svgEl = name => document.createElementNS('http://www.w3.org/2000/svg', name);

/* ---------- controls ---------- */

document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

document.getElementById('cols-down').addEventListener('click', () => setSize(cols - 1, rows));
document.getElementById('cols-up').addEventListener('click', () => setSize(cols + 1, rows));
document.getElementById('rows-down').addEventListener('click', () => setSize(cols, rows - 1));
document.getElementById('rows-up').addEventListener('click', () => setSize(cols, rows + 1));

rightBtn.addEventListener('click', () => step(1, 0));
downBtn.addEventListener('click', () => step(0, 1));
undoBtn.addEventListener('click', stepBack);

revealBtn.addEventListener('click', revealNext);
fillAllBtn.addEventListener('click', fillAll);
document.getElementById('clear-nums-btn').addEventListener('click', () => {
    stopFilling();
    revealed.clear();
    render();
});
document.getElementById('clear-rocks-btn').addEventListener('click', () => {
    rocks.clear();
    resetProgress();
    render();
});

window.addEventListener('keydown', e => {
    if (mode !== 'walk') return;
    if (e.key === 'ArrowRight') step(1, 0);
    else if (e.key === 'ArrowDown') step(0, 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') stepBack();
    else return;
    e.preventDefault();
});

/* ---------- state ---------- */

function setMode(next) {
    if (next === mode) return;
    mode = next;
    stopFilling();
    clearTimeout(resetTimer);
    path = [{ x: 0, y: 0 }];
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    document.getElementById('walk-controls').hidden = mode !== 'walk';
    document.getElementById('count-controls').hidden = mode !== 'count';
    document.getElementById('rocks-controls').hidden = mode !== 'rocks';
    render();
}

function setSize(nc, nr) {
    nc = clamp(nc, MIN_SIZE, MAX_SIZE);
    nr = clamp(nr, MIN_SIZE, MAX_SIZE);
    if (nc === cols && nr === rows) return;
    cols = nc;
    rows = nr;
    // Rocks outside the new board, or sitting on a corner, have to go.
    rocks = new Set([...rocks].filter(k => {
        const [x, y] = k.split(',').map(Number);
        return x <= cols && y <= rows && !(x === 0 && y === 0) && !(x === cols && y === rows);
    }));
    resetProgress();
    buildBoard();
    render();
}

// A different board means different paths and different numbers.
function resetProgress() {
    stopFilling();
    clearTimeout(resetTimer);
    path = [{ x: 0, y: 0 }];
    found = [];
    revealed.clear();
}

/* ---------- walking ---------- */

function canStand(x, y) {
    return x >= 0 && y >= 0 && x <= cols && y <= rows && !isRock(x, y);
}

function step(dx, dy) {
    if (mode !== 'walk') return;
    const h = head();
    if (atGoal(h)) return;
    const nx = h.x + dx, ny = h.y + dy;
    if (!canStand(nx, ny)) return;

    clearTimeout(resetTimer);
    path.push({ x: nx, y: ny });
    if (atGoal({ x: nx, y: ny })) finishPath();
    render();
}

function stepBack() {
    if (mode !== 'walk' || path.length < 2) return;
    clearTimeout(resetTimer);
    path.pop();
    render();
}

function moves(p) {
    let s = '';
    for (let i = 1; i < p.length; i++) s += p[i].x > p[i - 1].x ? 'R' : 'D';
    return s;
}

let lastWasNew = false;

function finishPath() {
    const sig = moves(path);
    lastWasNew = !found.includes(sig);
    if (lastWasNew) found.push(sig);
    walker.classList.remove('cheer');
    void walker.getBoundingClientRect();
    walker.classList.add('cheer');
    // Give the kid a moment to admire it, then send the robot back to the start.
    resetTimer = setTimeout(() => {
        path = [{ x: 0, y: 0 }];
        render();
    }, 1600);
}

function pathFromMoves(sig) {
    const p = [{ x: 0, y: 0 }];
    for (const m of sig) {
        const last = p[p.length - 1];
        p.push(m === 'R' ? { x: last.x + 1, y: last.y } : { x: last.x, y: last.y + 1 });
    }
    return p;
}

/* ---------- counting ---------- */

// Ways to reach every dot, walking only right and down. Rocks are dead ends.
function waysTable() {
    const t = [];
    for (let x = 0; x <= cols; x++) {
        t[x] = [];
        for (let y = 0; y <= rows; y++) {
            if (isRock(x, y)) { t[x][y] = 0; continue; }
            if (x === 0 && y === 0) { t[x][y] = 1; continue; }
            t[x][y] = (x > 0 ? t[x - 1][y] : 0) + (y > 0 ? t[x][y - 1] : 0);
        }
    }
    return t;
}

const totalWays = () => waysTable()[cols][rows];

function predecessors(x, y) {
    const p = [];
    if (x > 0) p.push({ x: x - 1, y });
    if (y > 0) p.push({ x, y: y - 1 });
    return p;
}

function nextToReveal() {
    for (let y = 0; y <= rows; y++)
        for (let x = 0; x <= cols; x++)
            if (!isRock(x, y) && !revealed.has(key(x, y))) return { x, y };
    return null;
}

function reveal(x, y, animate = true) {
    revealed.add(key(x, y));
    render();
    if (!animate) return;
    const el = dotEls.get(key(x, y));
    el.classList.add('just-revealed');
    setTimeout(() => el.classList.remove('just-revealed'), 500);
    // Show where the number came from: the dot above and the dot to the left.
    predecessors(x, y).filter(p => !isRock(p.x, p.y)).forEach(p => {
        const pe = dotEls.get(key(p.x, p.y));
        pe.classList.add('contributor');
        setTimeout(() => pe.classList.remove('contributor'), 900);
    });
}

function revealNext() {
    const d = nextToReveal();
    if (d) reveal(d.x, d.y);
}

function fillAll() {
    stopFilling();
    let delay = 0;
    const pending = [];
    const snapshot = new Set(revealed);
    for (let y = 0; y <= rows; y++)
        for (let x = 0; x <= cols; x++)
            if (!isRock(x, y) && !snapshot.has(key(x, y))) pending.push({ x, y });

    pending.forEach(p => {
        delay += 260;
        fillTimers.push(setTimeout(() => reveal(p.x, p.y), delay));
    });
}

function stopFilling() {
    fillTimers.forEach(clearTimeout);
    fillTimers = [];
}

// Tapping a dot only works once its neighbours are known — that is the whole rule.
function tryReveal(x, y) {
    if (revealed.has(key(x, y)) || isRock(x, y)) return;
    const missing = predecessors(x, y).filter(p => !isRock(p.x, p.y) && !revealed.has(key(p.x, p.y)));
    if (missing.length) {
        missing.forEach(p => {
            const pe = dotEls.get(key(p.x, p.y));
            pe.classList.add('missing');
            setTimeout(() => pe.classList.remove('missing'), 500);
        });
        verdictWord.className = 'warn';
        verdictWord.textContent = 'Not yet!';
        verdictSub.textContent = 'Fill in the dot above and the dot to the left first.';
        return;
    }
    reveal(x, y);
}

/* ---------- board ---------- */

function dotX(x) { return PAD + x * CELL; }
function dotY(y) { return PAD + y * CELL; }

function buildBoard() {
    board.textContent = '';
    dotEls.clear();
    board.setAttribute('viewBox', `0 0 ${cols * CELL + PAD * 2} ${rows * CELL + PAD * 2}`);

    const streets = svgEl('g');
    for (let x = 0; x <= cols; x++) streets.appendChild(line(dotX(x), dotY(0), dotX(x), dotY(rows)));
    for (let y = 0; y <= rows; y++) streets.appendChild(line(dotX(0), dotY(y), dotX(cols), dotY(y)));
    board.appendChild(streets);

    pathLine = svgEl('polyline');
    pathLine.id = 'path-line';
    board.appendChild(pathLine);

    for (let y = 0; y <= rows; y++) {
        for (let x = 0; x <= cols; x++) {
            const g = svgEl('g');
            g.setAttribute('class', 'dot');
            g.setAttribute('transform', `translate(${dotX(x)} ${dotY(y)})`);
            g.append(
                circle('halo', 20),
                circle('numbg', 30),
                circle('pip', 9),
                text('num', ''),
                text('rock-icon', '🪨'),
                circle('hit', 40)
            );
            g.addEventListener('click', () => onDotClick(x, y));
            board.appendChild(g);
            dotEls.set(key(x, y), g);
        }
    }

    treasure = text('piece', '🎁');
    treasure.id = 'treasure';
    walker = text('piece', '🤖');
    walker.id = 'walker';
    board.append(treasure, walker);
}

function line(x1, y1, x2, y2) {
    const l = svgEl('line');
    l.setAttribute('class', 'street');
    l.setAttribute('x1', x1); l.setAttribute('y1', y1);
    l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    return l;
}

function circle(cls, r) {
    const c = svgEl('circle');
    c.setAttribute('class', cls);
    c.setAttribute('r', r);
    return c;
}

function text(cls, content) {
    const t = svgEl('text');
    t.setAttribute('class', cls);
    t.textContent = content;
    return t;
}

function onDotClick(x, y) {
    if (mode === 'rocks') {
        if ((x === 0 && y === 0) || (x === cols && y === rows)) return;
        const k = key(x, y);
        if (rocks.has(k)) rocks.delete(k); else rocks.add(k);
        resetProgress();
        render();
        return;
    }
    if (mode === 'count') { tryReveal(x, y); return; }

    // Walk mode: tapping a neighbouring dot steps there, tapping the last one steps back.
    const h = head();
    if (x === h.x + 1 && y === h.y) step(1, 0);
    else if (x === h.x && y === h.y + 1) step(0, 1);
    else if (path.length > 1) {
        const prev = path[path.length - 2];
        if (x === prev.x && y === prev.y) stepBack();
    }
}

/* ---------- rendering ---------- */

function render() {
    document.getElementById('cols-display').textContent = cols;
    document.getElementById('rows-display').textContent = rows;

    const table = waysTable();
    const h = head();
    const onPath = new Set(path.map(d => key(d.x, d.y)));

    dotEls.forEach((el, k) => {
        const [x, y] = k.split(',').map(Number);
        const isNext = mode === 'walk' && !atGoal(h) &&
            ((x === h.x + 1 && y === h.y) || (x === h.x && y === h.y + 1)) && canStand(x, y);

        el.classList.toggle('rock', isRock(x, y));
        el.classList.toggle('on-path', mode === 'walk' && onPath.has(k));
        el.classList.toggle('next', isNext);
        el.classList.toggle('revealed', mode === 'count' && revealed.has(k));
        el.classList.toggle('clickable', mode !== 'walk' || isNext);
        el.querySelector('.num').textContent = table[x][y];
    });

    pathLine.setAttribute('points', path.map(d => `${dotX(d.x)},${dotY(d.y)}`).join(' '));
    pathLine.classList.toggle('complete', atGoal(h));

    const park = mode === 'walk' ? 0 : -46;   // out of the way of the numbers
    walker.setAttribute('transform', mode === 'walk'
        ? `translate(${dotX(h.x)} ${dotY(h.y)})`
        : `translate(${dotX(0) + park} ${dotY(0) + park})`);
    treasure.setAttribute('transform', `translate(${dotX(cols) + 46} ${dotY(rows) + 46})`);

    const stuck = mode === 'walk' && !atGoal(h) && !canStand(h.x + 1, h.y) && !canStand(h.x, h.y + 1);
    rightBtn.disabled = mode !== 'walk' || atGoal(h) || !canStand(h.x + 1, h.y);
    downBtn.disabled = mode !== 'walk' || atGoal(h) || !canStand(h.x, h.y + 1);
    undoBtn.disabled = path.length < 2;
    revealBtn.disabled = !nextToReveal();
    fillAllBtn.disabled = !nextToReveal();

    renderFound(table);
    updateVerdict(table, stuck);
    hintEl.textContent = {
        walk: 'The robot only ever walks right or down, so it never wastes a step. How many different ways can it reach the treasure?',
        count: 'Every dot tells you how many ways lead to it. Add the dot above and the dot to the left — that is all there is to it.',
        rocks: 'Tap a corner to drop a rock on it. The robot cannot stand on a rock, so some ways disappear.'
    }[mode];
}

function renderFound(table) {
    foundWrap.hidden = mode !== 'walk';
    if (mode !== 'walk') return;

    foundLabel.textContent = found.length
        ? `Ways you found: ${found.length} of ${table[cols][rows]}`
        : 'Ways you found: none yet';

    while (foundStrip.children.length > found.length) foundStrip.lastChild.remove();
    for (let i = foundStrip.children.length; i < found.length; i++) {
        const el = document.createElement('div');
        el.className = 'thumb fresh';
        el.innerHTML = thumbSvg(found[i]);
        el.title = 'Walk this way again';
        el.addEventListener('click', () => {
            clearTimeout(resetTimer);
            path = pathFromMoves(found[i]);
            render();
        });
        foundStrip.appendChild(el);
        el.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' });
    }
}

function thumbSvg(sig) {
    const u = 12, p = 6;
    const w = cols * u + p * 2, hgt = rows * u + p * 2;
    let s = `<svg width="${w}" height="${hgt}" viewBox="0 0 ${w} ${hgt}">`;
    for (let x = 0; x <= cols; x++) s += `<line class="t-street" x1="${p + x * u}" y1="${p}" x2="${p + x * u}" y2="${p + rows * u}"/>`;
    for (let y = 0; y <= rows; y++) s += `<line class="t-street" x1="${p}" y1="${p + y * u}" x2="${p + cols * u}" y2="${p + y * u}"/>`;
    rocks.forEach(k => {
        const [x, y] = k.split(',').map(Number);
        s += `<circle class="t-rock" cx="${p + x * u}" cy="${p + y * u}" r="2.5"/>`;
    });
    const pts = pathFromMoves(sig).map(d => `${p + d.x * u},${p + d.y * u}`).join(' ');
    return s + `<polyline class="t-path" points="${pts}"/></svg>`;
}

/* ---------- words ---------- */

function updateVerdict(table, stuck) {
    const total = table[cols][rows];
    if (mode === 'rocks') {
        verdictWord.className = total ? '' : 'warn';
        verdictWord.textContent = rocks.size
            ? `${rocks.size} ${rocks.size === 1 ? 'rock' : 'rocks'} in the way`
            : 'No rocks yet';
        verdictSub.textContent = total
            ? `Now there ${total === 1 ? 'is 1 way' : `are ${total} ways`} to the treasure.`
            : 'The treasure is cut off — the robot cannot get there at all!';
        return;
    }

    if (mode === 'count') {
        const done = revealed.has(key(cols, rows));
        verdictWord.className = done ? 'good' : '';
        verdictWord.textContent = done
            ? `${total} ${total === 1 ? 'way' : 'ways'}!`
            : 'Add the two neighbours';
        verdictSub.textContent = done
            ? 'The last dot counts every single way to the treasure.'
            : 'Each dot = the dot above it + the dot to its left. Tap the dots in order.';
        return;
    }

    const h = head();
    if (atGoal(h)) {
        verdictWord.className = 'good';
        if (found.length === total) {
            verdictWord.textContent = `All ${total} ways found! 🎉`;
            verdictSub.textContent = 'Every single way to the treasure. Try a bigger grid!';
        } else {
            verdictWord.textContent = lastWasNew ? 'A new way! ✨' : 'Been there before!';
            verdictSub.textContent = lastWasNew
                ? `That is ${found.length} of ${total}. ${total - found.length} to go.`
                : `You already found that one. Still ${total - found.length} to go.`;
        }
        return;
    }

    // The cheer outlives the walk back to the start.
    if (total > 0 && found.length === total) {
        verdictWord.className = 'good';
        verdictWord.textContent = `All ${total} ways found! 🎉`;
        verdictSub.textContent = 'Every single way to the treasure. Try a bigger grid!';
        return;
    }

    if (stuck) {
        verdictWord.className = 'warn';
        verdictWord.textContent = 'Stuck!';
        verdictSub.textContent = 'A rock is blocking the way. Step back and try another street.';
        return;
    }

    verdictWord.className = '';
    verdictWord.textContent = total
        ? `Found ${found.length} of ${total} ways`
        : 'No way through';
    verdictSub.textContent = total
        ? (path.length === 1 ? 'Send the robot right or down.' : `${path.length - 1} steps so far — keep going!`)
        : 'Remove a rock so the robot can get to the treasure.';
}

buildBoard();
render();
