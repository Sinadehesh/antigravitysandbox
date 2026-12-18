// Single-file checkout & lead automation config.
// Replace these URLs with your live Gumroad, Lemon Squeezy, or Stripe Payment Links before deploying.
window.STUDIOKIT_CONFIG = {
  brandName: 'StudioKit OS',
  supportEmail: 'hello@yourdomain.com',
  checkoutSoloUrl: 'https://yourstore.lemonsqueezy.com/checkout/buy/solo-license',
  checkoutAgencyUrl: 'https://yourstore.lemonsqueezy.com/checkout/buy/agency-license',
  // Point this to your deployed marketing/lead-server.mjs endpoint, ConvertKit, Loops, or Beehiiv webhook.
  // When running locally via `npm run dev`, '/api/leads' automatically connects if lead-server is running.
  leadWebhookUrl: 'http://localhost:8787/api/leads',
  liveDemoUrl: '/product/app/index.html',
  leadMagnetUrl: './lead-magnet.html'
};
