import express from "express";
import {
  registerUser,
  verifyOtp,
  loginUser,
  forgotPassword,
  verifyForgotOtp,
  resetPassword,
} from "../controllers/authControllers.js";

const router = express.Router();
router.post("/register", registerUser);
router.post("/verify-otp", verifyOtp);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/verify-forgot-otp", verifyForgotOtp);
router.post("/reset-password", resetPassword);

export default router;
