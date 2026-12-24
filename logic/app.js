'use strict';

// ---------- Rules ----------
// A rule is a trait name, or a list: ['not', rule], ['and', rule, rule, ...],
// ['or', rule, rule, ...]. A monster is an object like { hat: true, wings: false }.

function evaluate(rule, monster) {
    if (typeof rule === 'string') return monster[rule];
    const [op, ...parts] = rule;
    if (op === 'not') return !evaluate(parts[0], monster);
    if (op === 'and') return parts.every(p => evaluate(p, monster));
    return parts.some(p => evaluate(p, monster));
}

function ruleText(rule) {
    if (typeof rule === 'string') return rule;
    const [op, ...parts] = rule;
    const inner = parts.map(p => Array.isArray(p) && p[0] !== 'not' ? `(${ruleText(p)})` : ruleText(p));
    return op === 'not' ? `NOT ${inner[0]}` : inner.join(` ${op.toUpperCase()} `);
}

// Nested bubbles. With a monster, every bubble also shows its ✓ or ✗.
// With editing on, slots, traits and operator words are buttons that select that part,
// and data-node marks every bubble for dragging.
function ruleHTML(rule, monster, editing = false, path = []) {
    const select = editing ? `button data-path="${path.join('.')}"` : 'span';
    const end = editing ? 'button' : 'span';
    const node = editing ? ` data-node="${path.join('.')}"` : '';
    if (rule === null) return `<${select}${node} class="bubble slot" aria-label="Empty slot">?</${end}>`;
    const value = monster ? evaluate(rule, monster) : null;
    const mark = monster ? `<b class="mark ${value ? 'yes' : 'no'}">${value ? '✓' : '✗'}</b>` : '';
    if (typeof rule === 'string') return `<${select}${node} class="bubble trait">${rule}${mark}</${end}>`;
    const [op, ...parts] = rule;
    const word = `<${select} class="op">${op.toUpperCase()}</${end}>`;
    const inner = parts.map((p, i) => ruleHTML(p, monster, editing, [...path, i + 1]));
    const body = op === 'not' ? word + inner[0] : inner.join(word);
    return `<span${node} class="bubble ${op}">${body}${mark}</span>`;
}

// Why the rule is true or false for this monster, in words.
function explain(rule, monster) {
    const value = evaluate(rule, monster);
    if (typeof rule === 'string') return `“${rule}” is ${value}.`;
    const [op, ...parts] = rule;
    if (parts.some(Array.isArray)) return explainNested(rule, monster).join(' ');
    const facts = parts.map(p => `“${p}” is ${monster[p]}`).join(', ');
    if (op === 'not') return `${facts}. NOT flips it to ${value}.`;
    return `${facts}. ${op.toUpperCase()} needs ${needs(rule)} to be true, so the answer is ${value}.`;
}

function needs([op, ...parts]) {
    return op === 'or' ? 'at least one' : parts.length === 2 ? 'both' : 'all of them';
}

// One short step per bubble, from the inside out. The sign shows the single traits.
function explainNested(rule, monster, isWhole = true) {
    if (typeof rule === 'string') return [];
    const [op, ...parts] = rule;
    const steps = parts.flatMap(p => explainNested(p, monster, false));
    const name = isWhole ? 'The whole rule' : `“${ruleText(rule)}”`;
    const reason = op === 'not' ? 'NOT flips the answer' : `${op.toUpperCase()} needs ${needs(rule)}`;
    return [...steps, `${name} is ${evaluate(rule, monster)}: ${reason}.`];
}

// ---------- Rules under construction ----------
// These may contain empty slots, written as null. A path is a list of positions
// in the nested lists: [] is the whole rule, [2, 1] is rule[2][1].

function getAt(rule, path) {
    return path.reduce((r, i) => r[i], rule);
}

function setAt(rule, [i, ...rest], part) {
    return i === undefined ? part : rule.with(i, setAt(rule[i], rest, part));
}

function firstSlot(rule, path = []) {
    if (rule === null) return path;
    if (typeof rule === 'string') return undefined;
    for (let i = 1; i < rule.length; i++) {
        const found = firstSlot(rule[i], [...path, i]);
        if (found) return found;
    }
}

// Number of traits and empty slots.
function ruleSize(rule) {
    return Array.isArray(rule) ? rule.slice(1).reduce((n, p) => n + ruleSize(p), 0) : 1;
}

