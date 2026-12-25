import { z } from "zod";

import {
  registerUser,
  loginUser,
  googleLoginUser,
  refreshUserToken,
  logoutUser,
} from "../services/authService.js";

import pool from "../config/db.js";

const registerSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  phone: z.union([
    z.string().trim().regex(
      /^\+?[1-9]\d{9,14}$/,
      "Enter a valid mobile number"
    ),
    z.literal(""),
    z.null(),
  ]).optional(),
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(1).max(72),
});

const googleSchema = z.object({
  credential: z.string().min(1),
});

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
};

const setRefreshCookie = (res, token) => {
  res.cookie("refreshToken", token, {
    ...cookieOptions,
    maxAge:
      Number(process.env.REFRESH_TOKEN_DAYS || 7) *
      24 *
      60 *
      60 *
      1000,
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie("refreshToken", cookieOptions);
};


const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone: z.union([
    z.string().trim().regex(
      /^\+?[1-9]\d{9,14}$/,
      "Enter a valid mobile number"
    ),
    z.literal(""),
    z.null(),
  ]).optional(),
});

export const updateProfile = async (req, res, next) => {
  try {
    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Please check your profile details.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { full_name, phone } = validation.data;

    const normalizedPhone = phone || null;

    const result = await pool.query(
      `UPDATE users
       SET full_name = $1,
           phone = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING
         id, full_name, email, phone, role,
         account_status, created_at, updated_at`,
      [full_name, normalizedPhone, req.user.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This mobile number is already associated with another account.",
      });
    }

    next(error);
  }
};

export const register = async (req, res, next) => {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Please check your registration details.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const user = await registerUser({
      ...validation.data,
      phone: validation.data.phone || null,
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful. You can now log in.",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address and password.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const result = await loginUser(validation.data);

    setRefreshCookie(res, result.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
};

// Google sign-in / registration.
export const googleLogin = async (req, res, next) => {
  try {
    const validation = googleSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Google credential is missing.",
      });
    }

    const result = await googleLoginUser(
      validation.data.credential
    );

    setRefreshCookie(res, result.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Google sign-in successful.",
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Refresh token is missing.",
      });
    }

    const result = await refreshUserToken(token);

    setRefreshCookie(res, result.refreshToken);

    return res.status(200).json({
      success: true,
      accessToken: result.accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await logoutUser(req.cookies?.refreshToken);
    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         u.id, u.full_name, u.email, u.phone, u.role,
         u.account_status, u.created_at,
         cw.balance AS wallet_balance
       FROM users u
       LEFT JOIN credit_wallets cw ON cw.user_id = u.id
       WHERE u.id = $1
       LIMIT 1`,
      [req.user.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};