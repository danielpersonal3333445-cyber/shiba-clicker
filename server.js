const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

let totalClicks = 0;
let players = {};

const MILESTONES = [
  { at: 1000, msg: '🐾 1,000 woofs achieved! The shiba awakens!' },
  { at: 10000, msg: '🦴 10,000 clicks! Someone get this dog a treat!' },
  { at: 100000, msg: '🌸 100K! The shiba has ascended to floofhood!' },
  { at: 1000000, msg: '🍜 ONE MILLION! Such clicks. Very wow.' },
  { at: 10000000, msg: '🌕 10 MILLION! The shiba has reached the moon!' },
  { at: 100000000, msg: '⭐ 100 MILLION! Doge has become a constellation!' },
  { at: 1000000000, msg: '🌌 ONE BILLION! Such universe. Very cosmos. Wow.' },
];
let reachedMilestones = new Set();

function getLeaderboard() {
  return Object.values(players)
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 10)
    .map(p => ({ name: p.name, clicks: p.clicks }));
}

io.on('connection', (socket) => {
  socket.emit('init', {
    totalClicks,
    leaderboard: getLeaderboard(),
    playerCount: Object.keys(players).length,
  });

  socket.on('join', (name) => {
    const safeName = String(name).slice(0, 20).replace(/[<>]/g, '') || 'Anonymous Shiba';
    players[socket.id] = { name: safeName, clicks: 0 };
    io.emit('player_count', Object.keys(players).length);
    io.emit('leaderboard', getLeaderboard());
    io.emit('feed', { msg: '🐕 ' + safeName + ' joined the doge pit!' });
  });

  socket.on('click', (amount) => {
    if (!players[socket.id]) return;
    const clicks = Math.min(Math.max(Math.floor(amount), 1), 1000);
    totalClicks += clicks;
    players[socket.id].clicks += clicks;

    for (const m of MILESTONES) {
      if (!reachedMilestones.has(m.at) && totalClicks >= m.at) {
        reachedMilestones.add(m.at);
        io.emit('milestone', { msg: m.msg, total: totalClicks });
      }
    }

    if (Math.floor((totalClicks - clicks) / 10000000) < Math.floor(totalClicks / 10000000)) {
      const times = Math.floor(totalClicks / 10000000);
      io.emit('feed', { msg: '🎉 ' + players[socket.id].name + ' pushed us past ' + (times * 10) + 'M clicks!' });
    }

    io.emit('total_clicks', totalClicks);
    io.emit('leaderboard', getLeaderboard());
  });

  socket.on('disconnect', () => {
    if (players[socket.id]) {
      const name = players[socket.id].name;
      delete players[socket.id];
      io.emit('player_count', Object.keys(players).length);
      io.emit('leaderboard', getLeaderboard());
      io.emit('feed', { msg: '💨 ' + name + ' left the pack.' });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Shiba server running on port ' + PORT));
