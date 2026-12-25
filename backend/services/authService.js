import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";

import pool from "../config/db.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} from "../utils/token.js";

const REFRESH_DAYS = Number(process.env.REFRESH_TOKEN_DAYS || 7);

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Creates the same GMC access-token and refresh-token session
// for password login and Google login.
const createUserSession = async (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 day'))`,
    [user.id, hashToken(refreshToken), REFRESH_DAYS]
  );

  return {
    user,
    accessToken,
    refreshToken,
  };
};

export const registerUser = async ({
  full_name,
  email,
  phone = null,
  password,
}) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone?.trim() || null;

    const existingUser = await client.query(
      `SELECT id
       FROM users
       WHERE LOWER(email) = $1
          OR ($2::varchar IS NOT NULL AND phone = $2)
       LIMIT 1`,
      [normalizedEmail, normalizedPhone]
    );

    if (existingUser.rows.length > 0) {
      throw createError(
        "Email or mobile number is already registered.",
        409
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const userResult = await client.query(
      `INSERT INTO users
       (
         full_name,
         email,
         password_hash,
         phone,
         role,
         email_verified,
         account_status
       )
       VALUES ($1, $2, $3, $4, 'member', FALSE, 'active')
       RETURNING
         id, full_name, email, phone, role, account_status, created_at`,
      [full_name, normalizedEmail, passwordHash, normalizedPhone]
    );

    const user = userResult.rows[0];

    const walletResult = await client.query(
      `INSERT INTO credit_wallets (user_id, balance)
       VALUES ($1, 10)
       RETURNING id, balance`,
      [user.id]
    );

    const wallet = walletResult.rows[0];

    await client.query(
      `INSERT INTO credit_transactions
       (
         wallet_id,
         amount,
         transaction_type,
         description,
         reference_id
       )
       VALUES ($1, 10, 'initial_bonus',
               'Initial 10 welcome credits', $2)`,
      [wallet.id, user.id]
    );

    await client.query("COMMIT");

    return {
      ...user,
      wallet_balance: wallet.balance,
    };
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      throw createError(
        "Email or mobile number is already registered.",
        409
      );
    }

    throw error;
  } finally {
    client.release();
  }
};

// Email/password login.
export const loginUser = async ({ email, password }) => {
  const result = await pool.query(
    `SELECT
       u.id,
       u.full_name,
       u.email,
       u.phone,
       u.password_hash,
       u.role,
       u.account_status,
       cw.balance AS wallet_balance
     FROM users u
     LEFT JOIN credit_wallets cw ON cw.user_id = u.id
     WHERE LOWER(u.email) = LOWER($1)
     LIMIT 1`,
    [email]
  );

  const user = result.rows[0];

  if (!user || !user.password_hash) {
    throw createError("Invalid email or password.", 401);
  }

  const passwordMatches = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!passwordMatches) {
    throw createError("Invalid email or password.", 401);
  }

  if (user.account_status !== "active") {
    throw createError("Your account is not active.", 403);
  }

  delete user.password_hash;

  return createUserSession(user);
};