// The same text for rules that differ only in order, like hat AND wings, wings AND hat.
function orderless(rule) {
    return Array.isArray(rule) ? `${rule[0]}(${rule.slice(1).map(orderless).sort()})` : rule;
}

// ---------- Levels ----------

const ALL = ['hat', 'wings', 'glasses', 'spots'];

// Catch: tap the monsters that the rule lets in.
const CATCH_CHAPTERS = [
    {
        name: 'True or false',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: 'hat',
              lesson: 'Tap every monster that makes the rule true.' },
            { traits: ['hat', 'wings', 'glasses'], rule: ['not', 'hat'],
              lesson: 'NOT flips the answer: true becomes false, and false becomes true.' },
            { traits: ['wings', 'glasses', 'spots'], rule: ['not', 'glasses'],
              lesson: 'Only look at what the rule talks about. Everything else can be anything.' },
        ],
    },
    {
        name: 'AND',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: ['and', 'hat', 'wings'],
              lesson: 'AND means both parts must be true.' },
            { traits: ['hat', 'glasses', 'spots'], rule: ['and', 'glasses', 'spots'],
              lesson: 'Having just one of the two is not enough for AND.' },
            { traits: ['hat', 'wings', 'spots'], rule: ['and', 'hat', 'wings', 'spots'],
              lesson: 'Three parts joined by AND: now all of them must be true.' },
            { traits: ALL, rule: ['and', 'wings', 'spots'],
              lesson: 'A bigger crowd! Check one part first, then the other.' },
        ],
    },
    {
        name: 'OR',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: ['or', 'hat', 'wings'],
              lesson: 'OR means at least one part is true. Having both is fine too!' },
            { traits: ['wings', 'glasses', 'spots'], rule: ['or', 'glasses', 'spots'],
              lesson: 'Tip: which monsters have neither? Only they stay out.' },
            { traits: ['hat', 'glasses', 'spots'], rule: ['or', 'hat', 'glasses', 'spots'],
              lesson: 'Three parts joined by OR: one true part is enough.' },
            { traits: ALL, rule: ['or', 'hat', 'spots'],
              lesson: 'A big crowd again. Will OR let in more monsters than AND, or fewer?' },
        ],
    },
    {
        name: 'Mixing in NOT',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: ['and', 'hat', ['not', 'wings']],
              lesson: 'NOT flips only what is inside its own bubble.' },
            { traits: ['hat', 'glasses', 'spots'], rule: ['or', ['not', 'glasses'], 'spots'],
              lesson: 'Work out the NOT bubble first, then use OR.' },
            { traits: ['hat', 'wings', 'spots'], rule: ['and', ['not', 'hat'], ['not', 'wings']],
              lesson: 'Two NOTs! What must a monster be missing to get in?' },
            { traits: ALL, rule: ['and', 'glasses', ['not', 'hat'], ['not', 'spots']],
              lesson: 'One thing to have and two things to avoid.' },
        ],
    },
    {
        name: 'Grouping',
        levels: [
            { traits: ['hat', 'wings', 'spots'], rule: ['and', ['or', 'hat', 'wings'], 'spots'],
              lesson: 'Start with the inside bubble, then work outwards.' },
            { traits: ['hat', 'wings', 'spots'], rule: ['or', 'hat', ['and', 'wings', 'spots']],
              lesson: 'Hat, wings and spots again, but grouped differently. Who gets in now?' },
            { traits: ['hat', 'glasses', 'spots'], rule: ['or', ['and', 'glasses', ['not', 'hat']], 'spots'],
              lesson: 'There are two ways to get in. A monster needs only one of them.' },
            { traits: ALL, rule: ['and', ['or', 'hat', 'wings'], ['or', 'glasses', 'spots']],
              lesson: 'Something from the left bubble AND something from the right one.' },
            { traits: ALL, rule: ['or', ['and', 'hat', 'wings'], ['and', 'glasses', 'spots']],
              lesson: 'Now AND and OR have swapped places. Look for a complete pair.' },
        ],
    },
    {
        name: 'Master doorkeeper',
        levels: [
            { traits: ['hat', 'wings', 'spots'], rule: ['not', ['or', 'hat', 'wings']],
              lesson: 'NOT flips the whole bubble. Does this let in the same monsters as level 14?' },
            { traits: ['hat', 'wings', 'glasses'], rule: ['not', ['and', 'hat', 'wings']],
              lesson: 'Tip: find who makes the inside bubble true. Everyone else gets in!' },
            { traits: ALL, rule: ['and', ['or', 'hat', 'wings'], ['not', ['and', 'glasses', 'spots']]],
              lesson: 'Take it one bubble at a time, from the inside out.' },
            { traits: ALL, rule: ['and', ['or', 'hat', 'wings'], ['not', ['and', 'hat', 'wings']]],
              lesson: 'A tricky one! Can you say this rule in your own words?' },
        ],
    },
];

