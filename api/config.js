// Tells the checkout page which gateway is open. Secrets never leave the server.
const gateway = require('./_gateway');

module.exports = (req, res) => {
  const via = gateway();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(via === 'razorpay' ? { via, key: process.env.RAZORPAY_KEY_ID } : { via });
};
