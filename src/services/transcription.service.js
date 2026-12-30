const WebSocket = require('ws');

function setupTranscription(server) {
  const wss = new WebSocket.Server({ server });

  wss.on('connection', (clientSocket) => {
    console.log('🎤 Client connected for voice transcription');

    const apiKey = process.env.DEEPGRAM_API_KEY;
    if (!apiKey) {
      console.error('❌ DEEPGRAM_API_KEY is not set');
      if (clientSocket.readyState === WebSocket.OPEN) {
        clientSocket.send(JSON.stringify({ error: 'Voice transcription is not configured (missing DEEPGRAM_API_KEY).' }));
        clientSocket.close();
      }
      return;
    }

    const deepgramUrl =
      'wss://api.deepgram.com/v1/listen?encoding=linear16&sample_rate=16000&channels=1&interim_results=true&smart_format=true';

    const dgSocket = new WebSocket(deepgramUrl, {
      headers: {
        Authorization: `Token ${apiKey}`,
      },
    });

    dgSocket.on('open', () => {
      console.log('✅ Connected to Deepgram API');
    });

    dgSocket.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        const transcript =
          msg?.channel?.alternatives?.[0]?.transcript || '';
        const isFinal = msg?.is_final === true;

        if (clientSocket.readyState === WebSocket.OPEN) {
          clientSocket.send(JSON.stringify({ transcript, isFinal }));
        }
      } catch (e) {
        console.error('Deepgram message parse error:', e.message);
      }
    });

    dgSocket.on('error', (err) => {
      console.error('❌ Deepgram error:', err.message);
      if (clientSocket.readyState === WebSocket.OPEN) {
        clientSocket.send(JSON.stringify({ error: 'Deepgram connection error.' }));
      }
    });

    dgSocket.on('close', (code, reason) => {
      console.log('🔌 Deepgram connection closed:', code, reason ? reason.toString() : '');
      if (clientSocket.readyState === WebSocket.OPEN) {
        clientSocket.close();
      }
    });

    clientSocket.on('message', (audioBuffer) => {
      if (dgSocket.readyState === WebSocket.OPEN) {
        dgSocket.send(audioBuffer);
      }
    });

    clientSocket.on('error', (err) => {
      console.error('❌ Client WS error:', err.message);
    });

    clientSocket.on('close', () => {
      if (dgSocket.readyState === WebSocket.OPEN) {
        dgSocket.close();
      }
    });
  });

  return wss;
}

module.exports = { setupTranscription };
