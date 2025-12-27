import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";
import { sendResponse } from "../utils/sendResponse.js";

// ----- HELPER FUNCTIONS -----

const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRY || "15m",
  });
};

const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRY || "7d",
  });
};

const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// ----- LOGIN -----

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate input
  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  // Find user
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  // Check password
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new AppError("Invalid credentials", 401);
  }

  // Check if account is active/verified
  if (!user.isActive) {
    throw new AppError("Account is disabled", 403);
  }

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token to database
  user.refreshToken = refreshToken;
  await user.save();

  // Set refresh token in httpOnly cookie
  setRefreshTokenCookie(res, refreshToken);

  // Send response
  return sendResponse(res, 200, "Login successful", {
    accessToken,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
    },
  });
});

// ----- REFRESH TOKEN -----

export const refreshToken = asyncHandler(async (req, res) => {
  // Get refresh token from cookie
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    throw new AppError("Refresh token not found", 401);
  }

  // Verify refresh token
  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

  // Find user
  const user = await User.findById(decoded.userId);

  if (!user) {
    throw new AppError("User not found", 401);
  }

  // Check if refresh token matches
  if (user.refreshToken !== refreshToken) {
    throw new AppError("Invalid refresh token", 401);
  }

  // Check if account is active
  if (!user.isActive) {
    throw new AppError("Account is disabled", 403);
  }

  // Generate new tokens
  const newAccessToken = generateAccessToken(user._id);
  const newRefreshToken = generateRefreshToken(user._id);

  // Update refresh token in database
  user.refreshToken = newRefreshToken;
  await user.save();

  // Set new refresh token in cookie
  setRefreshTokenCookie(res, newRefreshToken);

  // Send response
  return sendResponse(res, 200, "Token refreshed successfully", {
    accessToken: newAccessToken,
  });
});

// ----- LOGOUT -----

export const logout = asyncHandler(async (req, res) => {
  const userId = req.user?.id;

  if (userId) {
    // Clear refresh token from database
    await User.findByIdAndUpdate(userId, { refreshToken: null });
  }

  // Clear cookie
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  return sendResponse(res, 200, "Logout successful");
});
