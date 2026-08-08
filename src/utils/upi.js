export function buildUpiString({ upiId, payeeName, amount, invoiceNumber }) {
  if (!upiId) return '';
  const params = new URLSearchParams();
  params.set('pa', upiId.trim());
  params.set('pn', (payeeName || 'Merchant').trim());
  if (amount > 0) params.set('am', amount.toFixed(2));
  params.set('cu', 'INR');
  if (invoiceNumber) params.set('tn', invoiceNumber);
  return `upi://pay?${params.toString()}`;
}
