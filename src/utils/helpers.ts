export function generateVoucherCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function nowISO() {
  return new Date().toISOString();
}
