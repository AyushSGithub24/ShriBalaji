import Link from "next/link";
import { AnalyticsSettings } from "@/components/shop-analytics";
import { supportEmail } from "@/components/policies";

export const metadata = {
  title: "Privacy policy | Princorr",
  description:
    "How Princorr handles account details, orders, artwork uploads and optional shop analytics.",
};

export default function PrivacyPolicy() {
  return (
    <article className="policy-page">
      <Link href="/">← Back to shop</Link>
      <h1>Privacy policy</h1>
      <p>
        This policy explains how Princorr handles your information when you
        browse, create an account, order a print or contact us.
      </p>

      <h2>Accounts and Google sign-in</h2>
      <p>
        When you register with an email and password, we store your name, email,
        mobile number and a password hash. If you choose Google sign-in, we
        receive your Google account ID, name and verified email. We use these
        details to sign you in, help you fill in checkout and link your Google
        and Princorr accounts when you request it. Princorr does not request
        access to your Gmail, Drive files or contacts.
      </p>

      <h2>Orders and delivery</h2>
      <p>
        At checkout we collect your recipient details, delivery address, items,
        personalisation and payment choice. We use them to make and deliver your
        order, show its status and handle support requests. If you order while
        signed in, your order history and previous delivery addresses are
        available when you sign in again.
      </p>
      <p>
        We share the information needed to deliver an order with the courier
        handling it. Where online payments are available, Razorpay processes the
        payment details. Princorr keeps order and payment references and
        confirmation status. We don’t store full card numbers or security codes.
        Where enabled, Resend delivers shipment emails, and Twilio sends
        WhatsApp updates if you select that option.
      </p>

      <h2>Uploaded artwork</h2>
      <p>
        When you place a custom order, we store the artwork, logos or print
        proofs you submit so authorised staff can produce and support that
        order. Customer attachments are kept in private Cloudflare R2 storage
        and downloaded through short-lived links. Wall photos used only to
        preview artwork stay on your device.
      </p>

      <h2>Cookies, browser storage and analytics</h2>
      <p>
        We use essential cookies to keep you signed in and protect the sign-in
        process. Browser storage remembers your bag, unfinished design files,
        colour preference and analytics choice. If you allow analytics, we
        record page visits, selected clicks, campaign tags and checkout steps
        using a session identifier. We do not record screens or the information
        you type in forms for analytics.
      </p>
      <p>
        Use the <AnalyticsSettings /> button here or in the footer to change
        your choice for future browsing.
      </p>

      <h2>Storage and retention</h2>
      <p>
        Princorr uses Neon Postgres for shop records and Cloudflare R2 for
        files. We keep information as needed to run your account, fulfil orders,
        handle returns or disputes, and meet applicable record-keeping
        obligations. We do not sell your personal information.
      </p>

      <h2>Your information and contact</h2>
      <p>
        You can request access to or a copy of your information, ask for
        corrections or deletion, or raise a privacy concern. Email{" "}
        <a
          href={
            "mailto:" + supportEmail + "?subject=Princorr%20privacy%20request"
          }
        >
          {supportEmail}
        </a>
        . We may ask you to verify your identity. We may need to retain some
        information for outstanding orders or legal obligations.
      </p>
    </article>
  );
}
