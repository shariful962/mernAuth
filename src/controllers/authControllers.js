import bcrypt from "bcryptjs";
import User from "../models/userModel.js";
import { generateOTP } from "../utils/otpGenerator.js";
import { sendEmail } from "../utils/sendEmail.js";
import { generateToken } from "../utils/generateToken.js";
import jwt from "jsonwebtoken";

// register
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ msg: "All fields are required" });
    }
    const existUser = await User.findOne({ email });
    if (existUser) {
      return res.status(400).json({ msg: "User already existed" });
    }
    const hashPassword = await bcrypt.hash(password, 10);
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    const user = await User.create({
      name,
      email,
      password: hashPassword,
      otp,
      otpExpiry,
    });
    await sendEmail({
      to: email,
      subject: "Verify OTP",
      text: `Your OTP is ${otp}`,
    });
    res
      .status(201)
      .json({ msg: "User registered successfully. Please verify your email." });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Internal server error" });
  }
};

// verify otp
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }
    if (user.isVerified) {
      return res.status(400).json({ msg: "User already verified" });
    }
    if (user.otp !== otp) {
      return res.status(400).json({ msg: "Invalid Otp" });
    }
    if (user.otpExpiry < new Date()) {
      return res.status(400).json({ msg: "otp has been expired" });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    await user.save();
    const tokens = generateToken(user);
    res.status(200).json({ msg: "User verified successfully", tokens });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Internal server error" });
  }
};

// login

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ msg: "All field are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }
    if (!user.isVerified) {
      return res.status(400).json({ msg: "Please verify your email" });
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ msg: "Invalid password" });
    }
    const tokens = generateToken(user);
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      image: user.image,
      gender: user.gender,
      phone: user.phone,
      address: user.address,
      is_block: user.is_block,
      is_subscribe: user.is_subscribe,
      date_of_birth: user.date_of_birth,
    };
    res.status(200).json({
      msg: "Login successfull",
      tokens,
      user: userData,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Internal server error" });
  }
};

//forgot password

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    user.otp = otp;
    user.otpExpiry = otpExpiry;
    await user.save();
    await sendEmail({
      to: email,
      subject: "Forgot Password",
      text: `Your OTP is ${otp}`,
    });
    res.status(200).json({ msg: "OTP sent successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Internal server error" });
  }
};

// verify forgot otp
export const verifyForgotOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    if (user.otp !== otp) {
      return res.status(400).json({ msg: "Invalid Otp" });
    }

    if (user.otpExpiry < new Date()) {
      return res.status(400).json({ msg: "otp has been expired" });
    }

    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    const resettoken = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "10m" },
    );

    res.status(200).json({ msg: "OTP verified successfully", resettoken });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Internal server error" });
  }
};

// Reset password
export const resetPassword = async (req, res) => {
  try {
    const { resettoken, newPassword, confirmNewPassword } = req.body;

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ msg: "password don't match" });
    }

    if (!resettoken || !newPassword) {
      return res
        .status(400)
        .json({ msg: "Reset token and new password are required" });
    }

    const decoded = jwt.verify(resettoken, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    const hashPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashPassword;
    await user.save();

    res.status(200).json({ msg: "Password reset successfully" });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(400).json({ msg: "Reset token has expired" });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(400).json({ msg: "Invalid reset token" });
    }
    console.log(error);
    res.status(500).json({ msg: "Internal server error" });
  }
};
