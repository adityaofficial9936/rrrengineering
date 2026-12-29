import "dotenv/config";
import express, { ErrorRequestHandler } from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { ZodError } from "zod";
import router, { limited } from "./routes/public";
import admin, { scheduleReminders } from "./routes/admin";
const app = express();
if (process.env.PROXY_HOPS)
  app.set("trust proxy", Number(process.env.PROXY_HOPS));
app.use(
  helmet(),
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:3077").split(","),
  }),
  compression(),
  morgan(":method :status :response-time ms"),
  rateLimit({ windowMs: 60000, limit: 300, message: limited }),
  express.json({ limit: "64kb" }),
);
app.get("/readyz", (_, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});
app.use("/admin", admin);
app.use("/api/v1", router);
app.use((_, res) =>
  res.status(404).json({ success: false, data: null, message: "Not found" }),
);
const error: ErrorRequestHandler = (err, _req, res, _next) => {
  const invalid =
    err instanceof ZodError || err.status === 400 || err.status === 413;
  res.status(invalid ? 400 : 500).json({
    success: false,
    data: null,
    message: invalid ? "Invalid request" : "Server error",
  });
};
app.use(error);
mongoose.connect(process.env.MONGODB_URI!).then(() =>
  app.listen(
    Number(process.env.PORT || 5051),
    process.env.HOST || "0.0.0.0",
    () => {
      scheduleReminders();
      console.log("API ready");
    },
  ),
);
