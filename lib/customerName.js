export function customerName(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

export function customerNameKey(value) {
  return customerName(value).toLowerCase();
}
