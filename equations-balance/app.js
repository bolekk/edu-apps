'use strict';

// ── State ───────────────────────────────────────────────────────────────────

const state = {
  level: 'add',
  original: null,
  equation: null,
  history: [],
  stall: 0,
};

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const DOM = {
  scale: document.querySelector('.scale'),
  leftPlate: document.getElementById('leftPlate'),
  rightPlate: document.getElementById('rightPlate'),
  moveAnim: document.getElementById('moveAnim'),
  beam: document.getElementById('beam'),
  statusLive: document.getElementById('statusLive'),
  goalChip: document.getElementById('goalChip'),
  stepCount: document.getElementById('stepCount'),
  historyList: document.getElementById('historyList'),
  hintBtn: document.getElementById('hintBtn'),
  newBtn: document.getElementById('newBtn'),
  nextBtn: document.getElementById('nextBtn'),
  levelSelect: document.getElementById('levelSelect'),
  moveBuilder: document.getElementById('moveBuilder'),
  movePreview: document.getElementById('movePreview'),
  opSelect: document.getElementById('opSelect'),
  operandInput: document.getElementById('operandInput'),
  applyBtn: document.getElementById('applyBtn'),
  successPanel: document.getElementById('successPanel'),
  successTitle: document.getElementById('successTitle'),
  successSub: document.getElementById('successSub'),
  successCheck: document.getElementById('successCheck'),
};

let celebrateTimer = null;
let animTimer = null;
let shakeTimer = null;

// ── Math: equations, moves and generation ───────────────────────────────────

// Moves may not grow any number in the equation past this.
const MAX_NUMBER = 999;
// Cancelling a term can still add two such numbers together (999 − −999), so
// typed numbers go up to twice that. This way every hint can be entered.
const MAX_OPERAND = 2 * MAX_NUMBER;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeEq(leftX, leftC, rightX, rightC) {
  return { left: { x: leftX, c: leftC }, right: { x: rightX, c: rightC } };
}

function cloneEq(eq) {
  return {
    left: { x: eq.left.x, c: eq.left.c },
    right: { x: eq.right.x, c: eq.right.c },
  };
}

function norm(n) {
  return n === 0 ? 0 : n;
}

function applyBoth(eq, dx, dc) {
  return {
    left: { x: norm(eq.left.x + dx), c: norm(eq.left.c + dc) },
    right: { x: norm(eq.right.x + dx), c: norm(eq.right.c + dc) },
  };
}

function scaleBoth(eq, k) {
  return {
    left: { x: norm(eq.left.x * k), c: norm(eq.left.c * k) },
    right: { x: norm(eq.right.x * k), c: norm(eq.right.c * k) },
  };
}

function divideBoth(eq, k) {
  return {
    left: { x: norm(eq.left.x / k), c: norm(eq.left.c / k) },
    right: { x: norm(eq.right.x / k), c: norm(eq.right.c / k) },
  };
}

function canDivide(eq, k) {
  return Number.isInteger(k) && k !== 0
    && eq.left.x % k === 0
    && eq.left.c % k === 0
    && eq.right.x % k === 0
    && eq.right.c % k === 0;
}

function nextEquation(eq, move) {
  if (move.type === 'add') return applyBoth(eq, move.dx, move.dc);
  return move.mode === 'divide' ? divideBoth(eq, move.k) : scaleBoth(eq, move.k);
}

function eqNumbers(eq) {
  return [eq.left.x, eq.left.c, eq.right.x, eq.right.c];
}

function growsTooBig(eq, move) {
  const before = eqNumbers(eq);
  const after = eqNumbers(nextEquation(eq, move));
  const cancelsTerm = move.type === 'add' && after.some((n, i) => n === 0 && before[i] !== 0);
  if (cancelsTerm) return false;

  const biggest = Math.max(...after.map(Math.abs));
  return biggest > MAX_NUMBER && biggest > Math.max(...before.map(Math.abs));
}

function expectedSolution(eq) {
  const denom = eq.left.x - eq.right.x;
  if (denom === 0) return null;
  return (eq.right.c - eq.left.c) / denom;
}

function isSolved(eq) {
  return (eq.left.x === 1 && eq.left.c === 0 && eq.right.x === 0)
    || (eq.right.x === 1 && eq.right.c === 0 && eq.left.x === 0);
}

