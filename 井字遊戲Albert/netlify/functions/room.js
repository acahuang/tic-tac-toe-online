const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ttlMs = 20 * 60 * 1000;

global.rooms = global.rooms || new Map();

function json(statusCode, body) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(body),
  };
}

function createRoomCode() {
  let code = "";

  for (let index = 0; index < 6; index += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }

  return code;
}

function clearOldRooms(now) {
  for (const [code, room] of global.rooms.entries()) {
    if (now - room.updatedAt > ttlMs) {
      global.rooms.delete(code);
    }
  }
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers };
  }

  if (event.httpMethod !== "POST") {
    return json(405, { error: "method_not_allowed" });
  }

  const payload = JSON.parse(event.body || "{}");
  const now = Date.now();
  clearOldRooms(now);

  if (payload.action === "create") {
    let code = createRoomCode();

    while (global.rooms.has(code)) {
      code = createRoomCode();
    }

    global.rooms.set(code, {
      answer: "",
      createdAt: now,
      offer: "",
      updatedAt: now,
    });

    return json(200, { code });
  }

  const code = String(payload.code || "").trim().toUpperCase();

  if (!/^[A-Z2-9]{6}$/.test(code)) {
    return json(400, { error: "invalid_code" });
  }

  const room = global.rooms.get(code);

  if (!room) {
    return json(404, { error: "room_not_found" });
  }

  if (payload.action === "putOffer") {
    room.offer = String(payload.offer || "");
    room.updatedAt = now;
    return json(200, { ok: true });
  }

  if (payload.action === "getOffer") {
    return json(200, { offer: room.offer || "" });
  }

  if (payload.action === "putAnswer") {
    room.answer = String(payload.answer || "");
    room.updatedAt = now;
    return json(200, { ok: true });
  }

  if (payload.action === "getAnswer") {
    return json(200, { answer: room.answer || "" });
  }

  return json(400, { error: "unknown_action" });
};
