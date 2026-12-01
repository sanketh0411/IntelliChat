
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");

router.use(authenticateToken);

// GET /api/conversations
// Get all conversations belonging to logged-in user
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                c.id,
                c.title,
                c.created_at,
                c.updated_at,
                COUNT(m.id)::integer AS message_count
             FROM conversations c
             LEFT JOIN messages m ON m.conversation_id = c.id
             WHERE c.user_id = $1
             GROUP BY c.id
             ORDER BY COALESCE(c.updated_at, c.created_at) DESC`,
            [req.user.id]
        );

        res.json({
            success: true,
            conversations: result.rows
        });

    } catch (error) {
        console.error("Fetch conversations error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch conversations."
        });
    }
});

// GET /api/conversations/search?q=keyword
router.get("/search", async (req, res) => {
    try {
        const search = (req.query.q || "").trim();

        if (!search) {
            return res.json({
                success: true,
                conversations: []
            });
        }

        const result = await pool.query(
            `SELECT DISTINCT
                c.id,
                c.title,
                c.created_at,
                c.updated_at
             FROM conversations c
             LEFT JOIN messages m ON m.conversation_id = c.id
             WHERE c.user_id = $1
               AND (
                    c.title ILIKE $2
                    OR m.content ILIKE $2
               )
             ORDER BY c.updated_at DESC NULLS LAST`,
            [req.user.id, `%${search}%`]
        );

        res.json({
            success: true,
            conversations: result.rows
        });

    } catch (error) {
        console.error("Search conversations error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to search conversations."
        });
    }
});

// GET /api/conversations/:id
// Get one conversation with all messages
router.get("/:id", async (req, res) => {
    try {
        const conversationId = Number(req.params.id);

        if (!Number.isInteger(conversationId) || conversationId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        const conversation = await pool.query(
            `SELECT id, title, created_at, updated_at
             FROM conversations
             WHERE id = $1 AND user_id = $2`,
            [conversationId, req.user.id]
        );

        if (conversation.rows.length === 0) {
            return res.status(404).json({
                success: false,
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
            success: true,
            conversation: conversation.rows[0],
            messages: messages.rows
        });

    } catch (error) {
        console.error("Load conversation error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load conversation."
        });
    }
});

// PATCH /api/conversations/:id
// Rename a conversation
router.patch("/:id", async (req, res) => {
    try {
        const conversationId = Number(req.params.id);
        const title = req.body.title;

        if (!Number.isInteger(conversationId) || conversationId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Title must contain 1 to 100 characters."
            });
        }

        const result = await pool.query(
            `UPDATE conversations
             SET title = $1, updated_at = NOW()
             WHERE id = $2 AND user_id = $3
             RETURNING id, title, created_at, updated_at`,
            [title.trim(), conversationId, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found."
            });
        }

        res.json({
            success: true,
            message: "Conversation renamed successfully.",
            conversation: result.rows[0]
        });

    } catch (error) {
        console.error("Rename conversation error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to rename conversation."
        });
    }
});

// DELETE /api/conversations/:id
// Delete conversation and its messages
router.delete("/:id", async (req, res) => {
    const client = await pool.connect();

    try {
        const conversationId = Number(req.params.id);

        if (!Number.isInteger(conversationId) || conversationId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        await client.query("BEGIN");

        const conversation = await client.query(
            `SELECT id
             FROM conversations
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [conversationId, req.user.id]
        );

        if (conversation.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Conversation not found."
            });
        }

        await client.query(
            "DELETE FROM messages WHERE conversation_id = $1",
            [conversationId]
        );

        await client.query(
            "DELETE FROM conversations WHERE id = $1 AND user_id = $2",
            [conversationId, req.user.id]
        );

        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Conversation deleted successfully."
        });

    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});

        console.error("Delete conversation error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete conversation."
        });

    } finally {
        client.release();
    }
});

module.exports = router;