function solutionValue(eq) {
  if (eq.left.x === 1 && eq.left.c === 0 && eq.right.x === 0) return eq.right.c;
  if (eq.right.x === 1 && eq.right.c === 0 && eq.left.x === 0) return eq.left.c;
  return null;
}

function eqKey(eq) {
  return eq.left.x + ',' + eq.left.c + '|' + eq.right.x + ',' + eq.right.c;
}

function goalDistance(eq) {
  if (eq.left.x === 0 && eq.right.x === 0) return 0;
  let d = 0;
  if (eq.left.x !== 0 && eq.right.x !== 0) d += 1;
  const xs = eq.left.x !== 0 ? eq.left : eq.right;
  if (xs.c !== 0) d += 1;
  if (xs.x !== 1) d += 1;
  return d;
}

function fmtSigned(n) {
  return n < 0 ? '−' + Math.abs(n) : String(n);
}

function xText(coef) {
  if (coef === 1) return 'x';
  if (coef === -1) return '−x';
  return (coef < 0 ? '−' : '') + Math.abs(coef) + 'x';
}

function constText(value, withSign) {
  if (withSign) return value < 0 ? '− ' + Math.abs(value) : '+ ' + value;
  return value < 0 ? '−' + Math.abs(value) : String(value);
}

function sideText(side) {
  const hasX = side.x !== 0;
  const parts = [];
  if (hasX) parts.push(xText(side.x));
  if (side.c !== 0 || !hasX) parts.push(constText(side.c, hasX));
  return parts.join(' ');
}

function equationText(eq) {
  return sideText(eq.left) + ' = ' + sideText(eq.right);
}

function addMove(dx, dc) {
  const isX = dx !== 0;
  const amount = isX ? dx : dc;
  const abs = Math.abs(amount);
  const noun = isX ? (abs === 1 ? 'x' : abs + 'x') : String(abs);
  const positive = amount > 0;
  return {
    type: 'add',
    dx,
    dc,
    short: (positive ? '+ ' : '− ') + noun,
    long: (positive ? 'Add ' : 'Subtract ') + noun + (positive ? ' to' : ' from') + ' both sides',
  };
}

function scaleMove(k, mode) {
  if (mode === 'divide') {
    return {
      type: 'scale',
      mode: 'divide',
      k,
      needsDivisible: true,
      short: '÷ ' + fmtSigned(k),
      long: 'Divide both sides by ' + fmtSigned(k),
    };
  }
  return {
    type: 'scale',
    mode: 'multiply',
    k,
    needsDivisible: false,
    short: '× ' + fmtSigned(k),
    long: 'Multiply both sides by ' + fmtSigned(k),
  };
}

function nextMove(eq) {
  if (isSolved(eq)) return null;
  const left = eq.left;
  const right = eq.right;

  if (left.x !== 0 && right.x !== 0) {
    let sideKey;
    if (left.x > 0 && right.x > 0) {
      sideKey = left.x <= right.x ? 'left' : 'right';
    } else if (left.x < 0 && right.x < 0) {
      sideKey = left.x <= right.x ? 'left' : 'right';
    } else {
      sideKey = left.x < 0 ? 'left' : 'right';
    }
    const coef = sideKey === 'left' ? left.x : right.x;
    return { side: sideKey, term: 'x', move: addMove(-coef, 0) };
  }

  const sideKey = left.x !== 0 ? 'left' : 'right';
  const side = eq[sideKey];

  if (side.c !== 0) {
    return { side: sideKey, term: 'const', move: addMove(0, -side.c) };
  }
  if (side.x !== 1) {
    const move = side.x === -1
      ? scaleMove(-1, 'multiply')
      : scaleMove(side.x, 'divide');
    return { side: sideKey, term: 'x', move };
  }
  return null;
}

function generateAdd() {
  const s = randInt(1, 12);
  if (s > 1 && Math.random() < 0.5) {
    const b = randInt(1, Math.min(9, s - 1));
    return makeEq(1, -b, 0, s - b); // x − b = s − b
  }
  const b = randInt(1, 12);
  return makeEq(1, b, 0, s + b); // x + b = s + b
}

function generateMul() {
  const a = randInt(2, 9);
  const s = randInt(1, 12);
  return makeEq(a, 0, 0, a * s); // ax = a·s
}

