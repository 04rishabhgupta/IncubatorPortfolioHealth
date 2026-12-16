export { cn } from "cn";

export function formatINR(rupees: number): string {
  if (rupees >= 10000000) {
    return `₹${(rupees / 10000000).toFixed(1)} Cr`;
  } else if (rupees >= 100000) {
    return `₹${(rupees / 100000).toFixed(1)} L`;
  }
  return `₹${rupees.toLocaleString('en-IN')}`;
}

export function formatINRExact(rupees: number): string {
  return `₹${rupees.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  })}`;
}


/** "1 startup", "3 startups", "0 startups". Pass `pluralWord` for irregular plurals. */
export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${n.toLocaleString('en-IN')} ${n === 1 ? word : pluralWord}`;
}
