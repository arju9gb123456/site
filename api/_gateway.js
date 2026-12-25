// Picks the payment gateway from the environment. YouPI is used first when it is fully set up.
module.exports = () => {
  const e = process.env;
  if (e.YOUPI_API_URL && e.YOUPI_MERCHANT_ID && e.YOUPI_MERCHANT_KEY && e.YOUPI_WEBHOOK_SECRET) return 'youpi';
  if (e.RAZORPAY_KEY_ID && e.RAZORPAY_KEY_SECRET) return 'razorpay';
  return '';
};
