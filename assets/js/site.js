/* DigiBundle. Change the number here and every WhatsApp button follows. */
const WHATSAPP = '916260993724';
const KEY = 'digibundle.items';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const count = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;
const quote = (names) => `Hi DigiBundle, please send a quote for:\n${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}`;

$$('a[data-wa]').forEach((a) => {
  const text = new URL(a.href).searchParams.get('text') || '';
  a.href = waLink(text);
});

/* Saved bundle: { id: name }, kept in this browser only */
let bundle = {};
try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object' && !Array.isArray(v)) bundle = v; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bundle)); } catch {} render(); };

function render() {
  const ids = Object.keys(bundle);
  $$('[data-count]').forEach((e) => { e.textContent = ids.length; });
  const side = $('#bundle');
  if (!side) return;
  $$('[data-n]').forEach((e) => { e.textContent = count(ids.length); });
  $('[data-mine]').replaceChildren(...ids.map((id) => {
    const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
    s.textContent = bundle[id];
    b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', `Remove ${bundle[id]}`);
    b.onclick = () => { delete bundle[id]; save(); side.querySelector('button:not([hidden])')?.focus(); };
    li.append(s, b);
    return li;
  }));
  $('[data-empty]').hidden = ids.length > 0;
  $('[data-end]').hidden = ids.length === 0;
  $('[data-send]', side).href = waLink(quote(Object.values(bundle)));
  $$('.item').forEach((it) => {
    const on = it.dataset.id in bundle, b = $('[data-add]', it);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? 'Added' : 'Add';
  });
  showFloat();
}

/* Catalogue */
let sideVisible = false;
function showFloat() { const f = $('[data-float]'); if (f) f.hidden = sideVisible || !Object.keys(bundle).length; }
if ($('#bundle')) {
  $$('.item').forEach((it) => $('[data-add]', it).addEventListener('click', () => {
    const { id, name } = it.dataset;
    if (id in bundle) delete bundle[id]; else bundle[id] = name;
    save();
  }));
  $('[data-clear]').onclick = () => { bundle = {}; save(); };
  const q = $('#q'), radios = $$('input[name="f"]');
  const filter = () => {
    const cat = radios.find((r) => r.checked).value, word = q.value.trim().toLowerCase();
    let shown = 0;
    $$('.cat').forEach((s) => {
      let n = 0;
      $$('.item', s).forEach((it) => {
        const hit = (!cat || s.dataset.cat === cat) && (!word || `${it.textContent} ${s.dataset.cat}`.toLowerCase().includes(word));
        it.hidden = !hit; n += hit;
      });
      s.hidden = !n; shown += n;
    });
    $('[data-none]').hidden = shown > 0;
  };
  const fromHash = () => {
    const r = radios.find((x) => x.value && x.value === location.hash.slice(1));
    if (r) { r.checked = true; q.value = ''; filter(); scrollTo({ top: 0, behavior: 'instant' }); }
  };
  radios.forEach((r) => r.addEventListener('change', filter));
  q.addEventListener('input', filter);
  addEventListener('hashchange', fromHash);
  addEventListener('load', fromHash);
  filter(); fromHash();
  new IntersectionObserver(([e]) => { sideVisible = e.isIntersecting; showFloat(); }).observe($('#bundle'));
}
addEventListener('storage', (e) => { if (e.key === KEY) { try { bundle = JSON.parse(e.newValue) || {}; } catch {} render(); } });
render();

/* Home: suggested bundle */
const builder = $('[data-builder]');
if (builder) {
  const picked = () => $$('.picks.is-on input:checked', builder);
  const update = () => {
    const biz = $('input[name="biz"]:checked').value;
    $$('.picks', builder).forEach((p) => p.classList.toggle('is-on', p.dataset.panel === biz));
    const items = picked(), send = $('[data-send]', builder);
    $('[data-n]', builder).textContent = count(items.length);
    send.href = waLink(items.length ? quote(items.map((i) => i.dataset.name)) : 'Hi DigiBundle, I need help choosing.');
  };
  $$('input[name="biz"]').forEach((r) => r.addEventListener('change', update));
  builder.addEventListener('change', update);
  builder.addEventListener('submit', (e) => {
    e.preventDefault();
    picked().forEach((i) => { bundle[i.value] = i.dataset.name; });
    save();
    location.href = 'catalogue.html';
  });
  update();
}

