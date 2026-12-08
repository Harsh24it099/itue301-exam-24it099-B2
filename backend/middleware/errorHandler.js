/**
 * Centralized Express error handler.
 * Never exposes stack traces to clients.
 * Maps Mongoose ValidationError -> 400, duplicate key (11000) -> 409, CastError -> 400.
 */
const errorHandler = (err, req, res, next) => {
  // Mongoose schema validation failure
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; '),
      errors: messages,
    });
  }

  // MongoDB duplicate key error (e.g. unique email or appointmentNo)
  if (err.code === 11000) {
    const field = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}.`,
    });
  }

  // Invalid ObjectId or type cast error
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
};

module.exports = errorHandler;
