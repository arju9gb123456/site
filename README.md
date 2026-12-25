# DigiBundle

Official website for DigiBundle: services, databases, APIs, templates and plugins.
Plain HTML, CSS and JavaScript. No build step.

## Run it

    npx serve .

## Where to change things

| What | Where |
| --- | --- |
| WhatsApp number | `WHATSAPP` at the top of `assets/js/site.js`. Then find `916260993724` and `62609 93724` in the HTML files |
| Items | `catalogue.html`: copy one `<li class="item">` and give it a new `data-id` and `data-name` |
| Suggested bundles on the home page | `index.html`: the `<ul class="picks">` lists |
| Colours, fonts, spacing | `assets/css/tokens.css` |

## Deploy

Import the repo in Vercel, choose framework "Other" and leave the build command empty.

Made by Arjun Ahirwar
