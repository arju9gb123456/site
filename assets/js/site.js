/* DigiBundle. Change the number here and every WhatsApp button follows. */
const WHATSAPP = '916260993724';
const EMAIL = 'digibunle@gmail.com';
const KEY = 'digibundle.v2';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const count = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const total = (list) => list.reduce((t, i) => t + i.price, 0);
const quote = (list) => `Hi DigiBundle, please send a quote for:\n${list.map((x, i) => `${i + 1}. ${x.name}, ${inr(x.price)}`).join('\n')}\nEstimated total: ${inr(total(list))}`;

$$('a[data-wa]').forEach((a) => {
  const text = new URL(a.href).searchParams.get('text') || '';
  a.href = waLink(text);
});

/* Saved bundle: { id: { name, price } }, kept in this browser only */
let bundle = {};
try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v === 'object' && !Array.isArray(v)) bundle = v; } catch {}
let sideVisible = false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bundle)); } catch {} render(); };

function render() {
  const ids = Object.keys(bundle);
  $$('[data-count]').forEach((e) => { e.textContent = ids.length; });
  $$('.item').forEach((it) => {
    const on = it.dataset.id in bundle, b = $('[data-add]', it);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? 'Added' : 'Add';
  });
  $$('[data-float] [data-n]').forEach((e) => { e.textContent = count(ids.length); });
  showFloat();
  const side = $('#bundle');
  if (!side) return;
  $$('[data-n]').forEach((e) => { e.textContent = count(ids.length); });
  $('[data-mine]').replaceChildren(...ids.map((id) => {
    const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
    s.textContent = bundle[id].name;
    b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', `Remove ${bundle[id].name}`);
    b.onclick = () => { delete bundle[id]; save(); side.querySelector('button:not([hidden])')?.focus(); };
    li.append(s, b);
    return li;
  }));
  $('[data-empty]').hidden = ids.length > 0;
  $$('[data-end]').forEach((e) => { e.hidden = ids.length === 0; });
  $('[data-total]', side).textContent = inr(total(Object.values(bundle)));
  $('[data-send]', side).href = waLink(quote(Object.values(bundle)));
}

/* Items and pricing page */
function showFloat() { const f = $('[data-float]'); if (f) f.hidden = sideVisible || !Object.keys(bundle).length; }
$$('.item').forEach((it) => $('[data-add]', it).addEventListener('click', () => {
  const { id, name, price } = it.dataset;
  if (id in bundle) delete bundle[id]; else bundle[id] = { name, price: Number(price) };
  save();
}));
if ($('#bundle')) {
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
  const picked = () => $$('.picks.is-on input:checked', builder).map((i) => ({ id: i.value, name: i.dataset.name, price: Number(i.dataset.price) }));
  const update = () => {
    const biz = $('input[name="biz"]:checked').value;
    $$('.picks', builder).forEach((p) => p.classList.toggle('is-on', p.dataset.panel === biz));
    const items = picked(), send = $('[data-send]', builder);
    $('[data-n]', builder).textContent = count(items.length);
    $('[data-total]', builder).textContent = inr(total(items));
    send.href = waLink(items.length ? quote(items) : 'Hi DigiBundle, I need help choosing.');
  };
  $$('input[name="biz"]').forEach((r) => r.addEventListener('change', update));
  builder.addEventListener('change', update);
  builder.addEventListener('submit', (e) => {
    e.preventDefault();
    picked().forEach((i) => { bundle[i.id] = { name: i.name, price: i.price }; });
    save();
    location.href = 'pricing.html';
  });
  update();
}

/* Home: one order through every part */
const demo = $('[data-demo]');
if (demo) {
  let qty = 2;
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

/* Switchers: databases and APIs */
$$('[data-switch]').forEach((sw) => {
  const show = () => { const v = $('input:checked', sw).value; $$('.panel', sw).forEach((p) => p.classList.toggle('is-on', p.dataset.panel === v)); };
  sw.addEventListener('change', show); show();
});

/* Plugin demos */
const tryIt = (n) => $(`[data-try="${n}"]`);
$$('form[data-try]').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
if (tryIt('book')) {
  const f = tryIt('book'), out = $('[data-out]', f), days = [];
  for (let d = new Date(), i = 1; days.length < 4; i++) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); if (x.getDay()) days.push(x.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })); }
  const opt = (name, list, off = []) => list.map((t, i) => `<input type="radio" name="${name}" id="${name}${i}" value="${t}"${off.includes(i) ? ' disabled' : ''}><label for="${name}${i}">${t}</label>`).join('');
  $('[data-days]', f).innerHTML = opt('day', days);
  $('[data-slots]', f).innerHTML = opt('slot', ['10:00', '11:00', '12:00', '16:00', '17:00'], [1]);
  f.addEventListener('change', () => { const d = new FormData(f), a = d.get('day'), b = d.get('slot'); out.textContent = a && b ? `${a} at ${b} is held for you.` : a ? 'Now choose a time.' : 'Now choose a day.'; });
}
if (tryIt('gst')) {
  const f = tryIt('gst');
  f.addEventListener('input', () => { const a = Math.min(1e7, Math.max(0, Number($('input', f).value) || 0)), g = Math.round(a * Number($('select', f).value)) / 100, b = document.createElement('b'); b.textContent = inr(a + g); $('[data-out]', f).replaceChildren(`GST ${inr(g)}, total `, b); });
}
if (tryIt('offer')) {
  const f = tryIt('offer'), [t, from, to] = $$('input', f), ban = $('[data-banner]', f);
  const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  from.value = iso(0); to.value = iso(7);
  const go = () => { const n = iso(0), on = from.value && to.value && from.value <= n && n <= to.value; ban.textContent = t.value || 'Your offer'; ban.classList.toggle('is-off', !on); $('[data-out]', f).textContent = from.value > to.value ? 'The end date is before the start date.' : on ? 'Visitors see this banner today.' : 'Hidden today, because of the dates.'; };
  f.addEventListener('input', go); go();
}
if (tryIt('csv')) {
  const f = tryIt('csv');
  $('button', f).onclick = () => {
    const csv = $$('tr', f).map((r) => [...r.children].map((c) => `"${c.textContent}"`).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'orders.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('[data-out]', f).textContent = 'Downloaded orders.csv.';
  };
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
  const text = `Hi DigiBundle, I am ${d.get('name').trim()}.\nI need: ${d.get('type')}\n${d.get('msg').trim()}`;
  location.href = e.submitter?.value === 'mail' ? `mailto:${EMAIL}?subject=${encodeURIComponent(d.get('type'))}&body=${encodeURIComponent(text)}` : waLink(text);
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
