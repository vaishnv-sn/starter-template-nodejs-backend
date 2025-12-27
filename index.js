import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import compression from "compression";
import morgan from "morgan";
import mongoose from "mongoose";

import authRoute from "./routes/auth.route.js";

import errorHandler from "./middlewares/errorHandler.js";
import connectDB from "./config/db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT;

// ----- DB CONNECTION -----

connectDB();

// ----- SECURITY -----
app.use(helmet());
app.use(compression());

// ----- CORS -----
const allowedOrigins = (process.env.ALLOWED_ORIGIN ?? "")
  .split(",")
  .filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

// ----- RATE LIMITING -----
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
  })
);

// ----- PARSERS -----
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("combined"));

// ----- ROUTES -----
app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));
app.use("/api/v1/auth", authRoute);

// ----- 404 HANDLER -----
// Remove the "*" path and just use app.use() without path
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// ----- ERROR HANDLER -----
app.use(errorHandler);

// ----- SERVER START -----
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
  process.exit(1);
});

process.on("SIGINT", () => {
  mongoose.connection.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  mongoose.connection.close();
});
