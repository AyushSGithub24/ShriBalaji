import Link from "next/link";
export const supportEmail = "shribalaji136@gmail.com";
export function Shipping() {
  return (
    <>
      <p>
        We make each order for you and dispatch it within{" "}
        <strong>2–4 business days</strong>. This is the time before your parcel
        ships. Transit time is additional.
      </p>
      <p>
        We’ll email your tracking details when your order ships. If you opt in
        to WhatsApp updates, we’ll send them there too.
      </p>
    </>
  );
}
export function Replacements() {
  return (
    <>
      <h3>Damaged or missing items</h3>
      <p>
        An unboxing video is required.{" "}
        <strong>Start recording before you open the parcel.</strong> Email{" "}
        <a
          href={
            "mailto:" + supportEmail + "?subject=Damaged%20or%20missing%20item"
          }
        >
          {supportEmail}
        </a>{" "}
        within <strong>7 days of delivery</strong> with your order number and
        the video.
      </p>
      <h3>Print defect or wrong item</h3>
      <p>
        Email clear photos to{" "}
        <a
          href={
            "mailto:" +
            supportEmail +
            "?subject=Print%20defect%20or%20wrong%20item"
          }
        >
          {supportEmail}
        </a>{" "}
        within <strong>7 days of delivery</strong>.
      </p>
      <p>All sales are otherwise final.</p>
    </>
  );
}
export function PolicyPage({ shipping = false }: { shipping?: boolean }) {
  return (
    <article className="policy-page">
      <Link href="/">← Back to shop</Link>
      <h1>{shipping ? "Shipping policy" : "Replacement policy"}</h1>
      {shipping ? (
        <>
          <Shipping />
          <h3>Before opening your parcel</h3>
          <p>
            Start recording an unboxing video before opening your parcel. You’ll
            need it for a damaged or missing item claim.
          </p>
        </>
      ) : (
        <Replacements />
      )}
      <div className="policy-links">
        <Link href={shipping ? "/replacement-policy" : "/shipping-policy"}>
          {shipping ? "Replacement policy" : "Shipping policy"} ↗
        </Link>
        <Link href="/contact">Contact us ↗</Link>
      </div>
    </article>
  );
}
