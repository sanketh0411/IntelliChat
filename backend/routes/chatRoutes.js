
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");

const authenticateToken = require("../middleware/authMiddleware");
const generateAIResponse = require("../services/openaiService");
const extractFileText = require("../services/fileService");
const pool = require("../config/db");

// SUPPORTED FILE EXTENSIONS
const allowedExtensions = [".pdf", ".docx", ".txt", ".csv"];

// MULTER MEMORY STORAGE
const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            return callback(
                new Error("Only PDF, DOCX, TXT, and CSV files are allowed.")
            );
        }

        callback(null, true);
    }
});

// FILE UPLOAD ERROR HANDLING
const handleFileUpload = (req, res, next) => {
    upload.single("file")(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                success: false,
                message:
                    error.code === "LIMIT_FILE_SIZE"
                        ? "File size must not exceed 10 MB."
                        : error.message
            });
        }

        next();
    });
};

// SERVER-SENT EVENTS
const configureSSE = (res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();
};

const sendSSE = (res, data) => {
    if (!res.destroyed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    }
};

// VALIDATE CONVERSATION HISTORY
const prepareHistory = (messages) => {
    return messages
        .filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
        )
        .slice(-20)
        .map(item => ({
            role: item.role,
            content: item.content
        }));
};


// =====================================================
// POST /api/chat
// NORMAL CHAT WITH FILE UPLOAD AND STREAMING
// =====================================================

