
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const pool = require("../config/db");
const bcrypt = require("bcrypt");

// ==========================================
// GET USER PROFILE
// GET /api/users/profile
// ==========================================
router.get("/profile", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, full_name, email, created_at
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Profile Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// ==========================================
// UPDATE USER PROFILE
// PUT /api/users/profile
// ==========================================
router.put("/profile", authenticateToken, async (req, res) => {
    try {
        const { full_name, email } = req.body;

        if (
            typeof full_name !== "string" ||
            typeof email !== "string" ||
            !full_name.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid name and email"
            });
        }

        if (full_name.trim().length < 3 || full_name.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 3 to 100 characters"
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET full_name = $1, email = $2
             WHERE id = $3
             RETURNING id, full_name, email, created_at`,
            [
                full_name.trim(),
                email.trim().toLowerCase(),
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "This email is already registered"
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// ==========================================
// CHANGE PASSWORD
// PUT /api/users/change-password
// ==========================================
router.put("/change-password", authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide both passwords"
            });
        }

        if (newPassword.length < 8 || newPassword.length > 128) {
            return res.status(400).json({
                success: false,
                message: "New password must contain 8 to 128 characters"
            });
        }

        const result = await pool.query(
            "SELECT password_hash FROM users WHERE id = $1",
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            result.rows[0].password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        await pool.query(
            `UPDATE users
             SET password_hash = $1
             WHERE id = $2`,
            [hashedPassword, req.user.id]
        );

        res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("Change Password Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// ==========================================
// GET USER PREFERENCES
// GET /api/users/preferences
// ==========================================
router.get("/preferences", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `INSERT INTO user_preferences (user_id)
             VALUES ($1)
             ON CONFLICT (user_id) DO NOTHING`,
            [req.user.id]
        );

        const preferences = await pool.query(
            `SELECT theme, voice_enabled, sound_enabled
             FROM user_preferences
             WHERE user_id = $1`,
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            preferences: preferences.rows[0]
        });

    } catch (error) {
        console.error("Get Preferences Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// ==========================================
// UPDATE USER PREFERENCES
// PUT /api/users/preferences
// ==========================================
router.put("/preferences", authenticateToken, async (req, res) => {
    try {
        const {
            theme,
            voice_enabled,
            sound_enabled
        } = req.body;

        if (
            theme !== undefined &&
            !["light", "dark"].includes(theme)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid theme selection"
            });
        }

        if (
            voice_enabled !== undefined &&
            typeof voice_enabled !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid voice preference"
            });
        }

        if (
            sound_enabled !== undefined &&
            typeof sound_enabled !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid sound preference"
            });
        }

        await pool.query(
            `INSERT INTO user_preferences
                (user_id, theme, voice_enabled, sound_enabled)
             VALUES (
                $1,
                COALESCE($2, 'dark'),
                COALESCE($3, FALSE),
                COALESCE($4, TRUE)
             )
             ON CONFLICT (user_id)
             DO UPDATE SET
                theme = COALESCE($2, user_preferences.theme),
                voice_enabled = COALESCE($3, user_preferences.voice_enabled),
                sound_enabled = COALESCE($4, user_preferences.sound_enabled),
                updated_at = CURRENT_TIMESTAMP`,
            [
                req.user.id,
                theme ?? null,
                voice_enabled ?? null,
                sound_enabled ?? null
            ]
        );

        const result = await pool.query(
            `SELECT theme, voice_enabled, sound_enabled
             FROM user_preferences
             WHERE user_id = $1`,
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            message: "Preferences updated successfully",
            preferences: result.rows[0]
        });

    } catch (error) {
        console.error("Update Preferences Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// ==========================================
// DELETE USER ACCOUNT
// DELETE /api/users/account
// ==========================================
router.delete("/account", authenticateToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const { password } = req.body;

        if (typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "Password is required to delete your account"
            });
        }

        await client.query("BEGIN");

        const userResult = await client.query(
            "SELECT password_hash FROM users WHERE id = $1 FOR UPDATE",
            [req.user.id]
        );

        if (userResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            userResult.rows[0].password_hash
        );

        if (!isPasswordValid) {
            await client.query("ROLLBACK");

            return res.status(401).json({
                success: false,
                message: "Incorrect password"
            });
        }

        // Delete messages belonging to this user's conversations
        await client.query(
            `DELETE FROM messages
             WHERE conversation_id IN (
                SELECT id FROM conversations WHERE user_id = $1
             )`,
            [req.user.id]
        );

        // Delete conversations
        await client.query(
            "DELETE FROM conversations WHERE user_id = $1",
            [req.user.id]
        );

        // Delete preferences
        await client.query(
            "DELETE FROM user_preferences WHERE user_id = $1",
            [req.user.id]
        );

        // Delete user
        await client.query(
            "DELETE FROM users WHERE id = $1",
            [req.user.id]
        );

        await client.query("COMMIT");

        res.status(200).json({
            success: true,
            message: "Account deleted successfully"
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Delete Account Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete account"
        });

    } finally {
        client.release();
    }
});

module.exports = router;
