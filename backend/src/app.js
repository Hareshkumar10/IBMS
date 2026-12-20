import express from "express";
import { authRouter } from "./routes/auth.js";

const app = express();

app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", authRouter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "ibms-api" });
});

app.use((req, res) => {
  res.status(404).json({
    error: "Endpoint not found.",
  });
});

app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON request body.",
    });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({
      error: "Request body is too large.",
    });
  }

  if (error.code === "P2002") {
    return res.status(409).json({
      error: "A record with these unique details already exists.",
    });
  }

  console.error("Unhandled error:", {
    name: error.name,
    code: error.code,
    type: error.type,
  });

  res.status(500).json({
    error: "Internal server error.",
  });
});

export default app;
