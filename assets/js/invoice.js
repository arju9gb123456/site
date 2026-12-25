/* One invoice layout for the website and the invoice maker. Your business details are here.
   gstin stays empty until DigiBundle has its own GST number. While it is empty no GST is charged
   and the heading is "Invoice". With a correct number the heading becomes "Tax invoice". */
const BUSINESS = { name: 'DigiBundle', legal: '', line: 'Digital services and products', email: 'digibundle@gmail.com', address: '', gstin: '', rate: 18 };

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
  const STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', 10: 'Bihar', 11: 'Sikkim', 12: 'Arunachal Pradesh', 13: 'Nagaland', 14: 'Manipur', 15: 'Mizoram', 16: 'Tripura', 17: 'Meghalaya', 18: 'Assam', 19: 'West Bengal', 20: 'Jharkhand', 21: 'Odisha', 22: 'Chhattisgarh', 23: 'Madhya Pradesh', 24: 'Gujarat', 26: 'Dadra and Nagar Haveli and Daman and Diu', 27: 'Maharashtra', 29: 'Karnataka', 30: 'Goa', 31: 'Lakshadweep', 32: 'Kerala', 33: 'Tamil Nadu', 34: 'Puducherry', 35: 'Andaman and Nicobar Islands', 36: 'Telangana', 37: 'Andhra Pradesh', 38: 'Ladakh' };
  const UT = ['04', '26', '31', '35', '38'];
  /* Checks the state, the PAN shape and the last check character. It cannot tell whose number it is. */
  const gstOk = (v) => {
    const g = String(v || '').trim().toUpperCase();
    if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g) || !STATES[g.slice(0, 2)]) return false;
    const C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const sum = [...g.slice(0, 14)].reduce((t, c, i) => { const p = C.indexOf(c) * (i % 2 ? 2 : 1); return t + Math.floor(p / 36) + p % 36; }, 0);
    return C[(36 - sum % 36) % 36] === g[14];
  };
  /* Same state: CGST and SGST. Another state: IGST. Worked out in paise. */
  const tax = (taxable, from, to, rate) => {
    const p = Math.round(taxable * 100);
    if (from === to) { const h = Math.round(p * rate / 200) / 100; return [[`CGST ${rate / 2}%`, h], [`${UT.includes(from) ? 'UTGST' : 'SGST'} ${rate / 2}%`, h]]; }
    return [[`IGST ${rate}%`, Math.round(p * rate / 100) / 100]];
  };
  const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  /* d: { type: 'proforma' | 'invoice', number, date, due, name, email, address, gstin, state, items: [{ name, sac, qty, price, from }], discount, paid, ref, note, seller, sample } */
  const html = (d, logo) => {
    const items = d.items || [], sub = items.reduce((t, i) => t + i.price * (i.qty || 1), 0), off = Math.min(sub, Math.max(0, Number(d.discount) || 0)), taxable = sub - off;
    const S = { ...BUSINESS, ...(d.seller || {}) }, sample = !!d.sample, isTax = d.type !== 'proforma' && (sample || gstOk(S.gstin));
    const home = gstOk(S.gstin) ? S.gstin.slice(0, 2) : '23', to = d.state || home, taxes = isTax ? tax(taxable, home, to, Number(S.rate) || 18) : [];
    const total = taxable + taxes.reduce((t, x) => t + x[1], 0), sac = items.some((i) => i.sac);
    const pro = d.type === 'proforma', est = items.some((i) => i.from);
    const lines = (t) => esc(t).replace(/\n/g, '<br>');
    return `<article class="inv-doc${sac ? ' has-sac' : ''}${sample ? ' is-sample' : ''}">${sample ? '<p class="inv-sample">Sample only. Not a valid tax invoice.</p>' : ''}
<header class="inv-top"><div><img src="${logo}" alt="DigiBundle" width="190" height="40"><p>${esc(S.legal || S.line)}</p>${S.address ? `<p>${lines(S.address)}</p>` : isTax ? '<p>Address: not added yet</p>' : ''}<p>${esc(S.email)}</p>${isTax ? `<p>GSTIN: <strong>${gstOk(S.gstin) ? esc(S.gstin) : 'not added yet'}</strong></p>` : ''}</div>
<div class="inv-id"><h1>${pro ? 'Proforma invoice' : isTax ? 'Tax invoice' : 'Invoice'}</h1><dl><div><dt>Number</dt><dd>${esc(d.number)}</dd></div><div><dt>Date</dt><dd>${esc(day(d.date))}</dd></div>${d.due && !d.paid && !pro ? `<div><dt>Pay by</dt><dd>${esc(day(d.due))}</dd></div>` : ''}</dl></div></header>
<section class="inv-to"><div><h2>Billed to</h2><p><strong>${esc(d.name || 'Customer name')}</strong></p>${d.address ? `<p>${lines(d.address)}</p>` : ''}${d.email ? `<p>${esc(d.email)}</p>` : ''}${d.gstin || isTax ? `<p>GSTIN: ${esc(d.gstin || 'Not registered')}</p>` : ''}</div>
<div><h2>Payment</h2><p><strong>${pro ? 'Not paid' : d.paid ? 'Paid in full' : 'Payment due'}</strong></p>${d.ref && !pro ? `<p>Reference ${esc(d.ref)}</p>` : ''}${isTax ? `<h2 class="inv-pos">Place of supply</h2><p>${esc(STATES[to] || '')} (${esc(to)})</p><p>Reverse charge: No</p>` : ''}</div></section>
<table class="inv-items"><thead><tr><th scope="col">No.</th><th scope="col">Item</th>${sac ? '<th scope="col">SAC</th>' : ''}<th scope="col">Qty</th><th scope="col">Rate</th><th scope="col">Amount</th></tr></thead><tbody>
${items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.name)}${i.from ? '<small>Starting price, confirmed by email</small>' : ''}</td>${sac ? `<td>${esc(i.sac || '')}</td>` : ''}<td>${esc(i.qty || 1)}</td><td>${inr(i.price)}</td><td>${inr(i.price * (i.qty || 1))}</td></tr>`).join('') || '<tr><td colspan="5">No items yet</td></tr>'}
</tbody></table>
<section class="inv-sum"><p class="inv-words"><span>Amount in words</span>${esc(words(total))}</p><dl>${off ? `<div><dt>Subtotal</dt><dd>${inr(sub)}</dd></div><div><dt>Discount</dt><dd>−${inr(off)}</dd></div>` : ''}${isTax ? `<div><dt>Taxable value</dt><dd>${inr(taxable)}</dd></div>${taxes.map(([k, v]) => `<div><dt>${k}</dt><dd>${inr(v)}</dd></div>`).join('')}` : ''}<div class="inv-total"><dt>${est ? 'Estimated total' : 'Total'}</dt><dd>${inr(total)}</dd></div></dl></section>
<footer class="inv-foot">${d.note ? `<p>${lines(d.note)}</p>` : ''}<p>${pro ? 'This is an estimate and not a receipt. We send the final invoice after payment.' : 'Refunds follow the policy on our website.'} Questions: ${esc(S.email)}</p>${isTax ? `<div class="inv-sign"><p>For ${esc(S.legal || S.name)}</p><p>Authorised signatory</p></div>` : '<p>This document is made by computer and needs no signature.</p>'}</footer></article>`;
  };
  return { html, words, inr, gstOk, tax, STATES };
})();
if (typeof module === 'object') module.exports = DigiInvoice;
