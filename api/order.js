// Creates the payment. The amount comes from prices.json, never from the browser.
const { randomBytes } = require('node:crypto');
const gateway = require('./_gateway');
const prices = require('../assets/data/prices.json');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  const via = gateway();
  if (!via) return res.status(503).json({ error: 'Online payment is not open yet. Send the order by email.' });

  let body;
  try { body = req.body || {}; } catch { return res.status(400).json({ error: 'The order could not be read.' }); }
  const clean = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const name = clean(body.name, 80), email = clean(body.email, 120), note = clean(body.note, 240);
  const gstin = /^\d{2}[A-Z0-9]{13}$/.test(body.gstin) ? body.gstin : '', state = /^\d{2}$/.test(body.state) ? body.state : '';
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Add your name and a correct email address.' });

  const items = Array.isArray(body.items) ? [...new Set(body.items)] : [];
  if (!items.length || items.some((i) => typeof i !== 'string' || !Object.hasOwn(prices, i) || prices[i].quote)) {
    return res.status(400).json({ error: 'One item cannot be paid online. Refresh the page and try again.' });
  }
  const rupees = items.reduce((t, i) => t + prices[i].price, 0), amount = rupees * 100;

  if (via === 'youpi') {
    const order = `DB-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`.toUpperCase();
    const host = req.headers['x-forwarded-host'] || req.headers.host, scheme = /^localhost(:|$)/.test(host) ? 'http' : 'https';
    try {
      const r = await fetch(`${process.env.YOUPI_API_URL.replace(/\/+$/, '')}/api/v1/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Merchant-Id': process.env.YOUPI_MERCHANT_ID, 'X-Merchant-Key': process.env.YOUPI_MERCHANT_KEY, 'Idempotency-Key': order },
        // MANUAL_UPI: the customer gives the UTR and a person checks the bank. Nothing is confirmed from an SMS.
        body: JSON.stringify({ orderId: order, amount: rupees.toFixed(2), currency: 'INR', method: 'MANUAL_UPI', returnUrl: `${scheme}://${host}/checkout.html?order=${order}`, metadata: { name, email, gstin, state, note, items: items.map((i) => prices[i].name).join(', ') } })
      });
      const pay = await r.json();
      if (!r.ok || !/^https?:\/\//.test(pay.checkoutUrl || '')) { console.error('YouPI payment failed', r.status, pay.code || pay.error); throw new Error(); }
      return res.status(200).json({ order, url: pay.checkoutUrl });
    } catch {
      return res.status(502).json({ error: 'The payment page did not answer. Try again in a minute, or send the order by email.' });
    }
  }

  // Razorpay keeps up to 256 characters in each note, so the item list is split.
  const notes = { name, email, gstin, state, note };
  const list = items.join(',');
  for (let i = 0; i * 250 < list.length; i++) notes[`items_${i + 1}`] = list.slice(i * 250, (i + 1) * 250);

  try {
    const r = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}` },
      body: JSON.stringify({ amount, currency: 'INR', receipt: `db_${Date.now()}`, notes })
    });
    const order = await r.json();
    if (!r.ok) { console.error('Razorpay order failed', r.status, order.error?.code); throw new Error(); }
    res.status(200).json({ id: order.id, amount: order.amount });
  } catch {
    res.status(502).json({ error: 'Razorpay did not answer. Try again in a minute, or send the order by email.' });
  }
};
