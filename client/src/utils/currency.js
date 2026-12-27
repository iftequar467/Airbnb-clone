const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount, { decimals = false } = {}) {
  const value = Number(amount) || 0;
  return decimals ? inrDecimalFormatter.format(value) : inrFormatter.format(Math.round(value));
}
