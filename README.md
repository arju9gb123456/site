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

## Online payment (Razorpay)

Payment needs a server, so it works on Vercel and not on GitHub Pages.

1. Import this repo in Vercel (framework "Other", no build command).
2. In Vercel, open Settings, then Environment Variables, and add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Use test keys first.
3. Redeploy. The checkout page then shows the Pay button by itself.

Never put the secret key in this repo or in a chat.
Prices charged come from `assets/data/prices.json`, not from the browser. Change a price there and in the HTML together.

## Deploy

Import the repo in Vercel, choose framework "Other" and leave the build command empty.

Made by DigiBundle
