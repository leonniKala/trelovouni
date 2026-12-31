// Τρελοβούνι: web server (pages, 3D models) and Socket.IO rooms.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { GameError } from './server/game.js';
import { Rooms } from './server/rooms.js';
import { cleanLook } from './public/js/shared/look.js';
import { cleanPlan,emptyPlan, planBoard } from './public/js/shared/plan.js';

// The address of this computer in the home network, so that phones can find it.
function lanAddress(port) {
  if (process.env.RENDER) return null;
  const all = Object.values(os.networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal).map((n) => n.address);
  const ip = all.find((a) => a.startsWith('192.168.')) || all.find((a) => a.startsWith('10.')) || all[0];
  return ip ? `${ip}:${port}` : null;
}

const DIR = path.dirname(fileURLToPath(import.meta.url));

// planFile: where the map from plan.html is kept. Without it nobody can change the map.
export function createApp({ speed = 1, planFile = null } = {}) {
  let plan = emptyPlan();
  if (planFile) try { plan = cleanPlan(JSON.parse(fs.readFileSync(planFile, 'utf8'))); } catch (e) { if (e.code !== 'ENOENT') console.error('Ο χάρτης δεν διαβάστηκε:', e.message); }
  const editable = !!planFile && !process.env.RENDER; // on the internet the map can only be seen
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { pingInterval: 20000, pingTimeout: 25000, maxHttpBufferSize: 1e4 });
  const rooms = new Rooms({ speed, setup: () => ({ board: plan.on ? planBoard(plan) : undefined, steps: plan.steps }), send: (room, event, data) => io.to(room.code).emit(event, data) });

  app.disable('x-powered-by');
  app.get('/api/ping', (req, res) => res.json({ ok: true, lan: lanAddress(server.address().port) }));
  app.get('/api/plan', (req, res) => res.json({ plan, editable }));
  app.post('/api/plan', express.json({ limit: '20kb' }), (req, res) => {
    if (!editable) { res.status(403).json({ ok: false }); return; }
    const next = cleanPlan(req.body); fs.writeFileSync(planFile, JSON.stringify(next, null, 1)); plan = next; res.json({ ok: true });
  });
  // The sliders of eikona.html: kept beside the map, seen by every open screen at once
  const lookFile = planFile && path.join(path.dirname(planFile), 'look.json'); let look = cleanLook(null);
  if (lookFile) try { look = cleanLook(JSON.parse(fs.readFileSync(lookFile, 'utf8'))); } catch (e) { if (e.code !== 'ENOENT') console.error('Η εικόνα δεν διαβάστηκε:', e.message); }
  app.get('/api/look', (req, res) => res.json({ look, editable }));
  app.post('/api/look', express.json({ limit: '20kb' }), (req, res) => {
    if (!editable) { res.status(403).json({ ok: false }); return; }
    const next = cleanLook(req.body); fs.writeFileSync(lookFile, JSON.stringify(next, null, 1)); look = next; io.emit('look', look); res.json({ ok: true });
  });
  // A photo together with the sliders that made it
  app.post('/api/look/photo', express.raw({ type: 'image/jpeg', limit: '8mb' }), (req, res) => {
    if (!editable) { res.status(403).json({ ok: false }); return; }
    const pic = req.body; if (!Buffer.isBuffer(pic) || pic[0] !== 0xff || pic[1] !== 0xd8) { res.status(400).json({ ok: false, error: 'Η φωτογραφία δεν διαβάζεται.' }); return; }
    const dir = path.join(path.dirname(planFile), 'photos', 'i-eikona-mou'); fs.mkdirSync(dir, { recursive: true }); if (fs.readdirSync(dir).length >= 200) { res.status(409).json({ ok: false, error: 'Ο φάκελος έχει ήδη 100 φωτογραφίες. Σβήσε μερικές.' }); return; }
    const spot = /^(\d{1,2}|all)$/.test(req.query.spot) ? req.query.spot : 'x'; const n = new Date(); const two = (v) => String(v).padStart(2, '0'); const name = `${n.getFullYear()}-${two(n.getMonth() + 1)}-${two(n.getDate())}-${two(n.getHours())}${two(n.getMinutes())}${two(n.getSeconds())}-${spot}`;
    fs.writeFileSync(path.join(dir, `${name}.jpg`), pic); fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(look, null, 1)); res.json({ ok: true, name: `${name}.jpg` });
  });
  app.use('/vendor/three', express.static(path.join(DIR, 'node_modules/three/build'), { maxAge: '1d' }));
  app.use('/vendor/jsm', express.static(path.join(DIR, 'node_modules/three/examples/jsm'), { maxAge: '1d' }));
  app.use('/assets', express.static(path.join(DIR, 'public/assets'), { maxAge: '1d' }));
  app.use(express.static(path.join(DIR, 'public'), { maxAge: 0 }));

  const update = (room) => io.to(room.code).emit('room', rooms.info(room));

  io.on('connection', (socket) => {
    let room = null;
    let token = null;
    const leave = (left = false) => {
      if (!room) return;
      const old = room;
      room = null;
      socket.leave(old.code);
      rooms.disconnect(old, token, left);
      update(old);
    };
    const enter = (r, t) => {
      leave();
      room = r; token = t;
      socket.join(r.code);
      rooms.connect(r, t);
      update(r);
      return { code: r.code, mine: r.members.filter((m) => m.token === t).map((m) => m.id), state: r.game?.state() || null };
    };
    const on = (event, fn) => socket.on(event, (data, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        reply({ ok: true, ...(fn(data && typeof data === 'object' ? data : {}) || {}) });
      } catch (e) {
        if (!(e instanceof GameError)) console.error(e);
        reply({ ok: false, error: e instanceof GameError ? e.message : 'Κάτι πήγε στραβά' });
      }
    });
    const inRoom = (fn) => (data) => {
      if (!room) throw new GameError('Δεν είσαι σε δωμάτιο');
      return fn(data);
    };
    const checkToken = (t) => {
      if (typeof t !== 'string' || !/^[\w-]{16,64}$/.test(t)) throw new GameError('Κάνε ανανέωση στη σελίδα');
      return t;
    };

    on('create', ({ token: t, name, char }) => {
      checkToken(t);
      const r = rooms.create(t);
      try { rooms.addMember(r, { token: t, name, char }); } catch (e) { rooms.map.delete(r.code); throw e; }
      return enter(r, t);
    });
    on('join', ({ token: t, code, name, char }) => {
      checkToken(t);
      const r = rooms.get(code);
      if (!r.members.some((m) => m.token === t)) rooms.addMember(r, { token: t, name, char });
      return enter(r, t);
    });
    on('resume', ({ token: t, code }) => {
      checkToken(t);
      const r = rooms.get(code);
      if (!r.members.some((m) => m.token === t)) throw new GameError('Δεν είσαι πια σε αυτό το δωμάτιο');
      return enter(r, t);
    });
    // A screen without a player, for the television. Without a code it opens a new room.
    on('watch', ({ token: t, code }) => { checkToken(t); return enter(code ? rooms.get(code) : rooms.create(t), t); });
    const lobby = (event, fn) => on(event, inRoom((d) => { const out = fn(d); update(room); return out; }));
    lobby('seat', ({ name, char }) => ({ id: rooms.addMember(room, { token, name, char }).id }));
    lobby('bot', () => { rooms.isHost(room, token); rooms.addMember(room, { bot: true }); });
    lobby('remove', ({ id }) => rooms.removeMember(room, id, token));
    lobby('char', ({ id, char }) => rooms.setChar(room, id, token, char));
    lobby('start', () => rooms.start(room, token));
    lobby('lobby', () => rooms.toLobby(room, token));
    on('act', inRoom(({ p, action }) => rooms.act(room, token, p, action)));
    on('leave', () => {
      if (room && !room.game) room.members = room.members.filter((m) => m.token !== token);
      leave(true);
    });
    socket.on('disconnect', () => leave());
  });

  return { app, server, io, rooms };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const port = process.env.PORT || 3100;
  createApp({ speed: Number(process.env.SPEED) || 1, planFile: path.join(DIR, 'plan.json') }).server.listen(port, () => console.log(`Τρελοβούνι: http://localhost:${port}`));
}
