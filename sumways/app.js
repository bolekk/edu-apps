const COLORS = { 1: '#38bdf8', 2: '#fbbf24', 3: '#a78bfa', 5: '#34d399', 10: '#f472b6' };
const COIN_PARTS = [1, 2, 5, 10];
const STEP_PARTS = [1, 2, 3];
const MIN_TARGET = 2, MAX_TARGET = 25;
const MIN_STAIRS = 2, MAX_STAIRS = 12;

const SW = 110;   // stair width in board units
const SH = 80;    // stair height
const FOOT = 150; // solid block under the lowest tread, leaving room for the numbers

const stairsView = document.getElementById('stairs-view');
const purseView = document.getElementById('purse-view');
const tray = document.getElementById('tray');
const trayEmpty = document.getElementById('tray-empty');
const meterFill = document.getElementById('meter-fill');
const meterText = document.getElementById('meter-text');
const partsRow = document.getElementById('parts-row');
const addRow = document.getElementById('add-row');
const foundStrip = document.getElementById('found-strip');
const foundLabel = document.getElementById('found-label');
const hintEl = document.getElementById('hint');
const verdictWord = document.getElementById('verdict-word');
const verdictSub = document.getElementById('verdict-sub');
const undoBtn = document.getElementById('undo-btn');
const clearBtn = document.getElementById('clear-btn');
const revealBtn = document.getElementById('reveal-btn');
const fillAllBtn = document.getElementById('fill-all-btn');

let mode = 'purse';                  // 'purse' | 'stairs'
let target = 12;                     // amount to pay, purse mode
let stairs = 5;                      // how many stairs to climb
let coins = new Set([1, 2, 5]);      // allowed coin values
let steps = new Set([1, 2]);         // allowed hop sizes
let picked = [];                     // coins in the purse / hops taken, in order
let found = { purse: [], stairs: [] };
let revealed = new Set();            // stair numbers filled in
let fillTimers = [];
let resetTimer = null;
let lastWasNew = false;

const stairEls = [];                 // <g class="stair"> per stair, ground first
let hopsGroup, climber;

const svgEl = name => document.createElementNS('http://www.w3.org/2000/svg', name);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const sum = a => a.reduce((s, v) => s + v, 0);
const goal = () => (mode === 'purse' ? target : stairs);
const allowed = () => [...(mode === 'purse' ? coins : steps)].sort((a, b) => a - b);
const at = () => sum(picked);
const done = () => at() === goal();

/* ---------- controls ---------- */

document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

document.getElementById('size-down').addEventListener('click', () => setGoal(goal() - 1));
document.getElementById('size-up').addEventListener('click', () => setGoal(goal() + 1));
undoBtn.addEventListener('click', () => {
    if (!picked.length) return;
    clearTimeout(resetTimer);
    picked.pop();
    render();
});
clearBtn.addEventListener('click', () => {
    clearTimeout(resetTimer);
    picked = [];
    render();
});

revealBtn.addEventListener('click', () => {
    const k = nextToReveal();
    if (k !== null) reveal(k);
});
fillAllBtn.addEventListener('click', fillAll);
document.getElementById('clear-nums-btn').addEventListener('click', () => {
    stopFilling();
    revealed.clear();
    render();
});

/* ---------- state ---------- */

function setMode(next) {
    if (next === mode) return;
    mode = next;
    stopFilling();
    clearTimeout(resetTimer);
    picked = [];
    document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    purseView.hidden = mode !== 'purse';
    // <svg> is an SVGElement, which has no `hidden` property — the attribute has to be set by hand.
    stairsView.toggleAttribute('hidden', mode !== 'stairs');
    document.getElementById('numbers-section').hidden = mode !== 'stairs';
    buildControls();
    buildStairs();
    render();
}

function setGoal(n) {
    if (mode === 'purse') {
        n = clamp(n, MIN_TARGET, MAX_TARGET);
        if (n === target) return;
        target = n;
    } else {
        n = clamp(n, MIN_STAIRS, MAX_STAIRS);
        if (n === stairs) return;
        stairs = n;
    }
    resetProgress();
    buildStairs();
    render();
}

function togglePart(v) {
    const set = mode === 'purse' ? coins : steps;
    if (set.has(v)) {
        if (set.size === 1) return;   // always leave something to build with
        set.delete(v);
    } else {
        set.add(v);
    }
    resetProgress();
    buildControls();
    render();
}

