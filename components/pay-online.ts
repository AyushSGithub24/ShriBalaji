"use client";

export type OnlinePayment = {
  key: string;
  orderId: string;
  amount: number;
  mode: "test" | "live";
};
type Result = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};
type CheckoutInstance = { open: () => void };
type Options = {
  key: string;
  order_id: string;
  amount: number;
  currency: "INR";
  name: string;
  prefill: { name: string; email: string; contact: string };
  handler: (result: Result) => void;
  modal: { ondismiss: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: Options) => CheckoutInstance;
  }
}

export async function payOnline(
  id: string,
  payment: OnlinePayment,
  form: FormData,
) {
  if (!window.Razorpay) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      const timeout = window.setTimeout(() => {
        script.remove();
        reject(
          Error("Payment window took too long to load. Please try again."),
        );
      }, 12000);
      script.onload = () => {
        clearTimeout(timeout);
        resolve();
      };
      script.onerror = () => {
        clearTimeout(timeout);
        script.remove();
        reject(Error("Could not load Razorpay. Please try again."));
      };
      document.head.append(script);
    });
  }
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw Error("Razorpay is unavailable.");

  const result = await new Promise<Result>((resolve, reject) => {
    const checkout = new Razorpay({
      key: payment.key,
      order_id: payment.orderId,
      amount: payment.amount,
      currency: "INR",
      name: "Princorr",
      prefill: {
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        contact: "+91" + form.get("tel"),
      },
      handler: resolve,
      modal: {
        ondismiss: () =>
          reject(
            Error(
              "Payment window closed. Use the same checkout details to try again.",
            ),
          ),
      },
    });
    checkout.open();
  });

  const response = await fetch("/api/payment/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, ...result }),
  });
  if (!response.ok)
    throw Error(
      "Payment confirmation is pending. Use the same checkout details and retry to check its status before paying again.",
    );
}
