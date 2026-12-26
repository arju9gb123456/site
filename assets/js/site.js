/* DigiBundle. Change the help email here and in the HTML files. */
const EMAIL = 'digibundle@gmail.com';
const GSTIN = ''; // your own GST number, shown in the footer when filled
const KEY = 'digibundle.v2';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mailLink = (subject, text) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
const copy = async (btn, text) => {
  const was = btn.dataset.was ||= btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch { btn.textContent = 'Copy failed'; }
  setTimeout(() => { btn.textContent = was; }, 2000);
};
const count = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const total = (list) => list.reduce((t, i) => t + i.price, 0);
if (GSTIN) $$('[data-gst]').forEach((e) => { e.textContent = `, GSTIN ${GSTIN}`; e.hidden = false; });

/* Saved bundle: { id: { name, price, from } }, kept in this browser only */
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
}

/* Items and pricing page */
function showFloat() { const f = $('[data-float]'); if (f) f.hidden = sideVisible || !Object.keys(bundle).length; }
$$('.item').forEach((it) => $('[data-add]', it).addEventListener('click', () => {
  const { id, name, price } = it.dataset;
  if (id in bundle) delete bundle[id]; else bundle[id] = { name, price: Number(price), from: 'from' in it.dataset };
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
  const picked = () => $$('.picks.is-on input:checked', builder).map((i) => ({ id: i.value, name: i.dataset.name, price: Number(i.dataset.price), from: 'from' in i.dataset }));
  const update = () => {
    const biz = $('input[name="biz"]:checked').value;
    $$('.picks', builder).forEach((p) => p.classList.toggle('is-on', p.dataset.panel === biz));
    const items = picked();
    $('[data-n]', builder).textContent = count(items.length);
    $('[data-total]', builder).textContent = inr(total(items));
  };
  $$('input[name="biz"]').forEach((r) => r.addEventListener('change', update));
  builder.addEventListener('change', update);
  builder.addEventListener('submit', (e) => {
    e.preventDefault();
    picked().forEach((i) => { bundle[i.id] = { name: i.name, price: i.price, from: i.from }; });
    save();
    location.href = e.submitter?.value || 'checkout.html';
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

/* Location demos: position and photo stay in this browser */
const geoFail = (e) => (e?.code === 1 ? 'Location is blocked. Allow it for this site in your browser, then try again.' : e?.code === 3 ? 'Location took too long. Try again near a window or outside.' : 'Your device could not find its location. Turn on location and try again.');
const when = (t) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
if (tryIt('live')) {
  const f = tryIt('live'), go = $('[data-go]', f), cp = $('[data-cp]', f), map = $('[data-map]', f), out = $('[data-out]', f), put = (k, v) => { $(`[data-l="${k}"]`, f).textContent = v; };
  let id = null, last = '';
  const stop = (t) => { navigator.geolocation.clearWatch(id); id = null; go.textContent = 'Start live location'; out.textContent = t; };
  go.onclick = () => {
    if (!navigator.geolocation) { out.textContent = 'This browser has no location support.'; return; }
    if (id !== null) { stop('Stopped. This is the last position.'); return; }
    last = ''; go.textContent = 'Stop'; out.textContent = 'Waiting for your location.';
    id = navigator.geolocation.watchPosition(({ coords: c, timestamp }) => {
      last = `${c.latitude.toFixed(6)}, ${c.longitude.toFixed(6)}`;
      put('lat', c.latitude.toFixed(6)); put('lon', c.longitude.toFixed(6)); put('acc', `within ${Math.round(c.accuracy)} m`);
      put('spd', c.speed === null || Number.isNaN(c.speed) ? 'Not moving or not known' : `${Math.round(c.speed * 3.6)} km/h`); put('at', when(timestamp));
      map.href = `https://www.openstreetmap.org/?mlat=${c.latitude.toFixed(6)}&mlon=${c.longitude.toFixed(6)}#map=16/${c.latitude.toFixed(6)}/${c.longitude.toFixed(6)}`;
      map.hidden = cp.hidden = false; out.textContent = 'Live. It updates when you move.';
    }, (e) => { if (e.code === 1 || !last) stop(geoFail(e)); else out.textContent = 'Signal lost for a moment. Still trying.'; }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  };
  cp.onclick = () => copy(cp, last);
}
if (tryIt('geo')) {
  const f = tryIt('geo'), cv = $('canvas', f), dl = $('[data-dl]', f), out = $('[data-out]', f);
  let turn = 0;
  $('input', f).onchange = async (e) => {
    const file = e.target.files[0], mine = ++turn;
    if (!file) return;
    cv.hidden = dl.hidden = true;
    if (!navigator.geolocation) { out.textContent = 'This browser has no location support.'; return; }
    out.textContent = 'Finding your location.';
    let img, pos;
    try { img = await createImageBitmap(file); } catch { out.textContent = 'This photo could not be opened. Try a JPG or PNG.'; return; }
    try { pos = await new Promise((y, n) => navigator.geolocation.getCurrentPosition(y, n, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 })); } catch (x) { if (mine === turn) out.textContent = geoFail(x); return; }
    if (mine !== turn) return;
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)), w = cv.width = Math.round(img.width * k), h = cv.height = Math.round(img.height * k), c = cv.getContext('2d'), p = pos.coords;
    const css = getComputedStyle(document.documentElement), size = Math.max(11, Math.round(w / 30)), rows = [`Latitude ${p.latitude.toFixed(6)}, longitude ${p.longitude.toFixed(6)}`, when(pos.timestamp), `Accuracy within ${Math.round(p.accuracy)} m`];
    c.drawImage(img, 0, 0, w, h);
    const band = size * 1.5 * rows.length + size * 1.4;
    c.globalAlpha = 0.86; c.fillStyle = css.getPropertyValue('--color-graphite').trim(); c.fillRect(0, h - band, w, band); c.globalAlpha = 1;
    c.fillStyle = css.getPropertyValue('--color-graphite-ink').trim(); c.font = `500 ${size}px "IBM Plex Sans", sans-serif`; c.textBaseline = 'top';
    rows.forEach((t, i) => c.fillText(t, size, h - band + size * 0.8 + i * size * 1.5, w - size * 2));
    cv.hidden = dl.hidden = false; out.textContent = 'Ready. The location is stamped on the photo.';
  };
  dl.onclick = () => cv.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'geotag-photo.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }, 'image/jpeg', 0.9);
}

/* Contact form: opens the email app with the message written */
const check = (form, err) => {
  const bad = $$('[required]', form).filter((i) => { const no = !i.value.trim() || !i.checkValidity(); i.toggleAttribute('aria-invalid', no); return no; });
  $('.form__err', form).textContent = bad.length ? err : '';
  bad[0]?.focus();
  return !bad.length;
};
const contact = $('[data-contact]');
if (contact) {
  const text = () => { const d = new FormData(contact); return `Hi DigiBundle, I am ${d.get('name').trim()}.\nI need: ${d.get('type')}\n${d.get('msg').trim()}`; };
  const ok = () => check(contact, 'Add your name and a few details first.');
  contact.addEventListener('submit', (e) => { e.preventDefault(); if (ok()) location.href = mailLink(new FormData(contact).get('type'), text()); });
  $('[data-copy]', contact).onclick = (e) => { if (ok()) copy(e.currentTarget, text()); };
}

addEventListener('input', (e) => { if (e.target.matches('[aria-invalid]') && e.target.checkValidity() && e.target.value.trim()) e.target.removeAttribute('aria-invalid'); });

/* Checkout. Prices are checked again on the server before any payment. */
const pay = $('[data-checkout]');
if (pay) {
  const btn = $('[data-pay]'), msg = $('[data-paymsg]'), say = (t) => { msg.textContent = t; };
  let key = '', via = '';
  const all = () => Object.entries(bundle).map(([id, x]) => ({ id, ...x }));
  const fixed = () => all().filter((x) => !x.from), quoted = () => all().filter((x) => x.from);
  const show = () => {
    const list = all(), now = total(fixed()), later = quoted();
    $('[data-n]', $('#order')).textContent = count(list.length);
    $('[data-empty]').hidden = list.length > 0;
    $('#order [data-end]').hidden = !list.length;
    $('[data-order]').replaceChildren(...list.map((x) => {
      const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
      a.textContent = x.name; b.className = 'num'; b.textContent = (x.from ? 'From ' : '') + inr(x.price); li.append(a, b); return li;
    }));
    $('[data-now]').textContent = inr(now);
    $('[data-later]').hidden = !later.length;
    $('[data-later]').textContent = `${count(later.length)} marked From: we confirm the final price by email first.`;
    btn.disabled = !via || !now; btn.textContent = via && now ? `Pay ${inr(now)}` : 'Pay online'; $('[data-paystate]').textContent = via ? 'Open' : 'Opening soon';
    $('[data-mail]').disabled = $('[data-proforma]').disabled = $('[data-copy]', pay).disabled = !list.length;
    say(!list.length ? 'Add items to continue.' : !via ? 'Online payment is not open yet. Send the order by email and we reply with the price and payment details.' : !now ? 'These items need a final price first. Send the order by email.' : later.length ? 'Pay for the fixed-price items now. Send the full order by email for the rest.' : via === 'youpi' ? 'Pay by UPI. We check every payment in our bank before we confirm your order.' : 'Pay by UPI, card or net banking through Razorpay.');
  };
  const text = () => {
    const d = new FormData(pay);
    return `Order for DigiBundle\nName: ${d.get('name').trim()}\nEmail: ${d.get('email').trim()}${state.value ? `\nState: ${state.selectedOptions[0].text}` : ''}${gst.value ? `\nGST number: ${gst.value}` : ''}\n\n${all().map((x, i) => `${i + 1}. ${x.name}, ${x.from ? 'from ' : ''}${inr(x.price)}`).join('\n')}\n\nEstimated total: ${inr(total(all()))}${d.get('note').trim() ? `\nNotes: ${d.get('note').trim()}` : ''}`;
  };
  const GST = typeof DigiInvoice === 'object' ? DigiInvoice : null, gst = $('#cg'), state = $('#cs');
  if (GST) Object.entries(GST.STATES).sort((a, b) => a[1].localeCompare(b[1])).forEach(([c, n]) => state.append(new Option(n, c)));
  gst.addEventListener('input', () => { gst.value = gst.value.toUpperCase().replace(/[^0-9A-Z]/g, ''); if (GST?.gstOk(gst.value)) state.value = gst.value.slice(0, 2); });
  const ok = () => {
    if (!check(pay, 'Add your name and a correct email address first.')) return false;
    const bad = gst.value && GST && (!GST.gstOk(gst.value) || (state.value && state.value !== gst.value.slice(0, 2)));
    gst.toggleAttribute('aria-invalid', !!bad);
    if (bad) { $('.form__err', pay).textContent = GST.gstOk(gst.value) ? 'The GST number is from another state. Check the state.' : 'That GST number is not correct. Check it, or leave it empty.'; gst.focus(); }
    return !bad;
  };
  const post = async (url, body) => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
  const script = () => window.Razorpay ? Promise.resolve() : new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = yes; s.onerror = () => { s.remove(); no(new Error()); }; document.head.append(s); });
  const keep = (d) => { try { sessionStorage.setItem('digibundle.invoice', JSON.stringify(d)); return true; } catch { return false; } };
  const proforma = () => {
    const d = new FormData(pay), now = new Date(), two = (n) => String(n).padStart(2, '0');
    const number = `PI-${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
    if (keep({ type: 'proforma', number, date: now.toISOString(), name: d.get('name').trim(), email: d.get('email').trim(), gstin: gst.value, state: state.value, note: d.get('note').trim(), items: all().map((x) => ({ name: x.name, qty: 1, price: x.price, from: x.from })) })) location.href = 'invoice.html';
    else say('Your browser blocked the invoice page. Send the order by email.');
  };
  const start = async () => {
    const d = new FormData(pay), who = { name: d.get('name').trim(), email: d.get('email').trim() }, ids = fixed().map((x) => x.id);
    btn.disabled = true; say('Opening the payment page.');
    try {
      if (via === 'youpi') { location.href = (await post('api/order', { ...who, gstin: gst.value, state: state.value, note: d.get('note').trim(), items: ids })).url; return; }
      const [order] = await Promise.all([post('api/order', { ...who, gstin: gst.value, state: state.value, note: d.get('note').trim(), items: ids }), script()]);
      const box = new window.Razorpay({
        key, order_id: order.id, amount: order.amount, currency: 'INR', name: 'DigiBundle', description: count(ids.length), prefill: who, theme: { color: '#0062d6' },
        modal: { ondismiss: () => { btn.disabled = false; say('Payment window closed. If money was taken, do not pay again. Email us first.'); } },
        handler: async (r) => {
          const id = r.razorpay_payment_id;
          say('Confirming your payment.');
          try {
            const { invoice } = await post('api/verify', r);
            if (invoice) { keep({ type: 'invoice', paid: true, ...invoice, seller: { gstin: '' } }); $('[data-getinv]').hidden = false; }
            ids.forEach((i) => delete bundle[i]); save(); show();
            pay.hidden = true; $('[data-payid]').textContent = id; const done = $('[data-done]'); done.hidden = false; done.focus();
          } catch { say(`We could not confirm payment ${id} yet. Do not pay again. Email us this number.`); }
        }
      });
      box.open();
    } catch (e) { btn.disabled = false; say(e.message || 'The payment window did not open. Try again, or send the order by email.'); }
  };
  pay.addEventListener('submit', (e) => { e.preventDefault(); if (!all().length || !ok()) return; if (e.submitter?.value === 'pay' && via) start(); else if (e.submitter?.value === 'invoice') proforma(); else location.href = mailLink('DigiBundle order', text()); });
  $('[data-copy]', pay).onclick = (e) => { if (ok()) copy(e.currentTarget, text()); };
  const back = new URLSearchParams(location.search).get('order');
  if (back && /^DB-[A-Z0-9-]{6,40}$/.test(back)) {
    const done = $('[data-done]');
    $('h2', done).textContent = 'We are checking your payment'; $('.lead', done).textContent = 'If you paid and gave the UTR, we match it in our bank and write to your email. If you did not finish, pay again below. Keep this order number.';
    $('[data-payid]').textContent = back; done.hidden = false; pay.before(done); done.style.marginBottom = 'var(--space-2xl)';
  }
  show();
  fetch('api/config').then((r) => r.ok ? r.json() : {}).then((c) => { via = c.via || ''; key = c.key || ''; show(); }).catch(() => {});
}

/* Invoice page */
const sheet = $('[data-invoice]');
if (sheet && typeof DigiInvoice === 'object') {
  let d = null;
  try { d = JSON.parse(sessionStorage.getItem('digibundle.invoice')); } catch {}
  if (d?.items?.length) {
    sheet.innerHTML = DigiInvoice.html(d, 'assets/logo/digibundle-logo.svg');
    document.title = `${d.number} DigiBundle`;
    const b = $('[data-print]'); b.hidden = false; b.onclick = () => print();
  }
}

/* One quiet reveal */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.bn, .steps li, .tcard').forEach((el) => { el.dataset.reveal = ''; el.style.setProperty('--i', [...el.parentElement.children].indexOf(el) % 3); io.observe(el); });
}

/* Mobile menu closes after a choice */
const menu = $('.menu');
menu?.addEventListener('click', (e) => { if (e.target.closest('nav a')) menu.open = false; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu?.open) { menu.open = false; $('summary', menu).focus(); } });

/* Hero: the logo as five solid slabs that lock into one D */
const art = $('.hero__field');
if (art) {
  const c = art.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const NAMES = ['Services', 'Databases', 'APIs', 'Templates', 'Plugins'], PAGES = ['services', 'databases', 'apis', 'templates', 'plugins'];
  const S = 70, G = 9, H = 5 * S + 4 * G, R = H / 2, X = 400, Z = 70;
  const edge = (y) => X - R + Math.sqrt(Math.max(0, R * R - (y - R) ** 2));
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
  /* Front outlines, y down, clockwise from the top left */
  const slab = (i) => { const a = i * (S + G), p = [[0, a]]; for (let k = 0; k <= 16; k++) p.push([edge(a + S * k / 16), a + S * k / 16]); p.push([0, a + S]); return p; };
  const strap = (i) => { const a = i * (S + G) - (i ? G / 2 : 14), b = i * (S + G) + S + (i < 4 ? G / 2 : 14); return [[62, a], [124, a], [124, b], [62, b]]; };
  const off = NAMES.map(() => 0), hot = NAMES.map(() => 0);
  let W = 0, T = 0, k = 1, yaw = -0.5, pitch = 0.3, ty = yaw, tp = pitch, raf = 0, seen = true, t0 = 0, hover = -1, hits = [];
  const pt = (x, y, z) => {
    x -= X / 2; y -= H / 2;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    return [W / 2 + x1 * k, T / 2 + (y * cx + z1 * sx) * k, z1 * cx + y * sx];
  };
  const poly = (p, fill) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = fill; c.lineWidth = 0.7; c.stroke(); return p; };
  const solid = (out, dx, z, dark, light, lift, back = -z) => {
    const f = out.map(([x, y]) => pt(x + dx, y, z)), b = out.map(([x, y]) => pt(x + dx, y, back));
    out.forEach((_, i) => {
      const j = (i + 1) % out.length, a = f[i], d = f[j], e = b[i];
      if ((d[0] - a[0]) * (e[1] - a[1]) - (d[1] - a[1]) * (e[0] - a[0]) <= 0) {
        const nx = out[j][1] - out[i][1], ny = -(out[j][0] - out[i][0]), l = Math.hypot(nx, ny) || 1;
        poly([a, d, b[j], e], mix(dark, light, Math.min(1, Math.max(0, 0.08 - ny / l * 0.8 + nx / l * 0.08 + lift * 0.1))));
      }
    });
    return poly(f, mix(dark, light, 0.3 + lift * 0.2));
  };
  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);
  const paint = (t) => {
    c.clearRect(0, 0, W, T); hits = [];
    const g = pt(X / 2, H + 40, 0), rad = X * k * 0.62;
    c.save(); c.translate(g[0], g[1]); c.scale(1, 0.2); const sh = c.createRadialGradient(0, 0, 0, 0, 0, rad); sh.addColorStop(0, 'rgba(15,40,100,.28)'); sh.addColorStop(1, 'rgba(15,40,100,0)'); c.fillStyle = sh; c.fillRect(-rad, -rad, rad * 2, rad * 2); c.restore();
    for (let i = 4; i >= 0; i--) {
      const inn = (1 - ease((t - (4 - i) * 0.13) / 0.9)) * (i % 2 ? -1 : 1) * W / k, dx = inn + off[i];
      const f = solid(slab(i), dx, Z, [0, 60, 164], [104, 172, 255], hot[i]);
      hits[i] = f;
      const o = pt(150 + dx, i * (S + G) + S / 2, Z), ux = pt(151 + dx, i * (S + G) + S / 2, Z), uy = pt(150 + dx, i * (S + G) + S / 2 + 1, Z);
      c.save(); c.transform(ux[0] - o[0], ux[1] - o[1], uy[0] - o[0], uy[1] - o[1], o[0], o[1]);
      c.font = '600 34px "Familjen Grotesk", sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(NAMES[i], 0, 2); c.restore();
      const drop = ease((t - 1.1 - (4 - i) * 0.05) / 0.5);
      if (drop > 0) { c.globalAlpha = drop; solid(strap(i), 0, Z + 8, [10, 16, 32], [70, 84, 116], 0, Z); if (!i) solid([[62, -14], [124, -14], [124, 0], [62, 0]], 0, Z + 8, [10, 16, 32], [70, 84, 116], 0); c.globalAlpha = 1; }
    }
  };
  const step = (ms) => {
    raf = 0; t0 ||= ms;
    const t = (ms - t0) / 1000;
    yaw += (ty + Math.sin(t * 0.6) * 0.05 - yaw) * 0.07; pitch += (tp - pitch) * 0.07;
    for (let i = 0; i < 5; i++) { const on = i === hover ? 1 : 0; hot[i] += (on - hot[i]) * 0.14; off[i] = hot[i] * 34; }
    paint(t); run();
  };
  const run = () => { if (!raf && seen && !document.hidden && !still.matches) raf = requestAnimationFrame(step); };
  const size = () => { const r = art.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; T = r.height; art.width = W * d; art.height = T * d; c.setTransform(d, 0, 0, d, 0, 0); k = Math.min(W / 510, T / 560); paint(still.matches || t0 ? 9 : 0); run(); };
  const at = (x, y) => hits.findIndex((p) => { let n = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) n = !n; return n; });
  const where = (e) => { const r = art.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  new ResizeObserver(size).observe(art);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); else { cancelAnimationFrame(raf); raf = 0; } }).observe(art);
  document.addEventListener('visibilitychange', run); still.addEventListener('change', size);
  document.fonts?.load('600 34px "Familjen Grotesk"').then(size);
  $('.hero').addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const [x, y] = where(e); ty = -0.5 + (x / W - 0.5) * 0.45; tp = 0.3 + (0.5 - y / T) * 0.25; hover = at(x, y); art.style.cursor = hover < 0 ? '' : 'pointer'; });
  $('.hero').addEventListener('pointerleave', () => { ty = -0.5; tp = 0.3; hover = -1; });
  art.addEventListener('click', (e) => { const i = at(...where(e)); if (i >= 0) location.href = `${PAGES[i]}.html`; });
}