/* Home: one order through every part */
const demo = $('[data-demo]');
if (demo) {
  let qty = 2;
  const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
  const draw = () => {
    const sub = qty * 4000, gst = sub * 18 / 100;
    const v = { qty, sub, subr: inr(sub), gst: inr(gst), tot: inr(sub + gst) };
    $$('[data-v]', demo).forEach((e) => { e.textContent = v[e.dataset.v]; });
    $('output', demo).textContent = qty;
    $('[data-d="-1"]', demo).disabled = qty <= 1;
    $('[data-d="1"]', demo).disabled = qty >= 20;
  };
  $$('[data-d]', demo).forEach((b) => b.addEventListener('click', () => { qty = Math.min(20, Math.max(1, qty + Number(b.dataset.d))); draw(); }));
  draw();
}

/* Contact form: opens WhatsApp with the message written */
const contact = $('[data-contact]');
contact?.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = $$('[required]', contact).filter((i) => {
    const empty = !i.value.trim();
    i.toggleAttribute('aria-invalid', empty);
    return empty;
  });
  $('.form__err', contact).textContent = bad.length ? 'Add your name and a few details first.' : '';
  if (bad.length) { bad[0].focus(); return; }
  const d = new FormData(contact);
  location.href = waLink(`Hi DigiBundle, I am ${d.get('name').trim()}.\nI need: ${d.get('type')}\n${d.get('msg').trim()}`);
});

/* Mobile menu closes after a choice */
const menu = $('.menu');
menu?.addEventListener('click', (e) => { if (e.target.closest('nav a')) menu.open = false; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu?.open) { menu.open = false; $('summary', menu).focus(); } });

/* Hero: five strands of characters tied into one bundle */
const field = $('.hero__field');
if (field) {
  const c = field.getContext('2d'), css = getComputedStyle(document.documentElement);
  const tone = ['--color-glyph-1', '--color-glyph-2', '--color-glyph-3', '--color-glyph-4', '--color-accent', '--color-accent-deep'].map((n) => css.getPropertyValue(n).trim());
  const RAMP = ' .:-=+*#%@', CW = 8, CH = 16;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, raf = 0, last = 0, seen = true, px = -999, py = -999;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  const size = () => {
    const r = field.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; field.width = W * d; field.height = H * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.font = '13px "JetBrains Mono", monospace'; c.textBaseline = 'middle';
  };
  const paint = (t) => {
    c.clearRect(0, 0, W, H);
    const wide = innerWidth > 960, x0 = wide ? W * 0.5 : 0, a = wide ? W * 0.6 : W * 0.3, b = wide ? W * 0.84 : W * 0.78;
    const buckets = tone.map(() => []);
    for (let x = x0; x < W; x += CW) {
      const p = Math.min(1, Math.max(0, (x - a) / (b - a))), e = p * p * (3 - 2 * p);
      const ys = [0.14, 0.32, 0.5, 0.68, 0.86].map((f, i) => {
        const from = f * H, to = H / 2 + Math.sin(x / 46 - t * 0.9 + i * 1.257) * 22;
        return from + (to - from) * e + Math.sin(x / 90 + i * 2 + t * 0.5) * 5 * (1 - e);
      });
      const fade = Math.min(1, (x - x0) / 90);
      for (let y = CH / 2; y < H; y += CH) {
        let v = 0;
        for (let i = 0; i < 5; i++) { const d = (y - ys[i]) / (wide ? 19 : 13); v = Math.max(v, Math.exp(-d * d)); }
        if (v < 0.04) continue;
        const lens = Math.exp(-((x - px) ** 2 + (y - py) ** 2) / 9000);
        v = v * (0.45 + 0.75 * noise(x / 34 - t * 1.6, y / 22)) * fade + lens * v * 0.4;
        const g = Math.min(9, Math.floor(v * 10));
        if (g < 1) continue;
        buckets[Math.min(5, Math.floor(v * 6.2))].push(RAMP[g], x, y);
      }
    }
    buckets.forEach((q, k) => { c.fillStyle = tone[k]; for (let i = 0; i < q.length; i += 3) c.fillText(q[i], q[i + 1], q[i + 2]); });
  };
  const loop = (ms) => { raf = 0; if (ms - last > 33) { last = ms; paint(ms / 1000); } run(); };
  const run = () => { if (!raf && seen && !document.hidden && !still.matches) raf = requestAnimationFrame(loop); };
  const reset = () => { size(); paint(2); run(); };
  new ResizeObserver(reset).observe(field);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { cancelAnimationFrame(raf); raf = 0; } else run(); }).observe(field);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', reset);
  document.fonts?.load('13px "JetBrains Mono"').then(reset);
  field.parentElement.addEventListener('pointermove', (e) => { const r = field.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
  field.parentElement.addEventListener('pointerleave', () => { px = py = -999; });
}