// Build: see who got in, and make the rule.
// "blocks" lists the operators in the tray. Any rule that lets in the same monsters
// as the level's rule is correct.
const BUILD_CHAPTERS = [
    {
        name: 'First rules',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: 'glasses', blocks: ['not'],
              lesson: 'What do all the monsters that got in have? Drag that block into the slot.' },
            { traits: ['hat', 'wings', 'glasses'], rule: ['not', 'wings'], blocks: ['not'],
              lesson: 'What do the monsters that got in not have?' },
            { traits: ['hat', 'wings', 'glasses'], rule: ['and', 'hat', 'glasses'], blocks: ['and'],
              lesson: 'What do both of the monsters that got in have?' },
            { traits: ALL, rule: ['and', 'hat', 'wings', 'glasses'], blocks: ['and'],
              lesson: 'Only two got in, so the rule must be strict.' },
        ],
    },
    {
        name: 'AND or OR?',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: ['or', 'wings', 'glasses'], blocks: ['and', 'or'],
              lesson: 'Tip: look at who stayed out. What are they missing?' },
            { traits: ALL, rule: ['and', 'hat', 'glasses'], blocks: ['and', 'or'],
              lesson: 'Is it AND or OR this time?' },
        ],
    },
    {
        name: 'Mixing in NOT',
        levels: [
            { traits: ['wings', 'glasses', 'spots'], rule: ['and', 'spots', ['not', 'glasses']], blocks: ['and', 'or', 'not'],
              lesson: 'What do they all have? And what does none of them have?' },
            { traits: ['hat', 'wings', 'spots'], rule: ['or', ['not', 'hat'], 'wings'], blocks: ['and', 'or', 'not'],
              lesson: 'Only two stayed out. What is special about them?' },
        ],
    },
    {
        name: 'Grouping',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: ['and', ['or', 'hat', 'glasses'], 'wings'], blocks: ['and', 'or', 'not'],
              lesson: 'Find something they all have. Then work out what else they need.' },
            { traits: ALL, rule: ['or', 'spots', ['and', 'hat', 'wings']], blocks: ['and', 'or', 'not'],
              lesson: 'One trait always gets you in. How did the others get in?' },
        ],
    },
    {
        name: 'Master builder',
        levels: [
            { traits: ['hat', 'wings', 'glasses'], rule: ['not', ['or', 'hat', 'glasses']], blocks: ['or', 'not'],
              lesson: 'No hat and no glasses. But the AND block is missing!' },
            { traits: ['hat', 'glasses', 'spots'], rule: ['not', ['and', ['not', 'hat'], ['not', 'spots']]], blocks: ['and', 'not'],
              lesson: 'Hat or spots. But now the OR block is missing! Think about who stays out.' },
            { traits: ['wings', 'glasses', 'spots'],
              rule: ['and', ['or', 'glasses', 'spots'], ['not', ['and', 'glasses', 'spots']]], blocks: ['and', 'or', 'not'],
              lesson: 'The final challenge! What happens to monsters that have both?' },
        ],
    },
];

// The two games. Links look like #level-5 and #rule-5.
const MODES = {
    catch: { hash: 'level', chapters: CATCH_CHAPTERS, last: 0 },
    build: { hash: 'rule', chapters: BUILD_CHAPTERS, last: 0 },
};
for (const m of Object.values(MODES)) m.levels = m.chapters.flatMap(c => c.levels);

// ---------- Monsters ----------

// Every combination of the given traits, exactly once.
function makeMonsters(traits) {
    return Array.from({ length: 2 ** traits.length }, (_, bits) =>
        Object.fromEntries(traits.map((t, i) => [t, Boolean(bits >> i & 1)])));
}

function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}

