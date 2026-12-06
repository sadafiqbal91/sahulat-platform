function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || error.status || 500;
  res.status(statusCode).json({
    success: false,
    message: error.message || "Server error",
  });
}

module.exports = errorHandler;
