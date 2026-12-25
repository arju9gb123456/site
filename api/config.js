// Tells the checkout page whether online payment is open. The key ID is public; the secret never leaves the server.
module.exports = (req, res) => {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(id && secret ? { key: id } : {});
};
