const { DeepgramClient } = require("@deepgram/sdk");
require('dotenv').config();

// Initialize the new v5 SDK
const deepgram = new DeepgramClient({ apiKey: process.env.DEEPGRAM_API_KEY });

async function createTranscriptionSession(onTranscript) {
    // Use the new v1.connect() method
    const connection = await deepgram.listen.v1.connect({
        model: "nova-3", 
        language: "en-US",
        smart_format: true,
        interim_results: true, 
        encoding: "linear16",
        sample_rate: 16000,
    });

    connection.on("open", () => {
        console.log("✅ Connected to Deepgram API");
    });

    connection.on("message", (data) => {
        if (data.type === "Results") {
            const transcript = data.channel.alternatives[0].transcript;
            if (transcript) {
                onTranscript(transcript, data.is_final);
            }
        }
    });

    connection.on("error", (err) => {
        console.error("❌ Deepgram error:", err);
    });

    connection.on("close", () => {
        console.log("❌ Deepgram connection closed.");
    });

    // v5 requires this to actually start the connection
    connection.connect();
    await connection.waitForOpen();

    return connection;
}

module.exports = { createTranscriptionSession };