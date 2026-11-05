import { activeMessages } from '@/i18n/runtime';
import type { GatewayCheckout } from '@/types/api';
import { liveColor } from '@/site/theme';

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, cb: () => void) => void };
  }
}

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(activeMessages().razorpay.loadFailed));
    document.body.appendChild(script);
  });
}

/** Opens Razorpay Checkout for a server-created order. Resolves with the signed result, rejects if dismissed. */
export async function payWithRazorpay(checkout: GatewayCheckout, description: string): Promise<RazorpaySuccess> {
  await loadScript();
  return new Promise((resolve, reject) => {
    const instance = new window.Razorpay!({
      key: checkout.keyId,
      order_id: checkout.orderId,
      amount: checkout.amountPaise,
      currency: checkout.currency,
      name: 'MittiMoney',
      description,
      prefill: { name: checkout.name, email: checkout.email, contact: checkout.contact },
      theme: { color: liveColor('ink') },
      handler: (result: RazorpaySuccess) => resolve(result),
      modal: { ondismiss: () => reject(new Error(activeMessages().razorpay.closed)) },
    });
    instance.on('payment.failed', () => reject(new Error(activeMessages().razorpay.failed)));
    instance.open();
  });
}