// Change the puzzle and the old answers no longer belong to it.
function resetProgress() {
    stopFilling();
    clearTimeout(resetTimer);
    picked = [];
    found[mode] = [];
    revealed.clear();
    foundStrip.textContent = '';
}

/* ---------- building a way ---------- */

function take(v) {
    if (done() || at() + v > goal()) return;
    clearTimeout(resetTimer);
    picked.push(v);
    if (done()) finish();
    render();
}

function signature(list) {
    // In the purse the order means nothing, so 5+2+5 and 5+5+2 are the same way.
    const parts = mode === 'purse' ? [...list].sort((a, b) => b - a) : list;
    return parts.join('+');
}

function finish() {
    const sig = signature(picked);
    lastWasNew = !found[mode].includes(sig);
    if (lastWasNew) found[mode].push(sig);
    if (mode === 'stairs') {
        climber.classList.remove('cheer');
        void climber.getBoundingClientRect();
        climber.classList.add('cheer');
    }
    resetTimer = setTimeout(() => { picked = []; render(); }, 1700);
}

/* ---------- counting ---------- */

// Purse: each coin may be used any number of times, and order does not matter.
function coinWays(amount, values) {
    const dp = new Array(amount + 1).fill(0);
    dp[0] = 1;
    values.forEach(v => {
        for (let a = v; a <= amount; a++) dp[a] += dp[a - v];
    });
    return dp[amount];
}

// Stairs: ways to reach each stair, where 1+2 and 2+1 are different climbs.
function stairTable() {
    const dp = new Array(stairs + 1).fill(0);
    dp[0] = 1;
    for (let k = 1; k <= stairs; k++)
        steps.forEach(s => { if (k - s >= 0) dp[k] += dp[k - s]; });
    return dp;
}

const totalWays = () => (mode === 'purse' ? coinWays(target, allowed()) : stairTable()[stairs]);

function nextToReveal() {
    for (let k = 0; k <= stairs; k++) if (!revealed.has(k)) return k;
    return null;
}

function reveal(k) {
    revealed.add(k);
    render();
    const el = stairEls[k];
    el.classList.add('just-revealed');
    setTimeout(() => el.classList.remove('just-revealed'), 500);
    // Light up the stairs this number was added together from.
    allowed().forEach(s => {
        if (k - s < 0) return;
        const pe = stairEls[k - s];
        pe.classList.add('contributor');
        setTimeout(() => pe.classList.remove('contributor'), 900);
    });
}

function fillAll() {
    stopFilling();
    let delay = 0;
    for (let k = 0; k <= stairs; k++) {
        if (revealed.has(k)) continue;
        delay += 280;
        fillTimers.push(setTimeout(() => reveal(k), delay));
    }
}

function stopFilling() {
    fillTimers.forEach(clearTimeout);
    fillTimers = [];
}

/* ---------- panel ---------- */

function buildControls() {
    const values = mode === 'purse' ? COIN_PARTS : STEP_PARTS;
    const set = mode === 'purse' ? coins : steps;

    document.getElementById('size-label').textContent = mode === 'purse' ? 'Pay exactly' : 'How many stairs';
    document.getElementById('parts-label').textContent = mode === 'purse' ? 'Coins you may use' : 'Hops you may take';
    document.getElementById('add-label').textContent = mode === 'purse' ? 'Add a coin' : 'Hop up';
    undoBtn.textContent = mode === 'purse' ? '↩ Take one back' : '↩ Undo the hop';
    clearBtn.textContent = mode === 'purse' ? 'Empty the purse' : 'Back to the ground';

    partsRow.textContent = '';
    partsRow.style.gridTemplateColumns = `repeat(${values.length}, 1fr)`;
    values.forEach(v => {
        const b = document.createElement('button');
        b.className = 'chip' + (set.has(v) ? ' on' : '');
        b.style.setProperty('--c', COLORS[v]);
        b.textContent = mode === 'purse' ? v : '+' + v;
        b.addEventListener('click', () => togglePart(v));
        partsRow.appendChild(b);
    });

    addRow.textContent = '';
    allowed().forEach(v => {
        const b = document.createElement('button');
        b.className = 'add-btn';
        b.dataset.value = v;
        b.style.setProperty('--c', COLORS[v]);
        b.textContent = mode === 'purse' ? v : '+' + v;
        b.addEventListener('click', () => take(v));
        addRow.appendChild(b);
    });
}

/* ---------- stairs board ---------- */

