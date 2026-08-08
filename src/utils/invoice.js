export function calcItemAmount(item) {
  const qty = parseFloat(item.qty) || 0;
  const price = parseFloat(item.price) || 0;
  return qty * price;
}

export function calcItemGst(item) {
  const rate = parseFloat(item.gstRate) || 0;
  return (calcItemAmount(item) * rate) / 100;
}

export function calcTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + calcItemAmount(item), 0);
  const totalGst = items.reduce((sum, item) => sum + calcItemGst(item), 0);
  const cgst = totalGst / 2;
  const sgst = totalGst / 2;
  const grandTotal = subtotal + totalGst;
  return { subtotal, totalGst, cgst, sgst, grandTotal };
}

export function formatCurrency(value) {
  return `₹${(Math.round(value * 100) / 100).toFixed(2)}`;
}

export function generateInvoiceNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(100 + Math.random() * 900);
  return `INV-${y}${m}${d}-${rand}`;
}

export function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
