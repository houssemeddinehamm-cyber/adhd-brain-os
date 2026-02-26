// ============================================================
// STRIPE CHECKOUT SESSION — Cloudflare Pages Function
// ============================================================
// Route: POST /api/create-checkout-session
//
// SETUP:
// 1. Go to Cloudflare Dashboard → Pages → Your Project → Settings
// 2. Click "Environment variables"
// 3. Add: STRIPE_SECRET_KEY = sk_test_your_key_here
// 4. For production, use your LIVE key: sk_live_xxx
// 5. Redeploy after adding variables
// ============================================================

export async function onRequestPost(context) {
  const { env } = context;

  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  // Get secret key from environment variable
  const STRIPE_SECRET_KEY = env.STRIPE_SECRET_KEY;

  if (!STRIPE_SECRET_KEY) {
    return new Response(
      JSON.stringify({ 
        error: 'Payment system not configured. Please set STRIPE_SECRET_KEY in Cloudflare Pages environment variables.' 
      }),
      { status: 500, headers }
    );
  }

  // Get the site URL
  const url = new URL(context.request.url);
  const siteUrl = `${url.protocol}//${url.host}`;

  try {
    // Create Stripe Checkout Session via REST API
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][product_data][name]': 'ADHD Brain OS Pro — Lifetime Access',
        'line_items[0][price_data][product_data][description]': 'The all-in-one ADHD productivity system. Tasks, habits, focus timer, finance tracker, brain dumps & more. One-time payment, lifetime access.',
        'line_items[0][price_data][unit_amount]': '2900',
        'line_items[0][quantity]': '1',
        'mode': 'payment',
        'success_url': `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`,
        'cancel_url': `${siteUrl}/#pricing`,
        'payment_method_types[0]': 'card',
        'customer_creation': 'always',
      }).toString(),
    });

    const session = await response.json();

    // Check for Stripe API errors
    if (session.error) {
      console.error('Stripe API error:', session.error);
      return new Response(
        JSON.stringify({ error: session.error.message }),
        { status: 400, headers }
      );
    }

    // Return the checkout URL
    return new Response(
      JSON.stringify({ url: session.url, id: session.id }),
      { status: 200, headers }
    );

  } catch (error) {
    console.error('Function error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error: ' + error.message }),
      { status: 500, headers }
    );
  }
}

// Handle OPTIONS preflight requests
export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    }
  });
}
