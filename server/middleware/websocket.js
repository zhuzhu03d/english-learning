/**
 * WebSocket Middleware & Handler
 * Manages WebSocket connections for real-time features:
 * - Live game multiplayer
 * - Real-time notifications
 * - Typing indicators
 * - Presence status
 */

var http = require('http');

/**
 * Store of active WebSocket connections by user ID.
 */
var connections = {};   // userId -> ws connection
var connectionsByIp = {}; // ip -> [ws connections]
var rooms = {};         // roomName -> Set of userIds

/**
 * Initialize WebSocket server on existing HTTP server.
 * @param {http.Server} server
 * @returns {WebSocket.Server} The WebSocket server instance
 */
function initWebSocket(server) {
  var WebSocket = require('ws');
  var wss = new WebSocket.Server({ server: server, path: '/ws' });

  wss.on('connection', function(ws, req) {
    var ip = req.socket.remoteAddress;
    var userId = null;

    console.log('WebSocket connected from:', ip);

    // Track by IP
    if (!connectionsByIp[ip]) connectionsByIp[ip] = [];
    connectionsByIp[ip].push(ws);

    ws.on('message', function(message) {
      try {
        var data = JSON.parse(message);
        handleMessage(ws, data, userId);
      } catch (e) {
        sendToClient(ws, { type: 'error', message: 'Invalid message format' });
      }
    });

    ws.on('close', function() {
      handleDisconnect(ws, userId, ip);
    });

    ws.on('error', function(err) {
      console.error('WebSocket error:', err.message);
      handleDisconnect(ws, userId, ip);
    });

    // Send welcome message
    sendToClient(ws, { type: 'connected', message: 'Connected to English Learning Platform WS', timestamp: new Date().toISOString() });

    // Heartbeat/ping interval
    var pingInterval = setInterval(function() {
      if (ws.readyState === ws.OPEN) {
        ws.ping();
      } else {
        clearInterval(pingInterval);
      }
    }, 30000);
  });

  wss.on('error', function(err) {
    console.error('WSS error:', err.message);
  });

  console.log('WebSocket server initialized');
  return wss;
}

/**
 * Handle incoming messages from clients.
 */
function handleMessage(ws, data, userId) {
  switch (data.type) {
    case 'auth':
      // Authenticate this connection with a user ID
      if (data.userId) {
        userId = data.userId;
        ws.userId = userId;
        connections[userId] = ws;
        sendToClient(ws, { type: 'authenticated', userId: userId, timestamp: new Date().toISOString() });

        // Broadcast presence update
        broadcastPresence(userId, true);
      }
      break;

    case 'join_room':
      if (data.room && userId) {
        joinRoom(data.room, userId);
        sendToClient(ws, { type: 'room_joined', room: data.room, members: getRoomMembers(data.room).length });
      }
      break;

    case 'leave_room':
      if (data.room && userId) {
        leaveRoom(data.room, userId);
        sendToClient(ws, { type: 'room_left', room: data.room });
      }
      break;

    case 'game_action':
      // Relay game actions to room participants
      if (data.room && data.action) {
        broadcastToRoom(data.room, {
          type: 'game_update',
          action: data.action,
          payload: data.payload || {},
          senderId: userId,
          timestamp: new Date().toISOString()
        }, userId);
      }
      break;

    case 'typing':
      // Broadcast typing indicator
      if (data.conversationPartner) {
        var partnerWs = connections[data.conversationPartner];
        if (partnerWs && partnerWs.readyState === partnerWs.OPEN) {
          sendToClient(partnerWs, { type: 'user_typing', userId: userId, isTyping: data.isTyping || true });
        }
      }
      break;

    case 'ping':
      sendToClient(ws, { type: 'pong', timestamp: new Date().toISOString() });
      break;

    default:
      sendToClient(ws, { type: 'error', message: 'Unknown message type: ' + data.type });
  }
}

/**
 * Handle disconnection cleanup.
 */
function handleDisconnect(ws, userId, ip) {
  if (userId) {
    delete connections[userId];
    // Leave all rooms this user was in
    for (var room in rooms) {
      leaveRoom(room, userId);
    }
    broadcastPresence(userId, false);
  }

  if (ip && connectionsByIp[ip]) {
    var idx = connectionsByIp[ip].indexOf(ws);
    if (idx !== -1) connectionsByIp[ip].splice(idx, 1);
    if (connectionsByP[ip].length === 0) delete connectionsByIp[ip];
  }
}

/**
 * Join a room.
 */
function joinRoom(roomName, userId) {
  if (!rooms[roomName]) rooms[roomName] = new Set();
  rooms[roomName].add(userId);
}

/**
 * Leave a room.
 */
function leaveRoom(roomName, userId) {
  if (rooms[roomName]) {
    rooms[roomName].delete(userId);
    if (rooms[roomName].size === 0) delete rooms[roomName];
  }
}

/**
 * Get members of a room.
 */
function getRoomMembers(roomName) {
  return rooms[roomName] ? Array.from(rooms[roomName]) : [];
}

/**
 * Send data to a specific client.
 */
function sendToClient(ws, data) {
  if (ws && ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

/**
 * Broadcast to all users in a room except sender.
 */
function broadcastToRoom(roomName, data, excludeUserId) {
  var members = getRoomMembers(roomName);
  for (var i = 0; i < members.length; i++) {
    var memberWs = connections[members[i]];
    if (memberWs && memberWs.readyState === memberWs.OPEN && members[i] !== excludeUserId) {
      sendToClient(memberWs, data);
    }
  }
}

/**
 * Broadcast to all connected users.
 */
function broadcast(data, excludeUserId) {
  for (var uid in connections) {
    if (uid !== excludeUserId) {
      var ws = connections[uid];
      if (ws && ws.readyState === ws.OPEN) {
        sendToClient(ws, data);
      }
    }
  }
}

/**
 * Send notification to a specific user via WebSocket.
 */
function notifyUser(userId, notification) {
  var ws = connections[userId];
  if (ws && ws.readyState === ws.OPEN) {
    sendToClient(ws, {
      type: 'notification',
      data: notification,
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Broadcast presence (online/offline) change.
 */
function broadcastPresence(userId, isOnline) {
  broadcast({
    type: 'presence_change',
    userId: userId,
    online: isOnline,
    timestamp: new Date().toISOString()
  }, userId);
}

/**
 * Get active connection count.
 */
function getConnectionCount() {
  return Object.keys(connections).length;
}

module.exports = {
  initWebSocket: initWebSocket,
  sendToClient: sendToClient,
  broadcast: broadcast,
  broadcastToRoom: broadcastToRoom,
  notifyUser: notifyUser,
  joinRoom: joinRoom,
  leaveRoom: leaveRoom,
  getRoomMembers: getRoomMembers,
  getConnectionCount: getConnectionCount,
  broadcastPresence: broadcastPresence,
  connections: connections,
  rooms: rooms
};
