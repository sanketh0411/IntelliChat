
const pool = require("../config/db");
const sendOTPEmail = require("../services/emailService");
const bcrypt = require("bcrypt");
const { z } = require("zod");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const {
    sendOTPEmail,
    sendPasswordResetEmail
} = require("../services/emailService");

// OTP settings
const OTP_EXPIRY_MINUTES = 5;
const OTP_RESEND_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

// Registration validation
const registerSchema = z.object({
    full_name: z.string()
        .trim()
        .min(3, "Name must contain at least 3 characters")
        .max(100, "Name is too long"),

    email: z.string()
        .trim()
        .email("Please enter a valid email address")
        .max(150, "Email is too long"),

    password: z.string()
        .min(8, "Password must be at least 8 characters")
        .max(72, "Password is too long")
        .regex(/[A-Z]/, "Password must contain an uppercase letter")
        .regex(/[a-z]/, "Password must contain a lowercase letter")
        .regex(/[0-9]/, "Password must contain a number")
        .regex(/[^A-Za-z0-9]/, "Password must contain a special character")
});

// OTP verification validation
const verifyOTPSchema = z.object({
    email: z.string()
        .trim()
        .email("Please enter a valid email address"),

    otp: z.string()
        .length(6, "OTP must contain exactly 6 digits")
        .regex(/^[0-9]{6}$/, "OTP must contain only numbers")
});

// Login validation
const loginSchema = z.object({
    email: z.string()
        .trim()
        .email("Please enter a valid email address"),

    password: z.string()
        .min(1, "Password is required")
});


const forgotPasswordSchema = z.object({
    email: z.string()
        .trim()
        .email("Please enter a valid email address")
        .max(150, "Email is too long")
});

const verifyResetOTPSchema = z.object({
    token: z.string().min(1, "Reset token is required"),

    otp: z.string()
        .length(6, "OTP must contain exactly 6 digits")
        .regex(/^[0-9]{6}$/, "OTP must contain only numbers")
});

const resetPasswordSchema = z.object({
    token: z.string().min(1, "Reset token is required"),

    password: z.string()
        .min(8, "Password must be at least 8 characters")
        .max(72, "Password is too long")
        .regex(/[A-Z]/, "Password must contain an uppercase letter")
        .regex(/[a-z]/, "Password must contain a lowercase letter")
        .regex(/[0-9]/, "Password must contain a number")
        .regex(/[^A-Za-z0-9]/, "Password must contain a special character"),

    confirmPassword: z.string()
        .min(1, "Please confirm your password")
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: "Passwords do not match",
        path: ["confirmPassword"]
    }
);


// Generate a six-digit OTP
const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Securely hash OTP using HMAC
const hashOTP = (otp) => {
    if (!process.env.OTP_SECRET) {
        throw new Error("OTP_SECRET is missing from backend .env");
    }

    return crypto
        .createHmac("sha256", process.env.OTP_SECRET)
        .update(otp)
        .digest("hex");
};

// Compare OTP hashes safely
const compareOTP = (enteredOTP, storedHash) => {
    const enteredHash = Buffer.from(hashOTP(enteredOTP), "hex");
    const savedHash = Buffer.from(storedHash, "hex");

    if (enteredHash.length !== savedHash.length) {
        return false;
    }

    return crypto.timingSafeEqual(enteredHash, savedHash);
};

// Generate and send OTP
const generateAndSendOTP = async (email, fullName, passwordHash) => {
    const otp = generateOTP();
    const otpHash = hashOTP(otp);

    await pool.query(
        `INSERT INTO pending_registrations
            (full_name, email, password_hash, otp_hash, expires_at, attempts, last_sent_at)
         VALUES
            ($1, $2, $3, $4, NOW() + ($5 * INTERVAL '1 minute'), 0, NOW())
         ON CONFLICT (email)
         DO UPDATE SET
            full_name = EXCLUDED.full_name,
            password_hash = EXCLUDED.password_hash,
            otp_hash = EXCLUDED.otp_hash,
            expires_at = EXCLUDED.expires_at,
            attempts = 0,
            last_sent_at = NOW()`,
        [
            fullName,
            email,
            passwordHash,
            otpHash,
            OTP_EXPIRY_MINUTES
        ]
    );

    await sendOTPEmail(email, otp);
};