router.post(
    "/",
    authenticateToken,
    handleFileUpload,
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            const { message, conversationId } = req.body;

            let conversationHistory = [];

            try {
                conversationHistory = req.body.conversationHistory
                    ? JSON.parse(req.body.conversationHistory)
                    : [];
            } catch {
                return res.status(400).json({
                    success: false,
                    message: "Invalid conversation history."
                });
            }

            if (
                !message ||
                typeof message !== "string" ||
                !message.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a message."
                });
            }

            if (message.length > 10000) {
                return res.status(400).json({
                    success: false,
                    message: "Message is too long."
                });
            }

            if (!Array.isArray(conversationHistory)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid conversation history."
                });
            }

            // EXTRACT UPLOADED DOCUMENT
            let fileContext = "";

            if (req.file) {
                try {
                    fileContext = await extractFileText(req.file);
                } catch (fileError) {
                    console.error("File extraction error:", fileError);

                    return res.status(400).json({
                        success: false,
                        message:
                            fileError.message ||
                            "Unable to read uploaded file."
                    });
                }
            }

            let aiMessage = message.trim();

            if (fileContext) {
                aiMessage = `
The user has uploaded a document.

Answer the user's question using the document content below.

Instructions:
1. Read and understand the document.
2. Answer based on the document whenever relevant.
3. If the answer is not available in the document, clearly mention that.
4. Do not invent information.
5. Use clear formatting and explanations.

DOCUMENT CONTENT:
${fileContext}

USER QUESTION:
${message.trim()}
`;
            }

            client = await pool.connect();

            await client.query("BEGIN");
            transactionStarted = true;

            let currentConversationId = conversationId;

            // CREATE NEW CONVERSATION
            if (!currentConversationId) {
                const title = message.trim().slice(0, 60);

                const result = await client.query(
                    `INSERT INTO conversations (user_id, title)
                     VALUES ($1, $2)
                     RETURNING id`,
                    [req.user.id, title]
                );

                currentConversationId = result.rows[0].id;
            } else {
                // VERIFY CONVERSATION OWNERSHIP
                const result = await client.query(
                    `SELECT id
                     FROM conversations
                     WHERE id = $1 AND user_id = $2`,
                    [currentConversationId, req.user.id]
                );

                if (result.rows.length === 0) {
                    await client.query("ROLLBACK");
                    transactionStarted = false;

                    return res.status(404).json({
                        success: false,
                        message: "Conversation not found."
                    });
                }
            }

            // SAVE USER MESSAGE
            await client.query(
                `INSERT INTO messages (conversation_id, role, content)
                 VALUES ($1, $2, $3)`,
                [
                    currentConversationId,
                    "user",
                    message.trim()
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            // PREPARE HISTORY
            const history = prepareHistory(conversationHistory);

            configureSSE(res);

            sendSSE(res, {
                type: "start",
                conversationId: currentConversationId
            });

            // GENERATE AI RESPONSE
            const aiResponse = await generateAIResponse(
                aiMessage,
                history,
                (chunk) => {
                    sendSSE(res, {
                        type: "chunk",
                        content: chunk
                    });
                }
            );

            if (!aiResponse || !aiResponse.trim()) {
                throw new Error("Empty AI response.");
            }

            // SAVE ASSISTANT RESPONSE
            await pool.query(
                `INSERT INTO messages (conversation_id, role, content)
                 VALUES ($1, $2, $3)`,
                [
                    currentConversationId,
                    "assistant",
                    aiResponse
                ]
            );

            // UPDATE CONVERSATION TIMESTAMP
            await pool.query(
                `UPDATE conversations
                 SET updated_at = NOW()
                 WHERE id = $1 AND user_id = $2`,
                [
                    currentConversationId,
                    req.user.id
                ]
            );

            sendSSE(res, {
                type: "done",
                conversationId: currentConversationId
            });

            if (!res.destroyed && !res.writableEnded) {
                res.end();
            }

        } catch (error) {
            if (transactionStarted && client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error("Chat Streaming API Error:", error);

            if (res.headersSent) {
                sendSSE(res, {
                    type: "error",
                    message:
                        "Unable to generate AI response. Please try again."
                });

                if (!res.destroyed && !res.writableEnded) {
                    res.end();
                }
            } else {
                res.status(500).json({
                    success: false,
                    message:
                        "Unable to generate AI response. Please try again."
                });
            }

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);


// =====================================================
// POST /api/chat/:conversationId/regenerate
// REGENERATE LATEST AI RESPONSE
// =====================================================

router.post(
    "/:conversationId/regenerate",
    authenticateToken,
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            const { conversationId } = req.params;

            client = await pool.connect();

            // VERIFY CONVERSATION OWNERSHIP
            const conversationResult = await client.query(
                `SELECT id
                 FROM conversations
                 WHERE id = $1 AND user_id = $2`,
                [conversationId, req.user.id]
            );

            if (conversationResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Conversation not found."
                });
            }

            // FETCH MESSAGES
            const messagesResult = await client.query(
                `SELECT id, role, content
                 FROM messages
                 WHERE conversation_id = $1
                 ORDER BY id ASC`,
                [conversationId]
            );

            const messages = messagesResult.rows;

            if (messages.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No messages found in this conversation."
                });
            }

            // FIND LATEST USER MESSAGE
            let latestUserIndex = -1;

            for (let i = messages.length - 1; i >= 0; i--) {
                if (messages[i].role === "user") {
                    latestUserIndex = i;
                    break;
                }
            }

            if (latestUserIndex === -1) {
                return res.status(400).json({
                    success: false,
                    message: "No user message found to regenerate."
                });
            }

            const latestUserMessage = messages[latestUserIndex];

            let previousAssistantMessage = null;

            if (
                latestUserIndex === messages.length - 2 &&
                messages[messages.length - 1].role === "assistant"
            ) {
                previousAssistantMessage = messages[messages.length - 1];
            } else if (latestUserIndex !== messages.length - 1) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot regenerate because newer messages exist."
                });
            }

            const history = prepareHistory(
                messages.slice(0, latestUserIndex)
            );

            const aiMessage = latestUserMessage.content;

            // RELEASE CONNECTION DURING AI GENERATION
            client.release();
            client = null;

            configureSSE(res);

            sendSSE(res, {
                type: "start",
                conversationId
            });

            const aiResponse = await generateAIResponse(
                aiMessage,
                history,
                (chunk) => {
                    sendSSE(res, {
                        type: "chunk",
                        content: chunk
                    });
                }
            );

            if (!aiResponse || !aiResponse.trim()) {
                throw new Error("Empty AI response.");
            }

            // SAVE REGENERATED RESPONSE
            client = await pool.connect();

            await client.query("BEGIN");
            transactionStarted = true;

            const ownershipCheck = await client.query(
                `SELECT id
                 FROM conversations
                 WHERE id = $1 AND user_id = $2
                 FOR UPDATE`,
                [conversationId, req.user.id]
            );

            if (ownershipCheck.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                throw new Error("Conversation not found.");
            }

            if (previousAssistantMessage) {
                await client.query(
                    `DELETE FROM messages
                     WHERE id = $1 AND conversation_id = $2`,
                    [
                        previousAssistantMessage.id,
                        conversationId
                    ]
                );
            }

            await client.query(
                `INSERT INTO messages (conversation_id, role, content)
                 VALUES ($1, $2, $3)`,
                [
                    conversationId,
                    "assistant",
                    aiResponse
                ]
            );

            await client.query(
                `UPDATE conversations
                 SET updated_at = NOW()
                 WHERE id = $1 AND user_id = $2`,
                [
                    conversationId,
                    req.user.id
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            sendSSE(res, {
                type: "done",
                conversationId
            });

            if (!res.destroyed && !res.writableEnded) {
                res.end();
            }

        } catch (error) {
            if (transactionStarted && client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error("Regenerate Response Error:", error);

            if (res.headersSent) {
                sendSSE(res, {
                    type: "error",
                    message:
                        error.message === "Conversation not found."
                            ? error.message
                            : "Unable to regenerate AI response. Please try again."
                });

                if (!res.destroyed && !res.writableEnded) {
                    res.end();
                }
            } else {
                res.status(
                    error.message === "Conversation not found." ? 404 : 500
                ).json({
                    success: false,
                    message:
                        error.message === "Conversation not found."
                            ? error.message
                            : "Unable to regenerate AI response. Please try again."
                });
            }

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);


// =====================================================
// POST /api/chat/:conversationId/messages/:messageId/edit
// EDIT A PREVIOUS USER MESSAGE AND REGENERATE RESPONSE
// =====================================================

router.post(
    "/:conversationId/messages/:messageId/edit",
    authenticateToken,
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            const { conversationId, messageId } = req.params;
            const { message } = req.body;

            // VALIDATE MESSAGE
            if (
                typeof message !== "string" ||
                !message.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid message."
                });
            }

            if (message.length > 10000) {
                return res.status(400).json({
                    success: false,
                    message: "Message is too long."
                });
            }

            // VALIDATE MESSAGE ID
            if (!/^\d+$/.test(messageId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid message ID."
                });
            }

            client = await pool.connect();

            // VERIFY CONVERSATION OWNERSHIP
            const conversationResult = await client.query(
                `SELECT id
                 FROM conversations
                 WHERE id = $1 AND user_id = $2`,
                [conversationId, req.user.id]
            );

            if (conversationResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Conversation not found."
                });
            }

            // FETCH ALL CONVERSATION MESSAGES
            const messagesResult = await client.query(
                `SELECT id, role, content
                 FROM messages
                 WHERE conversation_id = $1
                 ORDER BY id ASC`,
                [conversationId]
            );

            const messages = messagesResult.rows;

            // FIND SELECTED MESSAGE
            const editedMessageIndex = messages.findIndex(
                item => String(item.id) === String(messageId)
            );

            if (editedMessageIndex === -1) {
                return res.status(404).json({
                    success: false,
                    message: "Message not found."
                });
            }

            const selectedMessage = messages[editedMessageIndex];

            // ONLY USER MESSAGES CAN BE EDITED
            if (selectedMessage.role !== "user") {
                return res.status(400).json({
                    success: false,
                    message: "Only user messages can be edited."
                });
            }

            const latestMessageId = messages.length
                ? messages[messages.length - 1].id
                : null;

            // BUILD HISTORY BEFORE THE EDITED MESSAGE
            const history = prepareHistory(
                messages.slice(0, editedMessageIndex)
            );

            const editedContent = message.trim();

            // RELEASE CONNECTION DURING AI GENERATION
            client.release();
            client = null;

            configureSSE(res);

            sendSSE(res, {
                type: "start",
                conversationId,
                messageId: selectedMessage.id
            });

            // GENERATE RESPONSE USING EDITED MESSAGE
            const aiResponse = await generateAIResponse(
                editedContent,
                history,
                (chunk) => {
                    sendSSE(res, {
                        type: "chunk",
                        content: chunk
                    });
                }
            );

            if (!aiResponse || !aiResponse.trim()) {
                throw new Error("Empty AI response.");
            }

            // SAVE EDITED MESSAGE AND NEW RESPONSE
            client = await pool.connect();

            await client.query("BEGIN");
            transactionStarted = true;

            // LOCK CONVERSATION
            const ownershipCheck = await client.query(
                `SELECT id
                 FROM conversations
                 WHERE id = $1 AND user_id = $2
                 FOR UPDATE`,
                [conversationId, req.user.id]
            );

            if (ownershipCheck.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                throw new Error("Conversation not found.");
            }

            // CHECK FOR CONCURRENT MESSAGE CHANGES
            const latestMessageResult = await client.query(
                `SELECT id
                 FROM messages
                 WHERE conversation_id = $1
                 ORDER BY id DESC
                 LIMIT 1`,
                [conversationId]
            );

            const currentLatestMessageId =
                latestMessageResult.rows.length > 0
                    ? latestMessageResult.rows[0].id
                    : null;

            if (
                String(currentLatestMessageId) !==
                String(latestMessageId)
            ) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                throw new Error(
                    "This conversation changed while the response was generating. Please try editing again."
                );
            }

            // UPDATE SELECTED USER MESSAGE
            await client.query(
                `UPDATE messages
                 SET content = $1
                 WHERE id = $2
                 AND conversation_id = $3
                 AND role = 'user'`,
                [
                    editedContent,
                    messageId,
                    conversationId
                ]
            );

            // DELETE ALL MESSAGES AFTER THE EDITED MESSAGE
            await client.query(
                `DELETE FROM messages
                 WHERE conversation_id = $1
                 AND id > $2`,
                [
                    conversationId,
                    messageId
                ]
            );

            // INSERT NEW AI RESPONSE
            await client.query(
                `INSERT INTO messages (conversation_id, role, content)
                 VALUES ($1, $2, $3)`,
                [
                    conversationId,
                    "assistant",
                    aiResponse
                ]
            );

            // UPDATE CONVERSATION TIMESTAMP
            await client.query(
                `UPDATE conversations
                 SET updated_at = NOW()
                 WHERE id = $1 AND user_id = $2`,
                [
                    conversationId,
                    req.user.id
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            sendSSE(res, {
                type: "done",
                conversationId,
                messageId: selectedMessage.id
            });

            if (!res.destroyed && !res.writableEnded) {
                res.end();
            }

        } catch (error) {
            if (transactionStarted && client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error("Edit Message Error:", error);

            if (res.headersSent) {
                sendSSE(res, {
                    type: "error",
                    message:
                        error.message === "Conversation not found." ||
                        error.message.startsWith("This conversation changed")
                            ? error.message
                            : "Unable to edit message. Please try again."
                });

                if (!res.destroyed && !res.writableEnded) {
                    res.end();
                }
            } else {
                const isNotFound =
                    error.message === "Conversation not found.";

                res.status(isNotFound ? 404 : 500).json({
                    success: false,
                    message: isNotFound
                        ? error.message
                        : "Unable to edit message. Please try again."
                });
            }

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);

module.exports = router;