function generateTwo() {
  const a = randInt(2, 6);
  const s = randInt(1, 12);
  if (Math.random() < 0.6) {
    const b = randInt(1, 15);
    return makeEq(a, b, 0, a * s + b); // ax + b = a·s + b
  }
  const b = randInt(1, Math.min(15, a * s - 1));
  return makeEq(a, -b, 0, a * s - b); // ax − b = a·s − b
}

function generateBoth() {
  const s = randInt(1, 9);
  const a = randInt(3, 7);
  const cCoef = randInt(1, a - 1);
  const b = randInt(1, 12);
  const d = (a - cCoef) * s + b;
  const eq = makeEq(a, b, cCoef, d);
  return Math.random() < 0.5 ? eq : makeEq(cCoef, d, a, b);
}

function generateNeg() {
  const s = randInt(1, 9) * (Math.random() < 0.5 ? -1 : 1);
  const kind = randInt(0, 3);

  if (kind === 0) {
    const b = randInt(3, 15);
    return makeEq(1, b, 0, b - Math.abs(s)); // x + b = b − |s|, so x is negative
  }
  if (kind === 1) {
    const a = randInt(2, 6);
    const b = randInt(1, 15);
    return makeEq(a, -b, 0, a * s - b); // ax − b = a·s − b
  }
  if (kind === 2) {
    const a = randInt(2, 6);
    return makeEq(-a, 0, 0, -a * s); // −ax = −a·s
  }
  const a = randInt(2, 6);
  const b = randInt(1, 12);
  return makeEq(-a, b, 0, -a * s + b); // −ax + b = −a·s + b
}

function generateEquation(level) {
  switch (level) {
    case 'add': return generateAdd();
    case 'mul': return generateMul();
    case 'two': return generateTwo();
    case 'both': return generateBoth();
    case 'neg': return generateNeg();
    case 'mixed': {
      const kinds = ['add', 'mul', 'two', 'both', 'neg'];
      return generateEquation(kinds[randInt(0, kinds.length - 1)]);
    }
    default: return generateTwo();
  }
}

// ── UI: formatting and rendering ────────────────────────────────────────────

function spanEl(className, text) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

function xHTML(coef) {
  const sign = coef < 0 ? '−' : '';
  const abs = Math.abs(coef);
  const num = abs === 1 ? '' : abs;
  return sign + num + '<i class="var">x</i>';
}

function constHTML(value, withSign) {
  if (withSign) {
    return value < 0 ? '− ' + Math.abs(value) : '+ ' + value;
  }
  return value < 0 ? '−' + Math.abs(value) : String(value);
}

function sideHTML(side) {
  const hasX = side.x !== 0;
  const parts = [];
  if (hasX) parts.push(xHTML(side.x));
  if (side.c !== 0 || !hasX) parts.push(constHTML(side.c, hasX));
  return parts.join(' ');
}

function equationHTML(eq) {
  return sideHTML(eq.left) + ' = ' + sideHTML(eq.right);
}

function sideSpeech(side) {
  const hasX = side.x !== 0;
  const parts = [];
  if (hasX) {
    const abs = Math.abs(side.x);
    const coef = abs === 1 ? '' : abs + ' ';
    parts.push((side.x < 0 ? 'negative ' : '') + coef + 'x');
  }
  if (side.c !== 0) {
    const sign = hasX
      ? (side.c < 0 ? 'minus ' : 'plus ')
      : (side.c < 0 ? 'negative ' : '');
    parts.push(sign + Math.abs(side.c));
  }
  return parts.length ? parts.join(' ') : 'zero';
}

function equationSpeech(eq) {
  return sideSpeech(eq.left) + ' equals ' + sideSpeech(eq.right);
}

function currentEq() {
  return state.equation;
}

function makeStaticTerm(text, extraClass) {
  const el = document.createElement('span');
  el.className = 'term' + (extraClass ? ' ' + extraClass : '');
  el.textContent = text;
  return el;
}

function makeXTerm(side, sideKey) {
  const el = document.createElement('span');
  el.className = 'term term-x';

  if (side.x < 0) el.appendChild(spanEl('sign', '−'));
  const abs = Math.abs(side.x);
  if (abs !== 1) el.appendChild(spanEl('num', String(abs)));
  el.appendChild(spanEl('var', 'x'));
  return el;
}

