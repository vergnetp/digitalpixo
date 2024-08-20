/**
 * Return a stringified version of the amount
 * @param {Number} amount any number e.g. 1423.121
 * @param {Number} nbDigits number of digit in the fraction (default to zero) e.g 2 to return 1,423.12
 * @param {String} currency ISO currency symbol to output (default to null) e.g. 'GBP' to return 1,423.12 £
 * @returns nicely formatted amount
 */
export const formatAmount = (amount, nbDigits = 0, currency = null) => {
  if (currency) {
    currency = currency.toUpperCase();
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: nbDigits,
    }).format(amount);
  } else {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: nbDigits,
    }).format(amount);
  }
};