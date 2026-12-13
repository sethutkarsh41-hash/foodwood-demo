# Foodwood demo

A responsive, single-page pizza restaurant ordering demo built with plain HTML, CSS and JavaScript. There is no build step, framework, paid service or runtime animation dependency.

## Run locally

Open `index.html` in a browser, or serve this folder with any static file server.

## Experience and motion

The site uses a food-led hero, an animated ingredient orbit and flowing ribbon, a pinned desktop hero story, and a menu whose colour mood changes as visitors scroll through Classic, Veggie, Sides and Drinks.

- Native CSS animations and JavaScript handle the hero motion, section reveals, scroll progress, menu mood changes and interaction feedback.
- The hero loop pauses when it is off-screen or the document is hidden.
- `prefers-reduced-motion` disables the non-essential motion.
- Mobile uses a normal, non-pinned hero and retains native scrolling.
- Fonts and photographs load from external hosts, so those visual assets require an internet connection. The core menu, cart and checkout code is local HTML/CSS/JavaScript.

## Menu and order flow

The sample menu includes Margherita, Farmhouse, Paneer Tikka, Double Cheese, Garlic Bread, Choco Lava, Cold Coffee, Classic Fries and Garden Fresh.

- Customers can browse by category, search, add/remove quantities and review a cart.
- Checkout prepares a WhatsApp message for **+91 90052 65561**.
- The customer must tap Send in WhatsApp. This is a WhatsApp handoff, not automatic WhatsApp Business API delivery.
- The order desk stores orders in the current browser's local storage under `foodwood_orders`. It is not shared across devices and is not a production order-management backend.
- COD and UPI are payment preferences only. No payment is collected or verified.

## Photography

Food photographs are illustrative stand-ins for the demo, not photographs of Foodwood's actual kitchen or dishes. Replace them with original, properly licensed restaurant and menu photography before commercial launch.

The Garden Fresh image is by Waran R Samay under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The pizza dough photograph is by Jon Sullivan and the oven photograph by Dimitri Neyt; both are public domain. Full source links and credits are in the page footer.

## Before using for a real restaurant

Replace sample menu content, prices, branding, hours, location and photography with verified business information. Add a secure backend/database and owner authentication before treating the order desk as a live multi-device dashboard. Configure a payment provider for verified online payments and WhatsApp Business Platform for server-side notifications if automatic alerts are required.
