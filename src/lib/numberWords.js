// 1250.5 -> "One thousand two hundred fifty and 50/100", for amounts on receipts.
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = [
  [1e9, 'billion'],
  [1e6, 'million'],
  [1e3, 'thousand']
];

function underThousand(n) {
  const words = [];
  if (n >= 100) {
    words.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    words.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ''));
  } else if (n > 0) {
    words.push(ONES[n]);
  }
  return words.join(' ');
}

export function amountInWords(value) {
  const amount = Math.round(Math.abs(Number(value) || 0) * 100) / 100;
  let whole = Math.floor(amount);
  const cents = Math.round((amount - whole) * 100);
  const parts = [];
  for (const [size, name] of SCALES) {
    if (whole >= size) {
      parts.push(`${underThousand(Math.floor(whole / size))} ${name}`);
      whole %= size;
    }
  }
  if (whole > 0) parts.push(underThousand(whole));
  const text = parts.join(' ') || 'zero';
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}${cents ? ` and ${String(cents).padStart(2, '0')}/100` : ''}`;
}
