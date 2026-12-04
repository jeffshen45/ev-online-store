import { useState } from 'react';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

export default function StripePaymentForm({ amount, paymentType, downPercent, onPaymentConfirmed }) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return; // Stripe.js not loaded yet

    setProcessing(true);
    setError(null);

    try {
      // 1. Ask OUR backend to create the PaymentIntent
      const res = await fetch('/api/checkout/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          paymentType,
          downPercent: paymentType === 'LOAN' ? Number(downPercent) : 0,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Could not start payment.');
      }
      const { clientSecret } = await res.json();

      // 2. Confirm the card with Stripe directly
      const card = elements.getElement(CardElement);
      const { error: stripeError, paymentIntent } =
        await stripe.confirmCardPayment(clientSecret, {
          payment_method: { card },
        });

      if (stripeError) {
        setError(stripeError.message);
        return;
      }

      if (paymentIntent.status === 'succeeded') {
        // 3. Hand the ID back to the parent — it will POST /api/checkout
        onPaymentConfirmed(paymentIntent.id);
      } else {
        setError(`Payment status: ${paymentIntent.status}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const chargedAmount = paymentType === 'LOAN'
    ? amount * Number(downPercent) / 100
    : amount;

  return (
    <div>
      <CardElement options={{ hidePostalCode: true }} />
      {error && <p className="text-red-600">{error}</p>}
      <button
          type="button"
          onClick={handlePay}
          disabled={!stripe || processing}
      >
          {processing ? 'Processing…' : `Pay $${chargedAmount.toFixed(2)}`}
      </button>
    </div>
  );
}