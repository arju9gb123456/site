// YouPI calls this when a customer submits a UPI reference (UTR) or a payment changes.
// It checks the signature and emails the order to you. It never marks an order as paid:
// only your own bank statement can confirm that the money arrived.
const { createHmac, timingSafeEqual } = require('node:crypto');

const read = async (req) => { let b = ''; for await (const c of req) { b += c; if (b.length > 1e5) throw new Error('too large'); } return b; };

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const { YOUPI_WEBHOOK_SECRET: secret, RESEND_API_KEY: mailKey, ORDER_EMAIL = 'digibundle@gmail.com' } = process.env;
  if (!secret) return res.status(503).json({ error: 'Not set up.' });

  let raw;
  try { raw = await read(req); } catch { return res.status(413).json({ error: 'Too large.' }); }
  const want = Buffer.from(`sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`);
  const got = Buffer.from(String(req.headers['x-gateway-signature'] || ''));
  if (want.length !== got.length || !timingSafeEqual(want, got)) return res.status(401).json({ error: 'Bad signature.' });

  let p;
  try { p = JSON.parse(raw); } catch { return res.status(400).json({ error: 'Bad body.' }); }
  const m = p.metadata || {}, event = String(p.event || req.headers['x-gateway-event'] || '');
  if (!mailKey) { console.error('RESEND_API_KEY is missing, order not emailed:', p.orderId); return res.status(503).json({ error: 'Email is not set up.' }); }

  const text = [
    event === 'MANUAL_REVIEW' ? 'A customer says they have paid. CHECK YOUR BANK before you deliver.' : `Payment update: ${event}. Check your bank before you deliver.`,
    '', `Order: ${p.orderId}`, `Amount: Rs ${p.amount}`, `UPI reference (UTR): ${p.utr || 'not given'}`,
    `Name: ${m.name || ''}`, `Email: ${m.email || ''}`, `GST number: ${m.gstin || 'not given'}`, `State code: ${m.state || 'not given'}`, `Items: ${m.items || ''}`, `Notes: ${m.note || ''}`,
    '', 'In the bank, match the amount, the UTR and the date. Then reply to the customer.'
  ].join('\n');
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${mailKey}`, 'Idempotency-Key': String(req.headers['x-gateway-delivery-id'] || `${p.orderId}-${event}`).slice(0, 200) },
      body: JSON.stringify({ from: process.env.ORDER_EMAIL_FROM || 'DigiBundle <onboarding@resend.dev>', to: [ORDER_EMAIL], subject: `${event === 'MANUAL_REVIEW' ? 'Check payment' : event}: ${p.orderId}, Rs ${p.amount}`, text })
    });
    if (!r.ok) throw new Error(`mail ${r.status}`);
    res.status(200).json({ received: true });
  } catch (e) {
    // YouPI tries again when this is not a 200.
    console.error('Order email failed', e.message);
    res.status(502).json({ error: 'Email failed.' });
  }
};
