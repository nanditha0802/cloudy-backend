const WebSocket = require('ws');
require('dotenv').config();

async function createTranscriptionSession(onTranscript) {
    // Connect directly to Deepgram's raw WebSocket API
    const url = "wss://api.deepgram.com/v1/listen?model=nova-3&language=en-US&smart_format=true&interim_results=true";
    
    const deepgramSocket = new WebSocket(url, {
        headers: {
            Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`
        }
    });

    deepgramSocket.on('open', () => {
        console.log("✅ Connected to Deepgram API");
    });

    deepgramSocket.on('message', (data) => {
        try {
            const response = JSON.parse(data);
            if (response.type === "Results") {
                const transcript = response.channel.alternatives[0].transcript;
                if (transcript) {
                    onTranscript(transcript, response.is_final);
                }
            }
        } catch (e) {
            console.error("Error parsing Deepgram message", e);
        }
    });

    deepgramSocket.on('error', (err) => {
        console.error("❌ Deepgram error:", err);
    });

    deepgramSocket.on('close', () => {
        console.log("❌ Deepgram connection closed.");
    });

    // Return the object server.js expects
    return {
        sendMedia: (audioData) => {
            if (deepgramSocket.readyState === WebSocket.OPEN) {
                deepgramSocket.send(audioData);
            }
        },
        close: () => {
            if (deepgramSocket.readyState === WebSocket.OPEN) {
                deepgramSocket.close();
            }
        }
    };
}

module.exports = { createTranscriptionSession };