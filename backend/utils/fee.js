/**
 * Computes the consultation fee on the server.
 * Video visits receive a 20% discount (80% rounded to nearest integer).
 */
const calculateFee = (consultationFee, visitType = 'in-person') => {
  if (visitType === 'video') {
    return Math.round(0.8 * consultationFee);
  }
  return consultationFee;
};

module.exports = {
  calculateFee,
};