const COLORS = ['#a78bfa', '#38bdf8', '#fb923c', '#f472b6', '#2dd4bf', '#facc15'];
const MOUTHS = [
    '<path d="M48 88q12 11 24 0" fill="none" stroke="#1b1d24" stroke-width="3.5" stroke-linecap="round"/>',
    '<path d="M46 86h28q-3 14-14 14t-14-14z" fill="#1b1d24"/><path d="M52 86h6v5h-6z" fill="#fff"/>',
    '<path d="M50 90h20" stroke="#1b1d24" stroke-width="3.5" stroke-linecap="round"/><path d="M62 90h6l-3 6z" fill="#fff"/>',
];

function monsterSVG(monster, look) {
    const wing = '<path d="M34 78C14 44 2 52 3 66c-3 5-1 10 3 12-1 6 2 10 7 10 1 6 9 8 21 4z" fill="#f8fafc" stroke="#94a3b8" stroke-width="2.5" stroke-linejoin="round"/>';
    return `<svg viewBox="0 0 120 132" aria-hidden="true">
        ${monster.wings ? wing + `<g transform="matrix(-1 0 0 1 120 0)">${wing}</g>` : ''}
        <g fill="${COLORS[look % COLORS.length]}">
            <ellipse cx="46" cy="122" rx="12" ry="7"/><ellipse cx="74" cy="122" rx="12" ry="7"/>
            <path d="M60 34c23 0 34 17 34 42v28c0 12-7 18-18 18H44c-11 0-18-6-18-18V76c0-25 11-42 34-42z"/>
        </g>
        ${monster.spots ? `<g fill="#1b1d24" opacity=".55"><circle cx="37" cy="86" r="6"/><circle cx="84" cy="84" r="6.5"/>
            <circle cx="42" cy="107" r="7"/><circle cx="62" cy="111" r="5"/><circle cx="80" cy="105" r="6.5"/></g>` : ''}
        <g fill="#fff"><circle cx="46" cy="66" r="10"/><circle cx="74" cy="66" r="10"/></g>
        <g fill="#1b1d24"><circle cx="47" cy="67" r="4.5"/><circle cx="73" cy="67" r="4.5"/></g>
        ${MOUTHS[look % MOUTHS.length]}
        ${monster.glasses ? `<g fill="#fff" fill-opacity=".25" stroke="#1b1d24" stroke-width="5">
            <rect x="31" y="53" width="26" height="25" rx="7"/><rect x="63" y="53" width="26" height="25" rx="7"/>
            <path d="M57 63h6"/></g>` : ''}
        ${monster.hat ? `<path d="M41 6h38v31H41z" fill="#e11d48"/><path d="M41 27h38v7H41z" fill="#fff"/>
            <rect x="29" y="34" width="62" height="8" rx="4" fill="#be123c"/>` : ''}
    </svg>`;
}

function describe(monster) {
    return Object.entries(monster).map(([t, has]) => has ? t : `no ${t}`).join(', ');
}

// ---------- Full-screen effects ----------

const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Big ✓ with fireworks, or big ✗ with a screen shake.
function showEffect(correct) {
    const effect = document.getElementById('effect');
    effect.innerHTML = `<div class="stamp ${correct ? 'yes' : 'no'}">${correct ? '✓' : '✗'}</div>`;
    effect.firstChild.addEventListener('animationend', e => e.target.remove());
    if (calmMotion.matches) return;
    if (correct) {
        [[50, 40], [20, 30], [80, 28], [30, 65], [72, 62]].forEach(([x, y], i) => firework(effect, x, y, i * 130));
    } else {
        document.querySelectorAll('header, main').forEach(el => el.animate(
            { transform: [0, -14, 14, -11, 11, -6, 6, 0].map(x => `translateX(${x}px)`) }, 450));
    }
}

// One burst at x%, y% of the screen.
function firework(parent, x, y, delay) {
    const sparks = 22;
    const reach = Math.min(innerWidth, innerHeight) * 0.32;
    for (let i = 0; i < sparks; i++) {
        const spark = document.createElement('i');
        spark.style.cssText = `left:${x}%;top:${y}%;background:${COLORS[i % COLORS.length]}`;
        parent.append(spark);
        const angle = i / sparks * 2 * Math.PI;
        const dist = reach * (0.55 + Math.random() * 0.45);
        const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist;
        spark.animate([
            { transform: 'translate(0, 0) scale(1.4)', opacity: 1 },
            { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1, offset: 0.6 },
            { transform: `translate(${dx * 1.1}px, ${dy * 1.1 + 50}px) scale(0.2)`, opacity: 0 },
        ], { duration: 1000, delay, easing: 'cubic-bezier(.1, .7, .3, 1)' }).onfinish = () => spark.remove();
    }
}

