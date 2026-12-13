# Foodwood

A single-page Italian editorial restaurant experience built with semantic HTML, CSS and vanilla JavaScript.

## Run locally

Open `index.html` in a browser or serve the repository with any static file server. No build step or framework is required.

## Website

- Italian editorial direction inspired by the supplied Kairyu restaurant reference: parchment surfaces, tomato red, trattoria green, oversized serif typography and a photo-led hero.
- A continuously orbiting pizza-slice illustration and moving food ticker, with reduced-motion fallbacks.
- Photo-led hero and a clear menu-first path.
- Visit/about section, nine menu items, a food story section and a final ordering call to action.
- Responsive navigation, category filters and menu search.
- Cart quantity controls and checkout form.
- Checkout prepares an order summary and opens WhatsApp for **+91 90052 65561**. The customer must press Send in WhatsApp.
- Orders are stored in the current browser's local storage under `foodwood_orders`. This is local demo storage, not a shared production order database.
- COD and UPI are recorded as payment preferences only. No payment is processed or verified.
- Uses Lenis for primary-page smooth scrolling and GSAP + ScrollTrigger for entrance and scroll-reveal motion. A continuous pizza-slice orbit and editorial ticker run in standard-motion mode; both become static when `prefers-reduced-motion` is enabled.
- Motion libraries are loaded from jsDelivr CDN; if they fail to load, core content, navigation, menu, cart and checkout remain usable.

## Menu

Margherita ₹199, Farmhouse ₹279, Paneer Tikka ₹299, Double Cheese ₹259, Garlic Bread ₹119, Choco Lava ₹99, Cold Coffee ₹109, Classic Fries ₹89 and Garden Fresh ₹249.

## Photography

The images are illustrative stand-ins, not verified photographs of Foodwood's actual dishes or kitchen. Replace them with the restaurant's own properly licensed photography before launch. Photography credits and source links are shown in the footer.

## Before production

Verify all prices, descriptions, availability, location, opening hours and delivery coverage. Add a secure server-side order database, owner authentication, validated payment integration and appropriate WhatsApp Business integration before relying on this as a live ordering system.
