/**
 * Chatbot intent matching and responses for MultiVendor support.
 * Handles greetings, orders, shipping, returns, vendor, products, contact, help, etc.
 */

const GREETINGS = [
  'hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening',
  'howdy', 'hi there', 'hello there', 'greetings',
];

const ORDER_KEYWORDS = [
  'order', 'orders', 'track', 'tracking', 'status', 'placed', 'cancel order',
  'my order', 'where is my order', 'order status', 'delivery status',
];

const SHIPPING_KEYWORDS = [
  'shipping', 'shipping cost', 'delivery', 'delivery time', 'how long',
  'when will it arrive', 'shipping info', 'free shipping', 'express',
];

const RETURNS_KEYWORDS = [
  'return', 'returns', 'refund', 'refunds', 'exchange', 'send back',
  'send it back', 'not satisfied', 'wrong item', 'damaged',
];

const VENDOR_KEYWORDS = [
  'vendor', 'become a vendor', 'sell', 'selling', 'register as vendor',
  'apply', 'vendor application', 'list products', 'seller',
];

const PAYMENT_KEYWORDS = [
  'payment', 'pay', 'payments', 'card', 'credit', 'debit', 'secure',
  'how to pay', 'payment method', 'invoice', 'billing',
];

const PRODUCT_KEYWORDS = [
  'product', 'products', 'item', 'items', 'catalog', 'search', 'find product',
  'buy', 'purchase', 'shop', 'browse',
];

const ACCOUNT_KEYWORDS = [
  'account', 'profile', 'login', 'sign in', 'register', 'password',
  'forgot password', 'reset password', 'verify email', 'my account',
];

const CONTACT_KEYWORDS = [
  'contact', 'support', 'help', 'talk', 'speak', 'email', 'phone',
  'customer service', 'reach', 'get in touch', 'complaint',
];

const THANKS_KEYWORDS = [
  'thanks', 'thank you', 'thankyou', 'thx', 'appreciate', 'helpful',
];

const BYE_KEYWORDS = [
  'bye', 'goodbye', 'see you', 'later', 'have a good one',
];

const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

function getQuickReplies() {
  return [
    'Track my order',
    'Shipping & delivery',
    'Returns & refunds',
    'Become a vendor',
    'Contact support',
    'View FAQ',
  ];
}

function matchIntent(text) {
  const t = text.toLowerCase().trim();
  if (!t) return 'empty';

  if (GREETINGS.some((g) => t.startsWith(g) || t === g)) return 'greeting';
  if (ORDER_KEYWORDS.some((k) => t.includes(k))) return 'order';
  if (SHIPPING_KEYWORDS.some((k) => t.includes(k))) return 'shipping';
  if (RETURNS_KEYWORDS.some((k) => t.includes(k))) return 'returns';
  if (VENDOR_KEYWORDS.some((k) => t.includes(k))) return 'vendor';
  if (PAYMENT_KEYWORDS.some((k) => t.includes(k))) return 'payment';
  if (PRODUCT_KEYWORDS.some((k) => t.includes(k))) return 'product';
  if (ACCOUNT_KEYWORDS.some((k) => t.includes(k))) return 'account';
  if (CONTACT_KEYWORDS.some((k) => t.includes(k))) return 'contact';
  if (THANKS_KEYWORDS.some((k) => t.includes(k))) return 'thanks';
  if (BYE_KEYWORDS.some((k) => t.includes(k))) return 'bye';

  return 'unknown';
}

const RESPONSES = {
  greeting: `Hello! I'm the MultiVendor support bot. I can help you with:
• Order tracking and status
• Shipping and delivery
• Returns and refunds
• Becoming a vendor
• Payments and account
• Contact and support

What would you like to know?`,
  order: `**Order tracking & status**
You can track your order from your account: go to **Orders** in the menu (or Dashboard if you're a vendor).

If you just placed an order, it may take a few minutes to appear. Each vendor handles their own fulfilment.

Need to cancel? Check your order details — cancellation is possible before the order is shipped. For more help, visit our Help Center or contact support.`,
  shipping: `**Shipping & delivery**
Delivery times and costs depend on the vendor and your location. At checkout you'll see the options for each item.

For full details, see our Shipping page.`,
  returns: `**Returns & refunds**
Each vendor has their own return policy (you’ll see it on the product and order pages). If something’s wrong, contact us and we’ll help you sort it out.

More info: ${baseUrl}/returns`,
  vendor: `**Become a vendor**
1. Create an account and sign in.
2. Go to your dashboard and choose "Become a vendor" or apply from the registration flow.
3. Our team will review your application and get back to you.

Learn more: ${baseUrl}/vendors`,
  payment: `**Payments**
We process payments securely. Accepted methods are shown at checkout. Vendors receive their share after orders are confirmed.

For billing or invoice questions, check your account or contact support.`,
  product: `**Products & shopping**
Browse by category or use search to find what you need. Click any product for details, price, and vendor info.

Products: ${baseUrl}/products  
Vendors: ${baseUrl}/vendors`,
  account: `**Account & login**
• Sign in: ${baseUrl}/login  
• Register: ${baseUrl}/register  
• Forgot password: ${baseUrl}/forgot-password  

For email verification or profile issues, use the links above or contact support.`,
  contact: `**Contact support**
• Help Center: ${baseUrl}/help  
• FAQ: ${baseUrl}/faq  
• Contact form: ${baseUrl}/contact  

We’ll get back to you as soon as we can.`,
  thanks: `You're welcome! If you need anything else, just ask.`,
  bye: `Thanks for chatting! Have a great day.`,
  empty: `Please type a message and I’ll try to help.`,
  unknown: `I’m not sure how to help with that. You can ask about:
• **Orders** – tracking, status, cancellation  
• **Shipping** – delivery times and costs  
• **Returns** – refunds and exchanges  
• **Vendors** – how to sell on the platform  
• **Payments** – methods and security  
• **Contact** – support and FAQ  

Or open our **Help Center**: ${baseUrl}/help`,
};

/**
 * Get bot response for user message. Returns { text, quickReplies }.
 * @param {string} userMessage
 * @returns {{ text: string, quickReplies?: string[] }}
 */
export function getBotResponse(userMessage) {
  const intent = matchIntent(userMessage || '');
  const text = RESPONSES[intent] || RESPONSES.unknown;
  const quickReplies = getQuickReplies();

  return { text, quickReplies };
}

export { getQuickReplies };