// ---------- Game ----------

const $ = id => document.getElementById(id);

let mode = 'catch';
let levelIdx = 0;
let monsters = [];
let buttons = [];
let invited = new Set();
let shown = null;       // index of the monster whose working is on the sign
let won = false;
let draft = null;       // Build: the player's rule so far
let selected = [];      // Build: path of the part to change, or null
let history = [];       // Build: earlier drafts, for Undo
const MAX_SIZE = 6;
const solved = new Set();       // like 'level-5' or 'rule-2'

const isBuild = () => mode === 'build';
const levels = () => MODES[mode].levels;
const currentLevel = () => levels()[levelIdx];
const currentRule = () => isBuild() ? draft : currentLevel().rule;
const hashFor = (m, idx) => `${MODES[m].hash}-${idx + 1}`;
const startMessage = () => isBuild()
    ? 'Drag blocks into the slot, or tap them. Then press Check.'
    : 'Tap the monsters that get in, then press Check.';

function loadLevel(newMode, idx) {
    cancelDrag();
    mode = newMode;
    levelIdx = MODES[mode].last = idx;
    const level = currentLevel();
    monsters = shuffle(makeMonsters(level.traits));
    // In Build levels the monsters that got in are given
    invited = new Set(isBuild() ? [...monsters.keys()].filter(i => evaluate(level.rule, monsters[i])) : []);
    won = false;
    draft = null;
    selected = [];
    history = [];

    $('lesson').textContent = level.lesson;
    const looks = Math.floor(Math.random() * COLORS.length);
    $('sign-title').textContent = isBuild() ? 'What was the rule?' : 'Who gets in tonight?';
    $('crowd').className = `${monsters.length > 8 ? 'big' : ''} ${isBuild() ? 'given' : ''}`;
    $('crowd').innerHTML = monsters.map((m, i) =>
        `<button class="monster">
            ${monsterSVG(m, i + looks)}<span class="tag"></span></button>`).join('');
    buttons = [...$('crowd').children];
    buttons.forEach((b, i) => b.addEventListener('click', () => tapMonster(i)));

    $('tray').innerHTML = isBuild() ? [...level.traits, ...level.blocks].map(blockHTML).join('') : '';
    $('check').hidden = $('clear').hidden = false;
    $('tray').hidden = $('undo').hidden = !isBuild();
    $('next').hidden = true;
    $('message').textContent = startMessage();
    showWorking(null);
    updateMonsters();
    renderLevels();
}

function showWorking(i) {
    shown = i;
    const editing = isBuild() && !won;
    $('rule').innerHTML = ruleHTML(currentRule(), i === null ? null : monsters[i], editing);
    if (editing) {
        $('rule').querySelectorAll('[data-path]').forEach(el =>
            el.classList.toggle('selected', el.dataset.path === selected?.join('.')));
        // A long rule scrolls inside the sign: keep the selected part in view
        const el = $('rule').querySelector('.selected');
        if (el) $('rule').scrollTop = el.offsetTop - $('rule').clientHeight / 2;
    }
    buttons.forEach((b, j) => b.classList.toggle('shown', j === i));
}

// Scroll a monster into the space between the sticky sign and footer.
function reveal(i) {
    const top = document.querySelector('.sign').offsetHeight + 20;
    const bottom = document.querySelector('footer').offsetHeight + 12;
    buttons[i].style.scrollMargin = `${top}px 0 ${bottom}px`;
    buttons[i].scrollIntoView({ block: 'nearest' });
}

function updateMonsters() {
    buttons.forEach((b, i) => {
        const isIn = invited.has(i);
        const isOut = !isIn && (won || isBuild());
        b.classList.toggle('in', isIn);
        b.classList.toggle('out', isOut);
        b.classList.remove('wrong');
        b.lastElementChild.textContent = isIn ? '✓ IN' : isOut ? '✗ OUT' : '';
        b.setAttribute('aria-label',
            `Monster ${i + 1}: ${describe(monsters[i])}${isIn ? ', in' : isOut ? ', out' : ''}`);
    });
}

function tapMonster(i) {
    if (won || isBuild()) {
        if (firstSlot(currentRule())) {
            $('message').textContent = 'Finish your rule first. Then tap a monster to try the rule on it.';
            return;
        }
        showWorking(i);
        $('message').textContent = won ? explain(currentRule(), monsters[i]) : compare(i);
        reveal(i);
        return;
    }
    if (!invited.delete(i)) invited.add(i);
    if (shown !== null) {
        showWorking(null);
        $('message').textContent = 'Press Check when you are ready.';
    }
    updateMonsters();
}

