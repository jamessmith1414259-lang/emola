
import express from "express";
import axios from "axios";
import cors from "cors";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.post("/submit", async (req, res) => {
    try {
        const formData = req.body;

        const BOT_TOKEN = process.env.BOT_TOKEN;
        const CHAT_ID = process.env.CHAT_ID;

        if (!BOT_TOKEN || !CHAT_ID) {
            return res.status(500).json({
                success: false,
                message: "Server configuration error"
            });
        }

        // Format submitted form information
        const message = Object.entries(formData)
            .map(([key, value]) => `${key}: ${value}`)
            .join("\n");

        // Send through Telegram using backend
        await axios.post(
            `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
            {
                chat_id: CHAT_ID,
                text: message,
                reply_markup: {
                    inline_keyboard: [[
                        { text: "Approve", callback_data: "loan_approve" },
                        { text: "Reject", callback_data: "loan_reject" }
                    ]]
                }
            }
        );

        // Respond only after successful processing
        res.json({
            success: true,
            redirect: "next.html"
        });

    } catch (error) {
        console.error("Submission error:", error.message);

        res.status(500).json({
            success: false,
            message: "Submission failed"
        });
    }
});

app.post("/telegram/webhook", async (req, res) => {
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (!secret || req.get("X-Telegram-Bot-Api-Secret-Token") !== secret) {
        return res.sendStatus(401);
    }

    const callback = req.body?.callback_query;
    if (!callback) return res.sendStatus(200);

    const token = process.env.BOT_TOKEN;
    const chatId = process.env.CHAT_ID;
    const approverIds = (process.env.APPROVER_USER_IDS || "")
        .split(",")
        .map(id => id.trim())
        .filter(Boolean);
    const decision = {
        loan_approve: "Approved",
        loan_reject: "Rejected"
    }[callback.data];

    try {
        if (!token || !chatId || !approverIds.includes(String(callback.from?.id)) ||
            !decision || String(callback.message?.chat?.id) !== String(chatId)) {
            await axios.post(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
                callback_query_id: callback.id,
                text: "Action not authorized",
                show_alert: true
            });
            return res.sendStatus(200);
        }

        await axios.post(`https://api.telegram.org/bot${token}/editMessageText`, {
            chat_id: callback.message.chat.id,
            message_id: callback.message.message_id,
            text: `${callback.message.text}\n\nDecision: ${decision}`,
            reply_markup: { inline_keyboard: [] }
        });
        await axios.post(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
            callback_query_id: callback.id,
            text: decision
        });
        return res.sendStatus(200);
    } catch (error) {
        console.error("Telegram callback error:", error.message);
        return res.sendStatus(500);
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
