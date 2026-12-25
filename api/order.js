// Creates a Razorpay order. The amount comes from prices.json, never from the browser.
const prices = require('../assets/data/prices.json');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!id || !secret) return res.status(503).json({ error: 'Online payment is not open yet. Send the order by email.' });

  let body;
  try { body = req.body || {}; } catch { return res.status(400).json({ error: 'The order could not be read.' }); }
  const clean = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const name = clean(body.name, 80), email = clean(body.email, 120), note = clean(body.note, 240);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Add your name and a correct email address.' });

  const items = Array.isArray(body.items) ? [...new Set(body.items)] : [];
  if (!items.length || items.some((i) => typeof i !== 'string' || !Object.hasOwn(prices, i) || prices[i].quote)) {
    return res.status(400).json({ error: 'One item cannot be paid online. Refresh the page and try again.' });
  }
  const amount = items.reduce((t, i) => t + prices[i].price, 0) * 100;
  // Razorpay keeps up to 256 characters in each note, so the item list is split.
  const notes = { name, email, note };
  const list = items.join(', ');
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
