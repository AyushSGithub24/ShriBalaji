export type DeliveryAddress = {
  "postal-code": string;
  "address-level2": string;
  "address-level1": string;
  "address-line1": string;
  "address-line2": string;
};

export function addressLabel(address: DeliveryAddress) {
  return [
    address["address-line1"],
    address["address-line2"],
    address["address-level2"],
    address["address-level1"],
    address["postal-code"],
  ]
    .filter(Boolean)
    .join(", ");
}
