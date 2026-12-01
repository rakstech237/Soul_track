// Centralized error handler — any route that calls next(err) ends up here,
// so we get consistent error responses across the whole API.
function errorHandler(err, req, res, next) {
  console.error(err.stack || err);

  const errorStatus = err.statusCode || err.status;
  const statusCode =
    Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus <= 599
      ? errorStatus
      : 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === "production"
      ? "Internal server error"
      : err.message || "Something went wrong on the server";

  res.status(statusCode).json({
    error: message,
  });
}

module.exports = errorHandler;