function buildStairs() {
    if (mode !== 'stairs') return;
    stairsView.textContent = '';
    stairEls.length = 0;

    const bottom = stairs * SH + FOOT;
    stairsView.setAttribute('viewBox', `${-40} ${-120} ${(stairs + 1) * SW + 80} ${bottom + 160}`);

    for (let k = 0; k <= stairs; k++) {
        const g = svgEl('g');
        g.setAttribute('class', 'stair');
        const top = (stairs - k) * SH;

        const r = svgEl('rect');
        r.setAttribute('class', 'riser');
        r.setAttribute('x', k * SW);
        r.setAttribute('y', top);
        r.setAttribute('width', SW);
        r.setAttribute('height', bottom - top);
        r.setAttribute('rx', 8);

        const label = svgEl('text');
        label.setAttribute('class', 'stair-label');
        label.setAttribute('x', k * SW + SW / 2);
        label.setAttribute('y', top + 38);
        label.textContent = k;

        const num = svgEl('text');
        num.setAttribute('class', 'stair-num');
        num.setAttribute('x', k * SW + SW / 2);
        num.setAttribute('y', top + 100);

        g.append(r, label, num);
        g.addEventListener('click', () => {
            const need = k - at();
            if (need > 0 && steps.has(need)) take(need);
        });
        stairsView.appendChild(g);
        stairEls.push(g);
    }

    hopsGroup = svgEl('g');
    stairsView.appendChild(hopsGroup);

    climber = svgEl('text');
    climber.id = 'climber';
    climber.textContent = '🐸';
    stairsView.appendChild(climber);
}

function standX(k) { return k * SW + SW / 2; }
function standY(k) { return (stairs - k) * SH - 18; }

