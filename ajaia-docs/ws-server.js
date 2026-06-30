const WebSocket = require('ws');
const http = require('http');
const { setupWSConnection } = require('y-websocket/bin/utils');

const port = process.env.WS_PORT || 1234;

const server = http.createServer((request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/plain' });
  response.end('Ajaia Docs Yjs WebSocket Server');
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (conn, req) => {
  // The URL format is /room-name, so we slice off the leading slash
  const docName = req.url.slice(1).split('?')[0] || 'default';
  
  // Track active socket connection
  console.log(`[WS] Client connected to room: ${docName}`);
  
  // setupWSConnection handles:
  // - Heartbeats (ping/pong)
  // - Syncing state
  // - Broadcasting presence (awareness)
  // - Disconnect cleanup
  setupWSConnection(conn, req, { docName });

  conn.on('close', () => {
    console.log(`[WS] Client disconnected from room: ${docName}`);
  });
});

server.listen(port, () => {
  console.log(`[WS] Server running at ws://localhost:${port}`);
  console.log(`[WS] Ready for real-time collaboration`);
});
