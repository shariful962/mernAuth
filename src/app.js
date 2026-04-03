import express from "express";
import cors from "cors";
import morgan from "morgan";
import authRoutes from "./routes/authRoutes.js";

const app = express();

// middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// routes
app.use("/api/auth", authRoutes);

// health check route
app.get("/", (req, res) => {
  res.send(`Welcome to ${process.env.APP_NAME}`);
});

export default app;
