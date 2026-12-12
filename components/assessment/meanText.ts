const decimals = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMean(mean: number) {
  return decimals.format(mean);
}

/** Only use an equals sign when the two displayed decimals are exact. */
export function meanResult(total: number, count: number) {
  const mean = total / count;
  const sign = Number(mean.toFixed(2)) === mean ? '=' : '≈';
  return sign + ' ' + formatMean(mean);
}
