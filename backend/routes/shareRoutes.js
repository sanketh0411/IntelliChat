const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");

// CREATE SHARE LINK
router.post("/:conversationId", authenticateToken, async (req, res) => {
    try {
        const { conversationId } = req.params;

        const conversation = await pool.query(
            `SELECT id FROM conversations
             WHERE id = $1 AND user_id = $2`,
            [conversationId, req.user.id]
        );

        if (conversation.rows.length === 0) {
            return res.status(404).json({
                message: "Conversation not found."
            });
        }

        const result = await pool.query(
            `INSERT INTO shared_conversations
             (conversation_id, user_id)
             VALUES ($1, $2)
             RETURNING share_token`,
            [conversationId, req.user.id]
        );

        res.status(201).json({
            message: "Share link created successfully.",
            shareToken: result.rows[0].share_token
        });

    } catch (error) {
        console.error("Create share link error:", error);

        res.status(500).json({
            message: "Unable to create share link."
        });
    }
});

// VIEW SHARED CONVERSATION (PUBLIC)
router.get("/:token", async (req, res) => {
    try {
        const { token } = req.params;

        const shared = await pool.query(
            `SELECT conversation_id
             FROM shared_conversations
             WHERE share_token = $1 AND is_active = TRUE`,
            [token]
        );

        if (shared.rows.length === 0) {
            return res.status(404).json({
                message: "This shared conversation is unavailable."
            });
        }

        const conversationId = shared.rows[0].conversation_id;

        const conversation = await pool.query(
            `SELECT id, title, created_at
             FROM conversations
             WHERE id = $1`,
            [conversationId]
        );

        if (conversation.rows.length === 0) {
            return res.status(404).json({
                message: "Conversation not found."
            });
        }

        const messages = await pool.query(
            `SELECT id, role, content, created_at
             FROM messages
             WHERE conversation_id = $1
             ORDER BY created_at ASC, id ASC`,
            [conversationId]
        );

        res.json({
            conversation: conversation.rows[0],
            messages: messages.rows
        });

    } catch (error) {
        console.error("View shared conversation error:", error);

        res.status(500).json({
            message: "Unable to load shared conversation."
        });
    }
});

// REVOKE SHARE LINK
router.delete("/:token", authenticateToken, async (req, res) => {
    try {
        const { token } = req.params;

        const result = await pool.query(
            `UPDATE shared_conversations
             SET is_active = FALSE
             WHERE share_token = $1 AND user_id = $2
             RETURNING id`,
            [token, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Share link not found."
            });
        }

        res.json({
            message: "Share link revoked successfully."
        });

    } catch (error) {
        console.error("Revoke share link error:", error);

        res.status(500).json({
            message: "Unable to revoke share link."
        });
    }
});

module.exports = router;