# Foodwood demo

A responsive, single-page restaurant ordering demo built with plain HTML, CSS and JavaScript. No build step or paid hosting is required.

## Run locally
Open `index.html` in a browser, or serve this folder with any static file server.

## Deploy free
Upload the folder to a GitHub repository and connect it to Cloudflare Pages, using the repository root as the output directory. No build command is needed. The free `*.pages.dev` address is suitable for a demo, subject to Cloudflare's current plan limits and name availability.


## Experience and motion

The homepage uses a food-led poster hero and a scroll-led menu. The page atmosphere shifts as visitors move through the Classic, Veggie, Sides and Drinks sections.

- **GSAP + ScrollTrigger** orchestrate the hero entrance, image parallax and section reveals.
- **Lenis** provides smooth scrolling and is synchronized with GSAP ScrollTrigger.
- The motion respects `prefers-reduced-motion`; native scrolling remains the fallback if the optional libraries fail to load.
- These libraries are loaded from public CDNs, so the animated enhancements require an internet connection. The menu, cart and WhatsApp order handoff remain plain HTML/CSS/JavaScript.

## Order flow
- Customers browse a sample menu, add/remove quantities, and enter delivery details.
- Checkout opens a prefilled WhatsApp message addressed to **+91 90052 65561**.
- The customer must tap Send in WhatsApp. This is a WhatsApp handoff, not automatic WhatsApp Business API delivery.
- The demo order desk stores orders in the current browser's local storage only. It is not shared across devices and is not a production order-management backend.
- COD and UPI are payment preferences. No payment is collected or verified. A real UPI checkout needs a merchant UPI/payment integration.

## Before using for a real cafe
Replace the sample menu, prices, branding and food images. Add a secure backend/database and owner authentication before treating the order desk as a live multi-device dashboard. Configure a payment provider for verified online payments and WhatsApp Business Platform for server-side notifications if automatic alerts are required.
