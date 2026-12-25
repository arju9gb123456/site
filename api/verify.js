// Confirms that the payment result really came from Razorpay.
const { createHmac, timingSafeEqual } = require('node:crypto');

module.exports = (req, res) => {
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
  res.status(200).json({ ok: true });
};
