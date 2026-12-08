/**
 * Calculates parcel shipping charge in INR.
 * Standard: Math.round(50 + 20 * weightKg)
 * Express: Math.round((50 + 20 * weightKg) * 1.5)
 */
const calculateCharge = (weightKg, serviceType = 'standard') => {
  const base = 50 + 20 * weightKg;
  if (serviceType === 'express') {
    return Math.round(base * 1.5);
  }
  return Math.round(base);
};

module.exports = calculateCharge;