function makeConstTerm(side, sideKey, hasX) {
  const el = document.createElement('span');
  el.className = 'term term-const';

  if (hasX) {
    el.appendChild(spanEl('sign', side.c < 0 ? '−' : '+'));
  } else if (side.c < 0) {
    el.appendChild(spanEl('sign', '−'));
  }
  el.appendChild(spanEl('num', String(Math.abs(side.c))));
  return el;
}

function renderSide(plate, side, sideKey, solved) {
  plate.replaceChildren();
  plate.classList.toggle('solved', solved);

  const hasX = side.x !== 0;
  const hasC = side.c !== 0 || !hasX;

  if (!hasX && side.c === 0) {
    plate.appendChild(makeStaticTerm('0', 'term-zero'));
    return;
  }

  if (hasX) {
    plate.appendChild(makeXTerm(side, sideKey));
  }
  if (hasC) {
    plate.appendChild(makeConstTerm(side, sideKey, hasX));
  }
}

function renderHistory() {
  DOM.historyList.replaceChildren();

  state.history.forEach((entry, i) => {
    const li = document.createElement('li');
    li.className = 'history-step';
    if (i === state.history.length - 1) li.classList.add('latest');
    li.title = entry.move ? entry.move.long : 'Starting equation';
    li.setAttribute(
      'aria-label',
      'Step ' + i + ': ' + equationSpeech(entry.eq) +
      (entry.move ? '. ' + entry.move.long + '.' : '. Start.')
    );

    const eqSpan = document.createElement('span');
    eqSpan.className = 'step-eq';
    eqSpan.innerHTML = equationHTML(entry.eq);

    const moveSpan = document.createElement('span');
    moveSpan.className = 'step-move';
    moveSpan.textContent = entry.move ? entry.move.short : 'start';

    li.append(eqSpan, moveSpan);
    DOM.historyList.appendChild(li);
  });

  DOM.historyList.scrollTop = DOM.historyList.scrollHeight;
}

function renderControls(solved) {
  DOM.hintBtn.disabled = solved;

  DOM.goalChip.textContent = solved ? 'Solved — x is alone' : 'Goal: get x by itself';
  DOM.goalChip.classList.toggle('solved', solved);

  const moves = Math.max(0, state.history.length - 1);
  DOM.stepCount.textContent = moves === 1 ? '1 move' : moves + ' moves';
  DOM.opSelect.disabled = solved;
  DOM.operandInput.disabled = solved;
  DOM.applyBtn.disabled = solved;
  DOM.moveBuilder.hidden = solved;
}

function sideWithValue(side, value) {
  const hasX = side.x !== 0;
  const parts = [];

  if (hasX) {
    if (side.x === 1) {
      parts.push(fmtSigned(value));
    } else if (side.x === -1) {
      parts.push(value < 0 ? '−(' + fmtSigned(value) + ')' : '−' + fmtSigned(value));
    } else {
      parts.push(fmtSigned(side.x) + '(' + fmtSigned(value) + ')');
    }
  }
  if (side.c !== 0) {
    parts.push(hasX
      ? (side.c < 0 ? '− ' : '+ ') + Math.abs(side.c)
      : fmtSigned(side.c));
  }
  return parts.length ? parts.join(' ') : '0';
}

function checkText(original, value) {
  const left = original.left.x * value + original.left.c;
  const right = original.right.x * value + original.right.c;
  return sideWithValue(original.left, value) + ' = ' + fmtSigned(left) +
    ' and ' + sideWithValue(original.right, value) + ' = ' + fmtSigned(right) + ' ✓';
}

function renderSuccess(eq, solved) {
  if (!solved) {
    DOM.successPanel.hidden = true;
    return;
  }

  const value = solutionValue(eq);
  const steps = Math.max(1, state.history.length - 1);
  DOM.successTitle.textContent = 'x = ' + fmtSigned(value);
  DOM.successSub.textContent = steps === 1
    ? 'Solved in 1 step.'
    : 'Solved in ' + steps + ' steps.';
  DOM.successCheck.textContent = 'Check: ' + checkText(state.original, value);
  DOM.successPanel.hidden = false;
}

function render() {
  const eq = currentEq();
  const solved = isSolved(eq);

  renderSide(DOM.leftPlate, eq.left, 'left', solved);
  renderSide(DOM.rightPlate, eq.right, 'right', solved);
  renderHistory();
  renderControls(solved);
  renderSuccess(eq, solved);
}

