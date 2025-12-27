// middlewares/errorHandler.js
import AppError from "../utils/AppError.js";

export default function errorHandler(err, req, res, next) {
  console.error("ERROR:", {
    message: err.message,
    stack: err.stack,
    path: req.originalUrl,
    method: req.method,
    user: req.user?.id || "unauthenticated",
    timestamp: new Date().toISOString(),
  });

  // Convert unknown errors to operational ones
  if (!err.isOperational) {
    err = new AppError("Something went wrong", 500);
  }

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    err = new AppError("Invalid ID format", 400);
  }

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    const msg = Object.values(err.errors)
      .map((el) => el.message)
      .join(", ");
    err = new AppError(msg, 400);
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    err = new AppError(`${field} already exists`, 409);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    err = new AppError("Invalid token. Please log in again.", 401);
  }
  if (err.name === "TokenExpiredError") {
    err = new AppError("Token expired. Please log in again.", 401);
  }

  // Final response with consistent format
  const statusCode = err.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    statusCode, // Add this for consistency
    message: err.message,
  });
}
