
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const requireAdmin = authenticateToken.requireAdmin;

// All admin routes require authentication and admin privileges
router.use(authenticateToken, requireAdmin);

// ADMIN DASHBOARD STATISTICS
router.get("/stats", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM users)::int AS total_users,
                (SELECT COUNT(*) FROM conversations)::int AS total_conversations,
                (SELECT COUNT(*) FROM messages)::int AS total_messages,
                (SELECT COUNT(*) FROM users WHERE is_active = TRUE)::int AS active_users,
                (SELECT COUNT(*) FROM users WHERE is_active = FALSE)::int AS disabled_users
        `);

        return res.json({
            success: true,
            stats: result.rows[0]
        });

    } catch (error) {
        console.error("Admin stats error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load dashboard statistics."
        });
    }
});

// GET ALL USERS
router.get("/users", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                id,
                full_name,
                email,
                role,
                is_active,
                created_at
            FROM users
            ORDER BY created_at DESC
        `);

        return res.json({
            success: true,
            users: result.rows
        });

    } catch (error) {
        console.error("Admin users error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load users."
        });
    }
});

// ENABLE OR DISABLE USER
router.patch("/users/:id/status", async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const { is_active } = req.body;

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        if (typeof is_active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "is_active must be true or false."
            });
        }

        if (Number(req.user.id) === userId) {
            return res.status(400).json({
                success: false,
                message: "You cannot disable your own admin account."
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET is_active = $1
             WHERE id = $2 AND role != 'admin'
             RETURNING id, full_name, email, is_active`,
            [is_active, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found or cannot modify an admin account."
            });
        }

        return res.json({
            success: true,
            message: is_active
                ? "User account enabled successfully."
                : "User account disabled successfully.",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Admin user status error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update user status."
        });
    }
});

// DELETE USER
router.delete("/users/:id", async (req, res) => {
    try {
        const userId = Number(req.params.id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        if (Number(req.user.id) === userId) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own admin account."
            });
        }

        const result = await pool.query(
            `DELETE FROM users
             WHERE id = $1 AND role != 'admin'
             RETURNING id`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found or cannot delete an admin account."
            });
        }

        return res.json({
            success: true,
            message: "User deleted successfully."
        });

    } catch (error) {
        console.error("Admin delete user error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to delete user."
        });
    }
});

module.exports = router;
