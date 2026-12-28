'use strict';
const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
const canvas = $('#fx'), ctx = canvas.getContext('2d');
const colors = ['#f7a8c0', '#c94f7c', '#d9929c', '#f3c6b4', '#fff', '#e8b86d'];
let parts = [], W, H, fireTimer, frame;

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * d; canvas.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}

function add(type, x, y, vx, vy, life = Infinity) {
  if (calm || parts.length > 600) return;
  parts.push({ type, x, y, vx, vy, life, r: 2 + Math.random() * 5, a: Math.random() * 7,
    c: colors[Math.random() * colors.length | 0] });
}

function burst(x, y, n, speed, type = 'dot') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = Math.random() * speed;
    add(type, x, y, Math.cos(a) * s, Math.sin(a) * s - 1, 70 + Math.random() * 70);
  }
}

function draw(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.globalAlpha = Math.min(1, p.life / 40) * .85;
  ctx.fillStyle = p.c;
  if (p.type === 'heart') {
    ctx.font = `${p.r * 3}px serif`;
    ctx.fillStyle = '#d4487a';
    ctx.fillText('♥', 0, 0);
  } else {
    ctx.rotate(p.a);
    ctx.beginPath();
    if (p.type === 'petal') ctx.ellipse(0, 0, p.r * 1.6, p.r, 0, 0, 7);
    else if (p.type === 'confetti') ctx.rect(-p.r, -p.r / 2, p.r * 2, p.r);
    else ctx.arc(0, 0, p.r * .6, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

function loop() {
  ctx.clearRect(0, 0, W, H);
  parts = parts.filter(p => {
    p.x += p.vx; p.y += p.vy; p.a += .02; p.life--;
    if (p.life === Infinity) {
      p.x += Math.sin(p.a) * .4;
      if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
      if (p.y < -30) { p.y = H + 10; p.x = Math.random() * W; }
    } else { p.vy += .04; p.vx *= .99; }
    draw(p);
    return p.life > 0;
  });
  frame = requestAnimationFrame(loop);
}

function ambient(id) {
  parts = parts.filter(p => p.life !== Infinity);
  const soft = id === 'memory';
  for (let i = 0; i < (W < 600 ? 28 : 50); i++) {
    const type = soft ? (i % 4 ? 'dot' : 'heart') : (i % 6 === 0 ? 'heart' : i % 2 ? 'petal' : 'dot');
    add(type, Math.random() * W, Math.random() * H, Math.random() * .4 - .2,
      soft ? -.25 - Math.random() * .3 : .3 + Math.random() * .7);
  }
}

function firework() {
  burst(W * (.15 + Math.random() * .7), H * (.1 + Math.random() * .35), 60, 5);
}

async function go(id) {
  const old = $('.scene:not([hidden])'), next = $('#' + id);
  clearInterval(fireTimer);
  old.classList.remove('on');
  await wait(900);
  old.hidden = true;
  next.hidden = false;
  scrollTo(0, 0);
  next.offsetHeight; // restart transition
  next.classList.add('on');
  const heading = next.querySelector('h2');
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  ambient(id);
  if (id === 'party' || id === 'finale') {
    if (id === 'party') { burst(W / 2, H / 2, 180, 10, 'confetti'); firework(); }
    fireTimer = setInterval(() => !document.hidden && firework(), id === 'party' ? 1600 : 3000);
  }
}

$('#openGift').addEventListener('click', async e => {
  e.currentTarget.disabled = true;
  const gift = $('.gift');
  gift.classList.add('open');
  await wait(1200);
  const box = gift.getBoundingClientRect();
  $('#flash').classList.add('on');
  burst(box.left + box.width / 2, box.top + 60, 300, 11);
  await wait(900);
  go('party');
});

const reader = new IntersectionObserver(entries => {
  entries.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.transitionDelay = `${i * 1.4}s`;
    e.target.classList.add('in');
    reader.unobserve(e.target);
  });
}, { threshold: .15 });

$('#openLetter').addEventListener('click', async e => {
  e.currentTarget.disabled = true;
  $('#env').classList.add('open');
  await wait(2000);
  $('#env').hidden = true;
  $('#paper').hidden = false;
  $('#paper').focus({ preventScroll: true });
  document.querySelectorAll('#paper p, .end').forEach(el => reader.observe(el));
});

// keyboard focus on a not-yet-revealed button shows it at once
$('.end').addEventListener('focusin', e => {
  e.currentTarget.style.transitionDelay = '0s';
  e.currentTarget.classList.add('in');
});

document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
  b.disabled = true;
  go(b.dataset.go);
}));

function parallax(x, y) {
  if (calm) return;
  $('.glow').style.setProperty('--x', x + 'px');
  $('.glow').style.setProperty('--y', y + 'px');
}
addEventListener('pointermove', e => parallax((e.clientX / W - .5) * 40, (e.clientY / H - .5) * 40));
addEventListener('scroll', () => parallax(0, Math.max(-60, -scrollY * .1)), { passive: true });
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(frame);
  if (!document.hidden && !calm) loop();
});

resize();
ambient('intro');
if (!calm) loop();
setTimeout(() => {
  $('#loader').classList.add('done');
  $('#intro').classList.add('on');
}, 700);
