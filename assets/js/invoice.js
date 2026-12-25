/* One invoice layout for the website and the invoice maker. Your business details are here. */
const BUSINESS = { name: 'DigiBundle', line: 'Digital services and products', email: 'digibundle@gmail.com', address: '' };

const DigiInvoice = (() => {
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const ONE = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TEN = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const small = (n) => (n < 20 ? ONE[n] : `${TEN[Math.floor(n / 10)]}${n % 10 ? ` ${ONE[n % 10]}` : ''}`);
  const whole = (n) => {
    const out = [];
    if (n >= 1e7) { out.push(`${whole(Math.floor(n / 1e7))} Crore`); n %= 1e7; }
    for (const [v, w] of [[1e5, 'Lakh'], [1e3, 'Thousand'], [100, 'Hundred']]) if (n >= v) { out.push(`${small(Math.floor(n / v))} ${w}`); n %= v; }
    if (n) out.push(small(n));
    return out.join(' ');
  };
  const words = (amount) => { const p = Math.round(amount * 100), r = Math.floor(p / 100), s = p % 100; return `Rupees ${r ? whole(r) : 'Zero'}${s ? ` and ${small(s)} Paise` : ''} Only`; };
  const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  /* d: { type: 'proforma' | 'invoice', number, date, due, name, email, address, gstin, items: [{ name, qty, price, from }], discount, paid, ref, note } */
  const html = (d, logo) => {
    const items = d.items || [], sub = items.reduce((t, i) => t + i.price * (i.qty || 1), 0), off = Math.min(sub, Math.max(0, Number(d.discount) || 0)), total = sub - off;
    const pro = d.type === 'proforma', est = items.some((i) => i.from);
    const lines = (t) => esc(t).replace(/\n/g, '<br>');
    return `<article class="inv-doc">
<header class="inv-top"><div><img src="${logo}" alt="DigiBundle" width="190" height="40"><p>${esc(BUSINESS.line)}</p>${BUSINESS.address ? `<p>${lines(BUSINESS.address)}</p>` : ''}<p>${esc(BUSINESS.email)}</p></div>
<div class="inv-id"><h1>${pro ? 'Proforma invoice' : 'Invoice'}</h1><dl><div><dt>Number</dt><dd>${esc(d.number)}</dd></div><div><dt>Date</dt><dd>${esc(day(d.date))}</dd></div>${d.due && !d.paid && !pro ? `<div><dt>Pay by</dt><dd>${esc(day(d.due))}</dd></div>` : ''}</dl></div></header>
<section class="inv-to"><div><h2>Billed to</h2><p><strong>${esc(d.name || 'Customer name')}</strong></p>${d.address ? `<p>${lines(d.address)}</p>` : ''}${d.email ? `<p>${esc(d.email)}</p>` : ''}</div>
<div><h2>Payment</h2><p><strong>${pro ? 'Not paid' : d.paid ? 'Paid in full' : 'Payment due'}</strong></p>${d.ref && !pro ? `<p>Reference ${esc(d.ref)}</p>` : ''}</div></section>
<table class="inv-items"><thead><tr><th scope="col">No.</th><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Rate</th><th scope="col">Amount</th></tr></thead><tbody>
${items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.name)}${i.from ? '<small>Starting price, confirmed by email</small>' : ''}</td><td>${esc(i.qty || 1)}</td><td>${inr(i.price)}</td><td>${inr(i.price * (i.qty || 1))}</td></tr>`).join('') || '<tr><td colspan="5">No items yet</td></tr>'}
</tbody></table>
<section class="inv-sum"><p class="inv-words"><span>Amount in words</span>${esc(words(total))}</p><dl>${off ? `<div><dt>Subtotal</dt><dd>${inr(sub)}</dd></div><div><dt>Discount</dt><dd>−${inr(off)}</dd></div>` : ''}<div class="inv-total"><dt>${est ? 'Estimated total' : 'Total'}</dt><dd>${inr(total)}</dd></div></dl></section>
<footer class="inv-foot">${d.note ? `<p>${lines(d.note)}</p>` : ''}<p>${pro ? 'This is an estimate and not a receipt. We send the final invoice after payment.' : 'Refunds follow the policy on our website.'} Questions: ${esc(BUSINESS.email)}</p><p>This document is made by computer and needs no signature.</p></footer></article>`;
  };
  return { html, words, inr };
})();
if (typeof module === 'object') module.exports = DigiInvoice;