// REGISTER USER
const registerUser = async (req, res) => {
    try {
        const validation = registerSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: validation.error.issues[0].message,
                errors: validation.error.flatten().fieldErrors
            });
        }

        const { full_name, email, password } = validation.data;
        const normalizedEmail = email.toLowerCase();

        // Check whether account already exists
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE LOWER(email) = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "An account with this email already exists. Please log in."
            });
        }

        // Check OTP resend cooldown
        const pendingUser = await pool.query(
            `SELECT last_sent_at
             FROM pending_registrations
             WHERE email = $1`,
            [normalizedEmail]
        );

        if (pendingUser.rows.length > 0) {
            const lastSentAt = new Date(pendingUser.rows[0].last_sent_at);

            const elapsedSeconds = Math.floor(
                (Date.now() - lastSentAt.getTime()) / 1000
            );

            if (elapsedSeconds < OTP_RESEND_SECONDS) {
                const remainingSeconds =
                    OTP_RESEND_SECONDS - elapsedSeconds;

                return res.status(429).json({
                    message: `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
                    remainingSeconds
                });
            }
        }

        // Hash password before saving pending registration
        const passwordHash = await bcrypt.hash(password, 12);

        await generateAndSendOTP(
            normalizedEmail,
            full_name,
            passwordHash
        );

        return res.status(200).json({
            success: true,
            message: "Verification OTP sent to your email address.",
            email: normalizedEmail
        });

    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            message: "Unable to send verification email. Please try again later."
        });
    }
};

// VERIFY OTP AND CREATE ACCOUNT
const verifyOTP = async (req, res) => {
    let client;

    try {
        const validation = verifyOTPSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: validation.error.issues[0].message
            });
        }

        const { email, otp } = validation.data;
        const normalizedEmail = email.toLowerCase();

        client = await pool.connect();

        await client.query("BEGIN");

        // Lock pending registration while verifying
        const pendingResult = await client.query(
            `SELECT *
             FROM pending_registrations
             WHERE email = $1
             FOR UPDATE`,
            [normalizedEmail]
        );

        if (pendingResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "No pending registration found. Please register again."
            });
        }

        const pendingUser = pendingResult.rows[0];

        // Check OTP expiry
        if (new Date(pendingUser.expires_at).getTime() < Date.now()) {
            await client.query(
                "DELETE FROM pending_registrations WHERE email = $1",
                [normalizedEmail]
            );

            await client.query("COMMIT");

            return res.status(400).json({
                message: "Your OTP has expired. Please register again."
            });
        }

        // Check maximum attempts
        if (pendingUser.attempts >= MAX_OTP_ATTEMPTS) {
            await client.query(
                "DELETE FROM pending_registrations WHERE email = $1",
                [normalizedEmail]
            );

            await client.query("COMMIT");

            return res.status(429).json({
                message: "Maximum OTP attempts exceeded. Please register again."
            });
        }

        // Verify OTP
        if (!compareOTP(otp, pendingUser.otp_hash)) {
            const updatedAttempts = pendingUser.attempts + 1;

            if (updatedAttempts >= MAX_OTP_ATTEMPTS) {
                await client.query(
                    "DELETE FROM pending_registrations WHERE email = $1",
                    [normalizedEmail]
                );

                await client.query("COMMIT");

                return res.status(429).json({
                    message: "Maximum OTP attempts exceeded. Please register again."
                });
            }

            await client.query(
                `UPDATE pending_registrations
                 SET attempts = attempts + 1
                 WHERE email = $1`,
                [normalizedEmail]
            );

            await client.query("COMMIT");

            return res.status(400).json({
                message: `Incorrect OTP. ${MAX_OTP_ATTEMPTS - updatedAttempts} attempts remaining.`,
                remainingAttempts: MAX_OTP_ATTEMPTS - updatedAttempts
            });
        }

        // CREATE USER
        const newUser = await client.query(
            `INSERT INTO users
                (full_name, email, password_hash)
             VALUES
                ($1, $2, $3)
             RETURNING id, full_name, email`,
            [
                pendingUser.full_name,
                normalizedEmail,
                pendingUser.password_hash
            ]
        );

        // Delete pending registration after successful account creation
        await client.query(
            "DELETE FROM pending_registrations WHERE email = $1",
            [normalizedEmail]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "Email verified and account created successfully.",
            user: newUser.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("OTP verification error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "An account with this email already exists. Please log in."
            });
        }

        return res.status(500).json({
            message: "Unable to verify OTP. Please try again."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// RESEND OTP
const resendOTP = async (req, res) => {
    try {
        const emailSchema = z.object({
            email: z.string()
                .trim()
                .email("Please enter a valid email address")
        });

        const validation = emailSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: validation.error.issues[0].message
            });
        }

        const normalizedEmail = validation.data.email.toLowerCase();

        const pendingResult = await pool.query(
            `SELECT full_name, last_sent_at
             FROM pending_registrations
             WHERE email = $1`,
            [normalizedEmail]
        );

        if (pendingResult.rows.length === 0) {
            return res.status(404).json({
                message: "No pending registration found. Please register again."
            });
        }

        const pendingUser = pendingResult.rows[0];

        // Enforce 60-second cooldown
        const lastSentAt = new Date(pendingUser.last_sent_at);

        const elapsedSeconds = Math.floor(
            (Date.now() - lastSentAt.getTime()) / 1000
        );

        if (elapsedSeconds < OTP_RESEND_SECONDS) {
            const remainingSeconds =
                OTP_RESEND_SECONDS - elapsedSeconds;

            return res.status(429).json({
                message: `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
                remainingSeconds
            });
        }

        const otp = generateOTP();
        const otpHash = hashOTP(otp);

        await sendOTPEmail(normalizedEmail, otp);

        await pool.query(
            `UPDATE pending_registrations
             SET otp_hash = $1,
                 expires_at = NOW() + ($2 * INTERVAL '1 minute'),
                 attempts = 0,
                 last_sent_at = NOW()
             WHERE email = $3`,
            [
                otpHash,
                OTP_EXPIRY_MINUTES,
                normalizedEmail
            ]
        );

        return res.status(200).json({
            success: true,
            message: "A new verification OTP has been sent to your email."
        });

    } catch (error) {
        console.error("Resend OTP error:", error);

        return res.status(500).json({
            message: "Unable to resend OTP. Please try again later."
        });
    }
};

// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: validation.error.issues[0].message
            });
        }

        const { email, password } = validation.data;
        const normalizedEmail = email.toLowerCase();

        // Retrieve user details, including role and account status
        const result = await pool.query(
            `SELECT id, full_name, email, password_hash, role, is_active
             FROM users
             WHERE LOWER(email) = $1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        // Block disabled accounts
        if (!user.is_active) {
            return res.status(403).json({
                message: "Your account has been disabled. Please contact support."
            });
        }

        // Compare entered password with stored password hash
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Include role in JWT
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            message: "Unable to log in. Please try again."
        });
    }
};


const PASSWORD_RESET_EXPIRY_MINUTES = 5;

// Request password reset
const forgotPassword = async (req, res) => {
    try {
        const validation = forgotPasswordSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: validation.error.issues[0].message
            });
        }

        const email = validation.data.email.toLowerCase();

        const userResult = await pool.query(
            `SELECT id, email
             FROM users
             WHERE LOWER(email) = $1`,
            [email]
        );

        // Do not reveal whether the account exists
        if (userResult.rows.length === 0) {
            return res.status(200).json({
                success: true,
                message: "If an account exists with this email, a password-reset email has been sent."
            });
        }

        const user = userResult.rows[0];

        // Generate secure reset token and OTP
        const resetToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        const otp = generateOTP();
        const otpHash = hashOTP(otp);

        // Remove previous unused reset requests for this user
        await pool.query(
            `DELETE FROM password_reset_tokens
             WHERE user_id = $1 AND used = FALSE`,
            [user.id]
        );

        await pool.query(
            `INSERT INTO password_reset_tokens
                (user_id, token_hash, otp_hash, expires_at, attempts, used, otp_verified)
             VALUES
                ($1, $2, $3, NOW() + ($4 * INTERVAL '1 minute'), 0, FALSE, FALSE)`,
            [
                user.id,
                tokenHash,
                otpHash,
                PASSWORD_RESET_EXPIRY_MINUTES
            ]
        );

        const frontendUrl = process.env.FRONTEND_URL;

        if (!frontendUrl) {
            throw new Error("FRONTEND_URL is missing in backend environment variables");
        }

        // Use the first configured frontend origin
        const frontendOrigin = frontendUrl.split(",")[0].trim().replace(/\/$/, "");

        const resetLink =
            `${frontendOrigin}/reset-password?token=${resetToken}`;

        try {
            await sendPasswordResetEmail(user.email, otp, resetLink);
        } catch (emailError) {
            // Remove the reset request if email delivery fails
            await pool.query(
                `DELETE FROM password_reset_tokens
                 WHERE token_hash = $1`,
                [tokenHash]
            );

            throw emailError;
        }

        return res.status(200).json({
            success: true,
            message: "If an account exists with this email, a password-reset email has been sent."
        });

    } catch (error) {
        console.error("Forgot password error:", error);

        return res.status(500).json({
            message: "Unable to process your request. Please try again later."
        });
    }
};

// Verify password-reset OTP
const verifyResetOTP = async (req, res) => {
    let client;

    try {
        const validation = verifyResetOTPSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: validation.error.issues[0].message
            });
        }

        const { token, otp } = validation.data;

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        client = await pool.connect();
        await client.query("BEGIN");

        const result = await client.query(
            `SELECT *
             FROM password_reset_tokens
             WHERE token_hash = $1
             FOR UPDATE`,
            [tokenHash]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Invalid or expired password-reset link."
            });
        }

        const resetRequest = result.rows[0];

        if (
            resetRequest.used ||
            new Date(resetRequest.expires_at).getTime() < Date.now()
        ) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "This password-reset link has expired. Please request a new one."
            });
        }

        if (resetRequest.attempts >= MAX_OTP_ATTEMPTS) {
            await client.query("ROLLBACK");

            return res.status(429).json({
                message: "Maximum OTP attempts exceeded. Please request a new reset link."
            });
        }

        if (!compareOTP(otp, resetRequest.otp_hash)) {
            const updatedAttempts = resetRequest.attempts + 1;

            await client.query(
                `UPDATE password_reset_tokens
                 SET attempts = attempts + 1
                 WHERE id = $1`,
                [resetRequest.id]
            );

            await client.query("COMMIT");

            return res.status(400).json({
                message: `Incorrect OTP. ${MAX_OTP_ATTEMPTS - updatedAttempts} attempts remaining.`,
                remainingAttempts: MAX_OTP_ATTEMPTS - updatedAttempts
            });
        }

        await client.query(
            `UPDATE password_reset_tokens
             SET otp_verified = TRUE
             WHERE id = $1`,
            [resetRequest.id]
        );

        await client.query("COMMIT");

        return res.status(200).json({
            success: true,
            message: "OTP verified successfully. You can now reset your password."
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Reset OTP verification error:", error);

        return res.status(500).json({
            message: "Unable to verify OTP. Please try again."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// Save new password
const resetPassword = async (req, res) => {
    let client;

    try {
        const validation = resetPasswordSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                message: validation.error.issues[0].message
            });
        }

        const { token, password } = validation.data;

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        client = await pool.connect();
        await client.query("BEGIN");

        const result = await client.query(
            `SELECT *
             FROM password_reset_tokens
             WHERE token_hash = $1
             FOR UPDATE`,
            [tokenHash]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Invalid or expired password-reset link."
            });
        }

        const resetRequest = result.rows[0];

        if (
            resetRequest.used ||
            new Date(resetRequest.expires_at).getTime() < Date.now()
        ) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "This password-reset link has expired. Please request a new one."
            });
        }

        if (!resetRequest.otp_verified) {
            await client.query("ROLLBACK");

            return res.status(403).json({
                message: "Please verify your OTP before resetting your password."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await client.query(
            `UPDATE users
             SET password_hash = $1
             WHERE id = $2`,
            [passwordHash, resetRequest.user_id]
        );

        await client.query(
            `UPDATE password_reset_tokens
             SET used = TRUE
             WHERE id = $1`,
            [resetRequest.id]
        );

        await client.query("COMMIT");

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please log in with your new password."
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Password reset error:", error);

        return res.status(500).json({
            message: "Unable to reset password. Please try again."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


module.exports = {
    registerUser,
    verifyOTP,
    resendOTP,
    loginUser,
    forgotPassword,
    verifyResetOTP,
    resetPassword
};