// ---------- Building a rule ----------

function changeDraft(rule) {
    if (ruleSize(rule) > MAX_SIZE) {
        $('message').textContent = 'That is too long for the sign! There is a shorter rule.';
        return;
    }
    history.push(draft);
    setDraft(rule);
}

function setDraft(rule) {
    draft = rule;
    selected = firstSlot(rule) ?? null;
    updateMonsters();
    showWorking(null);
    $('message').textContent = selected
        ? 'Drag or tap a block to fill the empty slot.'
        : 'Press Check, or change the rule. Drag a part out of the sign to remove it.';
}

// Operator blocks in the tray show their empty slots, as in Scratch.
function blockHTML(block) {
    const hole = '<span class="hole"></span>';
    const word = `<span class="op">${block.toUpperCase()}</span>`;
    if (block === 'not') return `<button class="bubble not" data-block="not">${word}${hole}</button>`;
    if (block === 'and' || block === 'or') {
        return `<button class="bubble ${block}" data-block="${block}">${hole}${word}${hole}</button>`;
    }
    return `<button class="bubble trait" data-block="${block}">${block}</button>`;
}

// Put a block into the selected part. With nothing selected, operators go around the
// whole rule, so tapping hat, AND, wings makes: hat AND wings.
function tapBlock(block) {
    const path = selected ?? [];
    const part = getAt(draft, path);
    const op = Array.isArray(part) ? part[0] : null;
    let next;
    if (ALL.includes(block)) {
        if (!selected) {
            $('message').textContent = 'First tap the part of the rule you want to change.';
            return;
        }
        next = block;
    } else if (block === 'not') {
        next = op === 'not' ? part[1] : ['not', part];      // a second NOT takes the first one away
    } else if (op === block) {
        next = [...part, null];                             // one more slot
    } else if (selected && (op === 'and' || op === 'or')) {
        next = part.with(0, block);                         // swap AND and OR
    } else {
        next = [block, part, null];
    }
    changeDraft(setAt(draft, path, next));
}

function selectPart(pathText) {
    selected = parsePath(pathText);
    updateMonsters();
    showWorking(null);
    $('rule').querySelector('.selected').focus({ preventScroll: true });
    const part = getAt(draft, selected);
    $('message').textContent = part === null ? 'Drag or tap a block to fill the empty slot.'
        : `Tap a block to change “${typeof part === 'string' ? part : part[0].toUpperCase()}”.`;
}

// What the draft says about a monster, and what really happened. The sign shows the steps.
function compare(i) {
    const value = evaluate(draft, monsters[i]);
    const happened = invited.has(i) ? 'got in' : 'stayed out';
    return `Your rule is ${value} for this monster, ${value === invited.has(i) ? 'and' : 'but'} it ${happened}.`;
}

function checkBuild() {
    if (firstSlot(draft)) {
        $('message').textContent = 'Fill every empty slot first.';
        return;
    }
    const wrong = [...monsters.keys()].filter(i => evaluate(draft, monsters[i]) !== invited.has(i));
    showEffect(wrong.length === 0);
    if (wrong.length) {
        const i = wrong[0];
        selected = null;
        updateMonsters();
        wrong.forEach(j => buttons[j].classList.add('wrong'));
        showWorking(i);
        const count = wrong.length === 1 ? '1 monster' : `${wrong.length} monsters`;
        $('message').textContent =
            `Not yet: your rule is wrong for ${count} (red frames). Look at the yellow frame. ${compare(i)}`;
        reveal(i);
        return;
    }
    const answer = currentLevel().rule;
    win(orderless(draft) === orderless(answer)
        ? 'You found the rule! Tap any monster to see why.'
        : `Your rule works! So does this one: ${ruleText(answer)}.`);
}

// ---------- Dragging blocks ----------
// Blocks come from the tray, or from inside the rule. Dropping one on a slot fills it,
// and dropping it outside the sign's rule area removes it from the rule.

let drag = null;    // { block or from, source, ghost, startX, startY, dx, dy, target }

const parsePath = text => text ? text.split('.').map(Number) : [];
const startsWith = (path, start) => start.every((step, i) => path[i] === step);
const isOperator = block => !ALL.includes(block);