// ── UI: preview, animation and focus ────────────────────────────────────────

function announce(text) {
  if (text) DOM.statusLive.textContent = text;
}

function setPreviewMessage(text, kind) {
  DOM.movePreview.textContent = text;
  DOM.movePreview.classList.remove('valid', 'invalid', 'hint', 'result', 'warn');
  if (kind) DOM.movePreview.classList.add(kind);
}

function shakeBuilder() {
  if (prefersReducedMotion.matches) return;
  DOM.moveBuilder.classList.remove('shake');
  void DOM.moveBuilder.offsetWidth;
  DOM.moveBuilder.classList.add('shake');
  clearTimeout(shakeTimer);
  shakeTimer = setTimeout(() => DOM.moveBuilder.classList.remove('shake'), 400);
}

function stopMoveAnimation() {
  clearTimeout(animTimer);
  if (DOM.moveAnim) DOM.moveAnim.replaceChildren();

  [DOM.leftPlate, DOM.rightPlate, DOM.beam].forEach(el => {
    if (el && typeof el.getAnimations === 'function') {
      el.getAnimations().forEach(animation => animation.cancel());
    }
  });
}

function animateMove(move) {
  if (prefersReducedMotion.matches) return;
  if (!DOM.moveAnim || !DOM.scale) return;
  if (typeof Element.prototype.animate !== 'function') return;

  stopMoveAnimation();

  const scaleRect = DOM.scale.getBoundingClientRect();
  const leftRect = DOM.leftPlate.getBoundingClientRect();
  const rightRect = DOM.rightPlate.getBoundingClientRect();
  if (!scaleRect.width || !leftRect.width || !rightRect.width) return;

  const centerX = (leftRect.right + rightRect.left) / 2 - scaleRect.left;
  const plateTop = leftRect.top - scaleRect.top;
  const startY = plateTop + 12;
  const endY = plateTop + 16;
  const leftX = leftRect.left + leftRect.width / 2 - scaleRect.left;
  const rightX = rightRect.left + rightRect.width / 2 - scaleRect.left;

  const start = 'translate(' + centerX + 'px, ' + startY + 'px) translate(-50%, -50%) scale(.82)';
  const endLeft = 'translate(' + leftX + 'px, ' + endY + 'px) translate(-50%, -50%) scale(1)';
  const endRight = 'translate(' + rightX + 'px, ' + endY + 'px) translate(-50%, -50%) scale(1)';

  const makeBadge = () => {
    const badge = document.createElement('div');
    badge.className = 'float-move';
    badge.textContent = move.short;
    DOM.moveAnim.appendChild(badge);
    return badge;
  };

  const label = document.createElement('div');
  label.className = 'float-label';
  label.textContent = 'both sides';
  DOM.moveAnim.appendChild(label);

  const duration = 900;
  const easing = 'cubic-bezier(.2,.8,.2,1)';

  label.animate([
    { transform: 'translate(' + centerX + 'px, ' + (startY - 22) + 'px) translate(-50%, -50%)', opacity: 0 },
    { opacity: 1, offset: 0.15 },
    { opacity: 1, offset: 0.55 },
    { transform: 'translate(' + centerX + 'px, ' + (startY - 40) + 'px) translate(-50%, -50%)', opacity: 0 },
  ], { duration, easing, fill: 'forwards' });

  [endLeft, endRight].forEach(end => {
    makeBadge().animate([
      { transform: start, opacity: 0 },
      { transform: start, opacity: 1, offset: 0.15 },
      { transform: end, opacity: 1, offset: 0.75 },
      { transform: end, opacity: 1, offset: 0.85 },
      { transform: end, opacity: 0 },
    ], { duration, easing, fill: 'forwards' });
  });

  [DOM.leftPlate, DOM.rightPlate].forEach(plate => {
    plate.animate([
      { transform: 'scale(1)', boxShadow: '0 10px 30px -22px rgba(0,0,0,.9)' },
      { transform: 'scale(1.025)', boxShadow: '0 0 28px rgba(56,189,248,.35)' },
      { transform: 'scale(1)', boxShadow: '0 10px 30px -22px rgba(0,0,0,.9)' },
    ], { duration: 420, delay: 520, easing: 'ease-out' });
  });

  DOM.beam.animate([
    { transform: 'rotate(0deg)' },
    { transform: 'rotate(.6deg)' },
    { transform: 'rotate(-.4deg)' },
    { transform: 'rotate(0deg)' },
  ], { duration: 520, delay: 480, easing: 'ease-in-out' });

  animTimer = setTimeout(() => {
    DOM.moveAnim.replaceChildren();
  }, 1150);
}

