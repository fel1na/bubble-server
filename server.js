const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Segnali salvati in memoria: { [roomCode]: { [signalId]: signal } }
const signals = {};
let signalCounter = 0;

// Invia un segnale
app.post('/signal/send', (req, res) => {
  const { room_code, from, to, type, payload } = req.body;
  if (!room_code || !from || !type) return res.status(400).json({ error: 'missing fields' });

  if (!signals[room_code]) signals[room_code] = {};

  const id = `sig_${++signalCounter}_${Date.now()}`;
  signals[room_code][id] = { id, from, to, type, payload, created: Date.now() };

  res.json({ ok: true, id });
});

// Recupera segnali per un utente
app.post('/signal/fetch', (req, res) => {
  const { room_code, user_id } = req.body;
  if (!room_code || !user_id) return res.status(400).json({ error: 'missing fields' });

  const roomSignals = signals[room_code] || {};
  const result = Object.values(roomSignals).filter(s =>
    s.to === 'all' || s.to === user_id
  );

  res.json({ signals: result });
});

// Cancella i segnali di un utente (cleanup)
app.post('/signal/cleanup', (req, res) => {
  const { room_code, from } = req.body;
  if (!room_code || !from) return res.status(400).json({ ok: true });

  if (signals[room_code]) {
    Object.keys(signals[room_code]).forEach(id => {
      if (signals[room_code][id].from === from) {
        delete signals[room_code][id];
      }
    });
  }

  res.json({ ok: true });
});

// Pulizia automatica segnali vecchi (ogni 2 minuti)
setInterval(() => {
  const now = Date.now();
  Object.keys(signals).forEach(room => {
    Object.keys(signals[room]).forEach(id => {
      if (now - signals[room][id].created > 120000) {
        delete signals[room][id];
      }
    });
    if (Object.keys(signals[room]).length === 0) delete signals[room];
  });
}, 120000);

// Health check
app.get('/', (req, res) => res.json({ status: 'ok', service: 'bubble-signaling' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Bubble signaling server running on port ${PORT}`));