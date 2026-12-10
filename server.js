'use strict';

const http = require('node:http');
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const rooms = new Map();
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 32_000) {
        reject(new Error('So‘rov juda katta'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch { reject(new Error('JSON noto‘g‘ri')); }
    });
    req.on('error', reject);
  });
}

function getLanUrls() {
  const addresses = [];
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const address of interfaces || []) {
      const isIPv4 = address.family === 'IPv4' || address.family === 4;
      if (isIPv4 && !address.internal && !address.address.startsWith('169.254.')) {
        addresses.push(`http://${address.address}:${PORT}`);
      }
    }
  }
  return [...new Set(addresses)];
}

function cleanRoom(room) {
  return {
    code: room.code,
    started: room.started,
    winner: room.winner,
    mapId: room.mapId,
    players: Object.values(room.players).map(player => ({
      id: player.id, name: player.name, carId: player.carId,
      progress: player.progress, lane: player.lane, speed: player.speed
    }))
  };
}

function getRoom(code) {
  const room = rooms.get(String(code || '').toUpperCase());
  if (!room) throw new Error('Bunday xona topilmadi');
  return room;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/info') {
      return send(res, 200, { lanUrls: getLanUrls() });
    }
    if (url.pathname === '/api/rooms') {
      for (const [code, room] of rooms) {
        if (Date.now() - room.updatedAt > 10 * 60_000) rooms.delete(code);
      }
      return send(res, 200, { rooms: [...rooms.values()].filter(room => !room.started && Object.keys(room.players).length < 2).map(cleanRoom) });
    }
    return send(res, 404, { error: 'API topilmadi' });
  }
  if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
    let body;
    try { body = await readBody(req); } catch (error) { return send(res, 400, { error: error.message }); }
    try {
      const name = String(body.name || 'Haydovchi').trim().slice(0, 20) || 'Haydovchi';
      if (url.pathname === '/api/rooms/create') {
        let code;
        do { code = crypto.randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(code));
        const playerId = crypto.randomUUID();
        const mapId = ['city', 'desert', 'forest', 'snow'].includes(body.mapId) ? body.mapId : 'city';
        const room = { code, players: {}, started: false, winner: null, mapId, updatedAt: Date.now() };
        room.players[playerId] = { id: playerId, name, carId: String(body.carId || 'starter'), progress: 0, lane: 0, speed: 0 };
        rooms.set(code, room);
        return send(res, 201, { playerId, room: cleanRoom(room) });
      }
      const room = getRoom(body.code);
      if (url.pathname === '/api/rooms/join') {
        if (room.started || Object.keys(room.players).length >= 2) throw new Error('Xona to‘la yoki poyga boshlangan');
        const playerId = crypto.randomUUID();
        room.players[playerId] = { id: playerId, name, carId: String(body.carId || 'starter'), progress: 0, lane: 0, speed: 0 };
        room.started = true;
        room.updatedAt = Date.now();
        return send(res, 200, { playerId, room: cleanRoom(room) });
      }
      if (url.pathname === '/api/rooms/state' || url.pathname === '/api/rooms/drive' || url.pathname === '/api/rooms/finish') {
        const player = room.players[String(body.playerId || '')];
        if (!player) throw new Error('O‘yinchi xonada topilmadi');
        room.updatedAt = Date.now();
        if (url.pathname === '/api/rooms/drive') {
          player.progress = Math.max(0, Math.min(3, Number(body.progress) || 0));
          player.lane = Math.max(-1, Math.min(1, Number(body.lane) || 0));
          player.speed = Math.max(0, Math.min(1000, Number(body.speed) || 0));
          if (player.progress >= 3 && !room.winner) room.winner = player.id;
        }
        if (url.pathname === '/api/rooms/finish' && !room.winner) room.winner = player.id;
        return send(res, 200, { room: cleanRoom(room) });
      }
      return send(res, 404, { error: 'API topilmadi' });
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }
  if (req.method !== 'GET') return send(res, 405, { error: 'Faqat GET qo‘llab-quvvatlanadi' });
  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const file = path.resolve(ROOT, requested);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) return send(res, 403, { error: 'Ruxsat yo‘q' });
  fs.readFile(file, (error, content) => {
    if (error) return send(res, 404, { error: 'Fayl topilmadi' });
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(content);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Turbo Poyga ishga tushdi: http://localhost:${PORT}`);
  for (const address of getLanUrls()) console.log(`Wi-Fi/LAN manzili: ${address}`);
});