// Google ID-token authentication.
export const googleLoginUser = async (idToken) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw createError(
      "Google authentication is not configured.",
      500
    );
  }

  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    payload = ticket.getPayload();
  } catch {
    throw createError("Google authentication failed.", 401);
  }

  if (
    !payload ||
    !payload.sub ||
    !payload.email ||
    payload.email_verified !== true
  ) {
    throw createError(
      "Google account email could not be verified.",
      401
    );
  }

  const googleSub = payload.sub;
  const email = payload.email.trim().toLowerCase();
  const fullName = payload.name?.trim() || email.split("@")[0];

  const client = await pool.connect();
  let user;

  try {
    await client.query("BEGIN");

    // First look for an account already linked to this Google identity.
    const googleUserResult = await client.query(
      `SELECT
         id, full_name, email, phone, role, account_status
       FROM users
       WHERE google_sub = $1
       FOR UPDATE`,
      [googleSub]
    );

    if (googleUserResult.rows.length > 0) {
      user = googleUserResult.rows[0];
    } else {
      // If the verified email already exists, link the Google identity
      // to that account instead of creating a duplicate.
      const emailUserResult = await client.query(
        `SELECT
           id, full_name, email, phone, role,
           account_status, google_sub
         FROM users
         WHERE LOWER(email) = $1
         FOR UPDATE`,
        [email]
      );

      if (emailUserResult.rows.length > 0) {
        user = emailUserResult.rows[0];

        if (
          user.google_sub &&
          user.google_sub !== googleSub
        ) {
          throw createError(
            "This email is already linked to another Google account.",
            409
          );
        }

        await client.query(
          `UPDATE users
           SET google_sub = $1,
               email_verified = TRUE,
               updated_at = NOW()
           WHERE id = $2`,
          [googleSub, user.id]
        );

        user.google_sub = googleSub;
      } else {
        // New Google account.
        // Generate an unusable random password hash because the
        // existing users schema requires password_hash to be NOT NULL.
        const randomPassword = crypto.randomBytes(32).toString("hex");
        const passwordHash = await bcrypt.hash(randomPassword, 12);

        const newUserResult = await client.query(
          `INSERT INTO users
           (
             full_name,
             email,
             password_hash,
             phone,
             role,
             email_verified,
             account_status,
             google_sub
           )
           VALUES ($1, $2, $3, NULL, 'member', TRUE, 'active', $4)
           RETURNING
             id, full_name, email, phone, role, account_status`,
          [fullName, email, passwordHash, googleSub]
        );

        user = newUserResult.rows[0];

        // Give new Google users the same welcome credits
        // as normal GMC registrations.
        const walletResult = await client.query(
          `INSERT INTO credit_wallets (user_id, balance)
           VALUES ($1, 10)
           RETURNING id, balance`,
          [user.id]
        );

        await client.query(
          `INSERT INTO credit_transactions
           (
             wallet_id,
             amount,
             transaction_type,
             description,
             reference_id
           )
           VALUES ($1, 10, 'initial_bonus',
                   'Initial 10 welcome credits', $2)`,
          [walletResult.rows[0].id, user.id]
        );

        user.wallet_balance = walletResult.rows[0].balance;
      }
    }

    if (user.account_status !== "active") {
  throw createError("Your account is not active.", 403);
}

const walletResult = await client.query(
  `SELECT balance
   FROM credit_wallets
   WHERE user_id = $1
   LIMIT 1`,
  [user.id]
);

user.wallet_balance = walletResult.rows[0]?.balance ?? 0;

await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      throw createError(
        "This Google account is already linked to another user.",
        409
      );
    }

    throw error;
  } finally {
    client.release();
  }

  return createUserSession(user);
};

// Existing refresh-token rotation.
export const refreshUserToken = async (refreshToken) => {
  let payload;

  try {
    payload = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET
    );
  } catch {
    throw createError("Invalid or expired refresh token.", 401);
  }

  if (payload.type !== "refresh") {
    throw createError("Invalid refresh token.", 401);
  }

  const tokenHash = hashToken(refreshToken);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT
         u.id, u.full_name, u.email, u.phone, u.role,
         u.account_status
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1
         AND rt.user_id = $2
         AND rt.revoked_at IS NULL
         AND rt.expires_at > NOW()
         AND u.account_status = 'active'
       FOR UPDATE OF rt`,
      [tokenHash, payload.sub]
    );

    if (!result.rows[0]) {
      throw createError("Refresh session is no longer valid.", 401);
    }

    const user = result.rows[0];

    const newRefreshToken = generateRefreshToken(user);
    const newHash = hashToken(newRefreshToken);

    const revokeResult = await client.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE token_hash = $1
         AND revoked_at IS NULL`,
      [tokenHash]
    );

    if (revokeResult.rowCount !== 1) {
      throw createError("Refresh token has already been used.", 401);
    }

    await client.query(
      `INSERT INTO refresh_tokens
       (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 day'))`,
      [user.id, newHash, REFRESH_DAYS]
    );

    await client.query("COMMIT");

    return {
      accessToken: generateAccessToken(user),
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const logoutUser = async (refreshToken) => {
  if (!refreshToken) return;

  await pool.query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE token_hash = $1
       AND revoked_at IS NULL`,
    [hashToken(refreshToken)]
  );
};