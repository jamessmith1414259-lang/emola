
const express = require("express");
const axios = require("axios");
const cors = require("cors");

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
                text: message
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

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
