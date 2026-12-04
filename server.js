require('dotenv').config();
require('./src/config/env');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const http = require('http');
const WebSocket = require('ws');

const { createTranscriptionSession } = require('./src/services/transcription.service');

const authRoutes = require('./src/routes/auth.routes');
const fileRoutes = require('./src/routes/files.routes');
const shareRoutes = require('./src/routes/share.routes');

const app = express();

// FIX FOR RENDER PROXY ERROR
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });
app.use('/api/auth', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/shares', shareRoutes);

// Health check route
app.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Homepage route
app.get('/', (req, res) => {
  res.send('🚀 Cloudy Backend is live and running properly!');
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

// === WebSocket for Deepgram ===
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

wss.on('connection', async (ws) => {
    console.log('🎤 Client connected for voice transcription');

    const deepgramConnection = await createTranscriptionSession((transcript, isFinal) => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ transcript, isFinal }));
        }
    });

    ws.on('message', (message) => {
        if (deepgramConnection) {
            deepgramConnection.sendMedia(message);
        }
    });

    ws.on('close', () => {
        console.log('🔌 Client disconnected');
        if (deepgramConnection) {
            // FIX: Changed .finish() to .close() because .finish() does not exist
            deepgramConnection.close();
        }
    });
});

// Listen on 0.0.0.0 for Render deployment
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server & WebSocket on port ${PORT}`);
});