function startDrag(e) {
    if (e.button !== 0 || !e.isPrimary || !isBuild() || won) return;
    const source = e.target.closest('#tray [data-block], #rule [data-node]:not(.slot)');
    if (!source) return;
    cancelDrag();
    drag = { source, startX: e.clientX, startY: e.clientY };
    if (source.dataset.block) drag.block = source.dataset.block;
    else drag.from = parsePath(source.dataset.node);
}

function moveDrag(e) {
    if (!drag || !e.isPrimary) return;
    if (!drag.ghost) {
        // A small wobble is still a tap
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
        const box = drag.source.getBoundingClientRect();
        drag.dx = box.left - drag.startX;
        drag.dy = box.top - drag.startY;
        drag.ghost = drag.source.cloneNode(true);
        drag.ghost.classList.remove('selected');
        drag.ghost.classList.add('ghost');
        drag.ghost.style.width = `${Math.ceil(box.width) + 1}px`;
        document.body.append(drag.ghost);
        document.body.classList.add('dragging');
        if (drag.from) drag.source.classList.add('lifted');
    }
    drag.ghost.style.transform = `translate(${e.clientX + drag.dx}px, ${e.clientY + drag.dy}px)`;

    // A long rule scrolls when a block is held near its top or bottom edge
    const area = $('rule').getBoundingClientRect();
    if (inRuleArea(e.clientX, e.clientY)) {
        if (e.clientY < area.top + 20) $('rule').scrollTop -= 8;
        if (e.clientY > area.bottom - 20) $('rule').scrollTop += 8;
    }

    drag.target = findTarget(e.clientX, e.clientY);
    $('rule').querySelectorAll('[data-node]').forEach(el =>
        el.classList.toggle('target', el.dataset.node === drag.target?.join('.')));
    drag.ghost.classList.toggle('removing', Boolean(drag.from) && !inRuleArea(e.clientX, e.clientY));
}

function inRuleArea(x, y) {
    const area = $('rule').getBoundingClientRect();
    const margin = 14;
    return x > area.left - margin && x < area.right + margin && y > area.top - margin && y < area.bottom + margin;
}

// The path of the part that a drop here would fill or change, or null.
function findTarget(x, y) {
    if (!inRuleArea(x, y)) return null;
    const { block, from } = drag;
    const slots = [...$('rule').querySelectorAll('.slot')]
        .filter(el => !from || !startsWith(parsePath(el.dataset.node), from));

    const under = document.elementFromPoint(x, y)?.closest('#rule [data-node]');
    if (under) {
        const path = parsePath(under.dataset.node);
        if (from && startsWith(path, from)) return null;    // still over its own place
        const part = getAt(draft, path);
        if (!Array.isArray(part)) return path;
        if (block && isOperator(block) && !slots.length) return path;
    }

    // Not exactly on a part: snap to the nearest slot
    let best = null, bestDistance = from ? 60 : Infinity;
    for (const el of slots) {
        const box = el.getBoundingClientRect();
        const distance = Math.hypot(x - (box.left + box.right) / 2, y - (box.top + box.bottom) / 2);
        if (distance < bestDistance) [best, bestDistance] = [parsePath(el.dataset.node), distance];
    }
    if (!best && block && isOperator(block)) return [];     // around the whole rule
    return best;
}

function endDrag(e) {
    if (!drag || !e.isPrimary) return;
    if (!drag.ghost) {
        drag = null;    // it was a tap: the click handlers take over
        return;
    }
    moveDrag(e);
    const { block, from, target } = drag;
    const removed = from && !inRuleArea(e.clientX, e.clientY);
    cancelDrag();
    // Ignore the click that some browsers send after a drag
    ignoreClick = true;
    setTimeout(() => { ignoreClick = false; });

    if (removed) {
        changeDraft(setAt(draft, from, null));
    } else if (target && from) {
        // Swap with what is there; an empty slot simply moves to the old place
        const moving = getAt(draft, from);
        const other = getAt(draft, target);
        changeDraft(setAt(setAt(draft, target, moving), from, other));
    } else if (target) {
        const part = getAt(draft, target);
        const next = !isOperator(block) ? block : block === 'not' ? ['not', part] : [block, part, null];
        changeDraft(setAt(draft, target, next));
    }
}

function cancelDrag() {
    if (!drag) return;
    drag.ghost?.remove();
    drag.source.classList.remove('lifted');
    document.querySelectorAll('.target').forEach(el => el.classList.remove('target'));
    document.body.classList.remove('dragging');
    drag = null;
}

