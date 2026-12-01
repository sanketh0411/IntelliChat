
const pool = require("../config/db");
const bcrypt = require("bcrypt");
const { z } = require("zod");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendOTPEmail = require("../services/emailService");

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

module.exports = {
    registerUser,
    verifyOTP,
    resendOTP,
    loginUser
};
