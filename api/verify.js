// Confirms that the payment result really came from Razorpay.
const { createHmac, timingSafeEqual } = require('node:crypto');
const prices = require('../assets/data/prices.json');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return res.status(503).json({ error: 'Online payment is not open yet.' });
  let b;
  try { b = req.body || {}; } catch { b = {}; }
  const { razorpay_order_id: order, razorpay_payment_id: payment, razorpay_signature: sign } = b;
  if (![order, payment, sign].every((v) => typeof v === 'string' && v)) return res.status(400).json({ error: 'Payment details are missing.' });
  const want = Buffer.from(createHmac('sha256', secret).update(`${order}|${payment}`).digest('hex'));
  const got = Buffer.from(sign);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return res.status(400).json({ error: 'The payment could not be confirmed.' });

  // The invoice is built from Razorpay's own record, not from the browser.
  let invoice;
  try {
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${secret}`).toString('base64');
    const r = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(order)}`, { headers: { Authorization: `Basic ${auth}` } });
    const o = await r.json(), n = o.notes || {};
    const ids = Object.keys(n).filter((k) => /^items_\d+$/.test(k)).sort((a, z) => a.slice(6) - z.slice(6)).map((k) => n[k]).join('').split(',');
    const items = ids.filter((i) => Object.hasOwn(prices, i)).map((i) => ({ name: prices[i].name, qty: 1, price: prices[i].price }));
    // A price changed since the order would make the lines wrong, so the total must match what was charged.
    if (r.ok && o.status === 'paid' && items.length === ids.length && items.reduce((t, i) => t + i.price, 0) * 100 === o.amount) invoice = { number: `INV-${order.replace(/^order_/, '')}`, date: new Date(o.created_at * 1000).toISOString(), name: n.name, email: n.email, gstin: n.gstin || '', ref: payment, items };
  } catch { /* the payment is genuine; the invoice can follow by email */ }
  res.status(200).json({ ok: true, invoice });
};