let ignoreClick = false;
document.addEventListener('pointerdown', startDrag);
document.addEventListener('pointermove', moveDrag);
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', cancelDrag);
document.addEventListener('click', e => {
    if (ignoreClick) {
        e.stopPropagation();
        e.preventDefault();
    }
}, true);

// ---------- Checking ----------

function check() {
    if (isBuild()) return checkBuild();
    const rule = currentLevel().rule;
    const wrong = monsters.map((_, i) => i).filter(i => evaluate(rule, monsters[i]) !== invited.has(i));
    showEffect(wrong.length === 0);
    if (wrong.length) {
        // Explain one mistake and leave the others for the player to find.
        const i = wrong[0];
        showWorking(i);
        const count = wrong.length === 1 ? '1 monster is' : `${wrong.length} monsters are`;
        const verdict = invited.has(i) ? 'It should stay out.' : 'It should get in.';
        $('message').textContent =
            `Not yet: ${count} in the wrong place. Look at the yellow frame. ${explain(rule, monsters[i])} ${verdict}`;
        reveal(i);
        return;
    }
    win(`${invited.size} of ${monsters.length} monsters got in. Tap any monster to see why.`);
}

function win(text) {
    won = true;
    solved.add(hashFor(mode, levelIdx));
    showWorking(null);
    updateMonsters();
    renderLevels();
    $('message').textContent = `🎉 Correct! ${text}`;
    $('check').hidden = $('clear').hidden = $('undo').hidden = $('tray').hidden = true;
    $('next').hidden = false;
    $('next').textContent = levelIdx + 1 < levels().length ? 'Next level →' : 'Back to level 1';
    $('next').focus({ preventScroll: true });
}

function renderLevels() {
    for (const m of Object.keys(MODES)) {
        const tab = $(`tab-${m}`);
        tab.href = `#${hashFor(m, MODES[m].last)}`;
        if (m === mode) tab.setAttribute('aria-current', 'page');
        else tab.removeAttribute('aria-current');
    }
    let n = 0;
    $('levels').innerHTML = MODES[mode].chapters.map(c => `<div class="chapter"><span>${c.name}</span><div>${c.levels.map(() => {
        const i = n++;
        const isSolved = solved.has(hashFor(mode, i));
        return `<a href="#${hashFor(mode, i)}" class="${isSolved ? 'solved' : ''}"
            aria-label="Level ${i + 1}${isSolved ? ', solved' : ''}"
            ${i === levelIdx ? 'aria-current="page"' : ''}>${i + 1}</a>`;
    }).join('')}</div></div>`).join('');
    // On phones the levels are one scrolling row: keep the current one in view.
    const nav = $('levels');
    const current = nav.querySelector('[aria-current]');
    nav.scrollLeft += current.getBoundingClientRect().left - nav.getBoundingClientRect().left - nav.clientWidth / 2;
}

function loadFromHash() {
    const [, name, number] = /^#(level|rule)-(\d+)$/.exec(location.hash) ?? [];
    const newMode = name === 'rule' ? 'build' : 'catch';
    const exists = number >= 1 && number <= MODES[newMode].levels.length;
    loadLevel(newMode, exists ? number - 1 : 0);
}

$('check').addEventListener('click', check);
$('undo').addEventListener('click', () => {
    if (history.length) setDraft(history.pop());
});
$('tray').addEventListener('click', e => {
    const block = e.target.closest('[data-block]');
    if (block) tapBlock(block.dataset.block);
});
$('rule').addEventListener('click', e => {
    const part = e.target.closest('[data-path]');
    if (part) selectPart(part.dataset.path);
});
$('clear').addEventListener('click', () => {
    if (isBuild()) {
        if (draft !== null) changeDraft(null);
        return;
    }
    invited.clear();
    showWorking(null);
    updateMonsters();
    $('message').textContent = startMessage();
});
$('next').addEventListener('click', () => {
    location.hash = hashFor(mode, (levelIdx + 1) % levels().length);
    scrollTo(0, 0);
});
$('rule').addEventListener('keydown', e => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && isBuild() && !won && selected && getAt(draft, selected) !== null) {
        e.preventDefault();
        changeDraft(setAt(draft, selected, null));
    }
});
window.addEventListener('hashchange', loadFromHash);

loadFromHash();