function celebrate() {
  clearTimeout(celebrateTimer);
  DOM.successPanel.classList.remove('celebrate');
  void DOM.successPanel.offsetWidth;
  DOM.successPanel.classList.add('celebrate');
  celebrateTimer = setTimeout(() => DOM.successPanel.classList.remove('celebrate'), 900);
}

function parseOperand(raw) {
  const text = raw
    .trim()
    .replace(/[−–]/g, '-')
    .replace(/\*/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();

  if (!text) {
    return { error: 'Type a number or term like 5, −3, x, or 2x.' };
  }

  const match = /^([+-]?)(\d*)(x?)$/.exec(text);
  if (!match) {
    return { error: 'Use a whole number or term like 5, −3, x, or 2x.' };
  }

  const sign = match[1] === '-' ? -1 : 1;
  const digits = match[2];
  const hasX = match[3] === 'x';

  if (!digits && !hasX) {
    return { error: 'Use a whole number or term like 5, −3, x, or 2x.' };
  }

  const magnitude = digits ? Number(digits) : 1;
  if (magnitude > MAX_OPERAND) {
    return { error: 'That number is too big. Try a smaller one.' };
  }

  if (hasX) {
    return { kind: 'x', coef: sign * magnitude };
  }
  return { kind: 'const', value: sign * magnitude };
}

function checkSize(eq, move) {
  if (growsTooBig(eq, move)) {
    return { error: 'That would make the numbers too big. Try a different move.' };
  }
  return { move };
}

function buildMove() {
  const eq = currentEq();
  if (isSolved(eq)) return { error: 'This equation is already solved.' };

  const parsed = parseOperand(DOM.operandInput.value);
  if (parsed.error) return parsed;

  const op = DOM.opSelect.value;

  if (op === 'add' || op === 'sub') {
    const sign = op === 'add' ? 1 : -1;

    if (parsed.kind === 'x') {
      const coef = sign * parsed.coef;
      if (coef === 0) return { error: 'That wouldn’t change anything.' };
      return checkSize(eq, addMove(coef, 0));
    }

    const value = sign * parsed.value;
    if (value === 0) return { error: 'That wouldn’t change anything.' };
    return checkSize(eq, addMove(0, value));
  }

  if (parsed.kind === 'x') {
    return { error: 'Multiply and divide need a number, not x.' };
  }

  const n = parsed.value;
  if (n === 0) return { error: 'You can’t multiply or divide by zero.' };

  if (op === 'mul') {
    if (n === 1) return { error: 'Multiplying by 1 wouldn’t change anything.' };
    return checkSize(eq, scaleMove(n, 'multiply'));
  }

  if (n === 1) return { error: 'Dividing by 1 wouldn’t change anything.' };
  if (!canDivide(eq, n)) {
    return { error: 'That wouldn’t divide every term evenly. Try another number.' };
  }
  return checkSize(eq, scaleMove(n, 'divide'));
}

function updatePreview() {
  const eq = currentEq();
  if (!eq) return;

  if (isSolved(eq)) {
    setPreviewMessage('Solved — x is alone.');
    return;
  }

  if (!DOM.operandInput.value.trim()) {
    setPreviewMessage('Type a number or term, like 5, x, or 2x.');
    return;
  }

  const built = buildMove();
  if (built.error) {
    setPreviewMessage(built.error, 'invalid');
  } else {
    setPreviewMessage(built.move.long + '.', 'valid');
  }
}

function focusOperand() {
  if (isSolved(currentEq())) return;
  DOM.operandInput.focus({ preventScroll: true });
  DOM.operandInput.select();
}

function applyFromBuilder() {
  if (isSolved(currentEq())) return;

  const built = buildMove();
  if (built.error) {
    setPreviewMessage(built.error, 'invalid');
    announce(built.error);
    shakeBuilder();
    focusOperand();
    return;
  }

  const result = applyMove(built.move);
  if (!result || result.error) {
    const message = result && result.error ? result.error : 'That move didn’t work.';
    setPreviewMessage(message, 'invalid');
    announce(message);
    shakeBuilder();
    focusOperand();
    return;
  }

  DOM.operandInput.value = '';

  if (result.solved) {
    announce('Solved. x = ' + fmtSigned(solutionValue(currentEq())) + '.');
    DOM.nextBtn.focus({ preventScroll: true });
    return;
  }

  if (result.cycled) {
    setPreviewMessage('Back to an earlier equation. Try a different move.', 'warn');
    announce('You are back to an earlier equation. Try a different move.');
  } else if (result.stalled) {
    setPreviewMessage('That didn’t get x any closer. Try a different move.', 'warn');
    announce('That did not get x any closer. Try a different move.');
  } else {
    setPreviewMessage('Now ' + equationText(currentEq()) + '.', 'result');
    announce(built.move.long + '. Now ' + equationText(currentEq()) + '.');
  }

  focusOperand();
}

// ── UI: game flow ───────────────────────────────────────────────────────────

function startEquation(focus) {
  let eq = generateEquation(state.level);
  let guard = 0;

  while (guard < 80) {
    const solution = expectedSolution(eq);
    if (!isSolved(eq) && Number.isInteger(solution)) break;
    eq = generateEquation(state.level);
    guard += 1;
  }
  if (guard >= 80) eq = makeEq(2, 3, 0, 11); // fallback: 2x + 3 = 11, x = 4

  state.original = cloneEq(eq);
  state.equation = cloneEq(eq);
  state.history = [{ eq: cloneEq(eq), move: null }];
  state.stall = 0;
  stopMoveAnimation();
  clearTimeout(celebrateTimer);
  DOM.successPanel.hidden = true;
  DOM.successPanel.classList.remove('celebrate');

  DOM.operandInput.value = '';
  DOM.opSelect.value = 'add';
  render();
  updatePreview();
  announce('New equation: ' + equationText(eq) + '.');

  if (focus) focusOperand();
}

function applyMove(move) {
  if (!move) return { error: 'That move didn’t work.' };

  if (move.error) return { error: move.error };

  const eq = currentEq();

  if (move.needsDivisible && !canDivide(eq, move.k)) {
    return { error: 'That won’t divide evenly. Try a different move.' };
  }

  const next = nextEquation(eq, move);

  if (eqKey(next) === eqKey(eq)) {
    return { error: 'That doesn’t change the equation. Try a different move.' };
  }

  const cycled = state.history
    .some(entry => eqKey(entry.eq) === eqKey(next));

  const progress = goalDistance(next) < goalDistance(eq);
  state.stall = progress ? 0 : state.stall + 1;

  state.history.push({ eq: next, move });
  state.equation = next;

  render();
  animateMove(move);

  const solved = isSolved(next);
  if (solved) celebrate();

  return { ok: true, cycled, stalled: state.stall >= 2, solved, next };
}

function showHint() {
  const eq = currentEq();
  if (isSolved(eq)) return;

  const hint = nextMove(eq);
  if (!hint) {
    setPreviewMessage('Try removing a term or dividing both sides.', 'hint');
    announce('Try removing a term or dividing both sides.');
    focusOperand();
    return;
  }

  const sentence = hint.move.long.charAt(0).toLowerCase() + hint.move.long.slice(1);
  setPreviewMessage('Try: ' + sentence + '.', 'hint');
  announce('Hint. Try: ' + sentence + '.');
  focusOperand();
}

// ── Wire up ─────────────────────────────────────────────────────────────────

DOM.levelSelect.addEventListener('change', () => {
  state.level = DOM.levelSelect.value;
  startEquation(true);
});

DOM.hintBtn.addEventListener('click', showHint);
DOM.newBtn.addEventListener('click', () => startEquation(true));
DOM.nextBtn.addEventListener('click', () => startEquation(true));
DOM.opSelect.addEventListener('change', updatePreview);
DOM.operandInput.addEventListener('input', updatePreview);
DOM.operandInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    applyFromBuilder();
  }
});
DOM.applyBtn.addEventListener('click', applyFromBuilder);

function init() {
  state.level = DOM.levelSelect.value;
  startEquation(false);
}

init();