function drawHops() {
    hopsGroup.textContent = '';
    let from = 0;
    picked.forEach(s => {
        const to = from + s;
        const x1 = standX(from), y1 = standY(from);
        const x2 = standX(to), y2 = standY(to);
        const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - 95;

        const p = svgEl('path');
        p.setAttribute('class', 'hop');
        p.style.setProperty('--c', COLORS[s]);
        p.setAttribute('d', `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);

        const t = svgEl('text');
        t.setAttribute('class', 'hop-label');
        t.style.setProperty('--c', COLORS[s]);
        t.setAttribute('x', cx);
        t.setAttribute('y', cy + 34);
        t.textContent = '+' + s;

        hopsGroup.append(p, t);
        from = to;
    });
}

/* ---------- rendering ---------- */

function render() {
    document.getElementById('size-display').textContent = goal();
    const total = totalWays();
    const have = at();

    [...addRow.children].forEach(b => {
        b.disabled = done() || have + Number(b.dataset.value) > goal();
    });
    undoBtn.disabled = !picked.length;
    clearBtn.disabled = !picked.length;
    revealBtn.disabled = nextToReveal() === null;
    fillAllBtn.disabled = nextToReveal() === null;

    if (mode === 'purse') renderPurse(have);
    else renderStairs(have);

    renderFound(total);
    updateVerdict(total, have);

    hintEl.textContent = mode === 'purse'
        ? 'The purse does not care about order — dropping 5 then 2 gives the very same handful as 2 then 5.'
        : 'Climbing 1 then 2 is a different climb from 2 then 1, so this time order counts. Fill in the numbers to see the pattern.';
}

function renderPurse(have) {
    meterFill.style.width = (have / target * 100) + '%';
    meterFill.classList.toggle('exact', have === target);
    meterText.textContent = `${have} of ${target}`;
    meterText.classList.toggle('exact', have === target);
    tray.classList.toggle('exact', have === target);
    trayEmpty.hidden = picked.length > 0;

    // Sorted big-coins-first, so two orders of the same coins look identical.
    const shown = [...picked].sort((a, b) => b - a);
    while (tray.children.length > shown.length) tray.lastChild.remove();
    shown.forEach((v, i) => {
        let el = tray.children[i];
        if (!el) {
            el = document.createElement('div');
            el.className = 'coin';
            tray.appendChild(el);
        }
        el.style.setProperty('--c', COLORS[v]);
        el.textContent = v;
        el.onclick = () => {
            clearTimeout(resetTimer);
            picked.splice(picked.lastIndexOf(v), 1);
            render();
        };
    });
}

function renderStairs(have) {
    const table = stairTable();
    stairEls.forEach((el, k) => {
        const need = k - have;
        el.classList.toggle('standing', k === have);
        el.classList.toggle('reachable', need > 0 && steps.has(need) && !done());
        el.classList.toggle('top', k === stairs);
        el.classList.toggle('revealed', revealed.has(k));
        el.querySelector('.stair-num').textContent = table[k];
    });
    drawHops();
    climber.setAttribute('transform', `translate(${standX(have)} ${standY(have) - 16})`);
}

function renderFound(total) {
    const list = found[mode];
    foundLabel.textContent = list.length
        ? `Ways you found: ${list.length} of ${total}`
        : 'Ways you found: none yet';

    while (foundStrip.children.length > list.length) foundStrip.lastChild.remove();
    for (let i = foundStrip.children.length; i < list.length; i++) {
        const el = document.createElement('div');
        el.className = 'thumb fresh';
        const values = list[i].split('+').map(Number);

        const bar = document.createElement('div');
        bar.className = 'thumb-bar';
        values.forEach(v => {
            const seg = document.createElement('div');
            seg.className = 'thumb-seg';
            seg.style.setProperty('--c', COLORS[v]);
            seg.style.flex = v;
            bar.appendChild(seg);
        });

        const label = document.createElement('div');
        label.textContent = list[i];

        el.append(bar, label);
        foundStrip.appendChild(el);
        el.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' });
    }
}

/* ---------- words ---------- */

function updateVerdict(total, have) {
    const list = found[mode];
    const thing = mode === 'purse' ? 'way' : 'climb';

    if (total === 0) {
        verdictWord.className = 'warn';
        verdictWord.textContent = mode === 'purse'
            ? `${target} cannot be made`
            : `Stair ${stairs} cannot be reached`;
        verdictSub.textContent = mode === 'purse'
            ? `Not with ${listWords(allowed())}. Switch on another coin!`
            : `Not with hops of ${listWords(allowed())}. Switch on another hop size!`;
        return;
    }

    if (done()) {
        verdictWord.className = 'good';
        if (list.length === total) {
            verdictWord.textContent = `All ${total} ${total === 1 ? thing : thing + 's'} found! 🎉`;
            verdictSub.textContent = 'That is every single one. Try a bigger number!';
        } else {
            verdictWord.textContent = lastWasNew ? 'A new one! ✨' : 'Same as before!';
            verdictSub.textContent = lastWasNew
                ? `${signature(picked)} — that is ${list.length} of ${total}, ${total - list.length} to go.`
                : mode === 'purse'
                    ? `${signature(picked)} — the same coins, just picked in another order.`
                    : `${signature(picked)} — you already climbed exactly like that.`;
        }
        return;
    }

    // The cheer outlives the tidy-up that follows a finished way.
    if (list.length === total) {
        verdictWord.className = 'good';
        verdictWord.textContent = `All ${total} ${total === 1 ? thing : thing + 's'} found! 🎉`;
        verdictSub.textContent = 'That is every single one. Try a bigger number!';
        return;
    }

    if (mode === 'stairs' && revealed.has(stairs)) {
        const table = stairTable();
        verdictWord.className = 'good';
        verdictWord.textContent = `${total} ${total === 1 ? 'climb' : 'climbs'}!`;
        verdictSub.textContent = isFib()
            ? `${table.join(', ')} — each number is the two before it added together. These are the Fibonacci numbers!`
            : `${table.join(', ')} — each stair adds up the stairs you can hop from.`;
        return;
    }

    if (stuck()) {
        verdictWord.className = 'warn';
        verdictWord.textContent = 'Stuck!';
        verdictSub.textContent = mode === 'purse'
            ? `Every coin is too big for the last ${goal() - have}. Take one back and try again.`
            : `Every hop overshoots stair ${stairs}. Undo a hop and try another way up.`;
        return;
    }

    verdictWord.className = '';
    verdictWord.textContent = `Found ${list.length} of ${total}`;
    verdictSub.textContent = mode === 'purse'
        ? (have === 0 ? `Which coins add up to exactly ${target}?` : `${have} so far — ${target - have} more to go.`)
        : (have === 0 ? `Hop the frog all the way to stair ${stairs}.` : `On stair ${have} — ${stairs - have} to go.`);
}

const stuck = () => !done() && allowed().every(v => at() + v > goal());

const isFib = () => steps.size === 2 && steps.has(1) && steps.has(2);

function listWords(values) {
    if (values.length === 1) return `only ${values[0]}s`;
    return values.slice(0, -1).join('s, ') + 's and ' + values[values.length - 1] + 's';
}

buildControls();
buildStairs();
render();
