# DigiBundle

Official website for DigiBundle: services, databases, APIs, templates and plugins.
Plain HTML, CSS and JavaScript. No build step.

## Run it

    npx serve .

## Where to change things

| What | Where |
| --- | --- |
| Help email | Find `digibundle@gmail.com` in the HTML files and `assets/js/site.js` |
| Items and prices | The category page and `pricing.html`: change the price text, `data-price` and `assets/data/prices.json` together. Suggested bundles are in `index.html` |
| Suggested bundles on the home page | `index.html`: the `<ul class="picks">` lists |
| Colours, fonts, spacing | `assets/css/tokens.css` |

## Online payment (YouPI PG)

YouPI PG (https://github.com/youpi-pg/YouPI-PG) runs on its own server. This site only talks to it. None of its code is copied here.

1. Host YouPI on a server that stays on and keeps its disk (a small VPS). Set the UPI ID and business name in its admin panel, and link WhatsApp for the login code.
2. In the YouPI `.env`, set `YOUPI_ALLOWED_RETURN_ORIGINS` to this site's address and `YOUPI_ALLOWED_ORIGINS` to the checkout address. Set your own `DEFAULT_TRUST_BADGE_TEXT` and sub-banner text, because its default text claims "500+ orders last month".
3. In the YouPI admin, set the webhook to `https://YOUR-SITE/api/youpi-webhook`.
4. In Vercel, add `YOUPI_API_URL`, `YOUPI_MERCHANT_ID`, `YOUPI_MERCHANT_KEY`, `YOUPI_WEBHOOK_SECRET` and `RESEND_API_KEY` (order emails). Redeploy.

A UTR is only the customer's word. Deliver only after you see the money in the bank.
YouPI calls itself experimental and not approved by NPCI or any bank. If its settings are absent, the site uses Razorpay.

## Online payment (Razorpay)

Payment needs a server, so it works on Vercel and not on GitHub Pages.

1. Import this repo in Vercel (framework "Other", no build command).
2. In Vercel, open Settings, then Environment Variables, and add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Use test keys first.
3. Redeploy. The checkout page then shows the Pay button by itself.

Never put the secret key in this repo or in a chat.
Prices charged come from `assets/data/prices.json`, not from the browser. Change a price there and in the HTML together.

## Deploy

## GST

DigiBundle has no GST number yet, so `gstin` in `assets/js/invoice.js` is empty and no GST is charged.
When you have your own number, put it in the invoice maker. Then add `gstin`, `legal` and `address` in `assets/js/invoice.js`, and `GSTIN` at the top of `assets/js/site.js` for the footer.
SAC codes are in `assets/data/prices.json`. Ask your CA to confirm them.

## Vercel

Import the repo in Vercel, choose framework "Other" and leave the build command empty.

Made by DigiBundle
