import { WebSocketServer } from 'ws';
import { Connection, clusterApiUrl } from '@solana/web3.js';

const wss = new WebSocketServer({ port: 8080 });
const connection = new Connection(clusterApiUrl('devnet'));

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'welcome', message: 'Connected to TrustFUN WebSocket' }));
});

// Subscribe to new blocks and broadcast updates
connection.onSlotUpdate((slotInfo) => {
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(JSON.stringify({ type: 'slot', slot: slotInfo.slot }));
    }
  });
});
