const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const text = {
  player: "\u73a9\u5bb6",
  computer: "\u96fb\u8166",
  onlineYou: "\u4f60",
  onlineOpponent: "\u5c0d\u624b",
  turn: "\u8f2a\u5230",
  thinking: "\u96fb\u8166\u601d\u8003\u4e2d...",
  waitingOnline: "\u7b49\u5f85\u5c0d\u624b\u4e0b\u68cb...",
  notConnected: "\u672a\u9023\u7dda",
  creatingInvite: "\u6b63\u5728\u5efa\u7acb\u9080\u8acb\u78bc...",
  inviteReady: "\u9080\u8acb\u78bc\u5df2\u7522\u751f\uff0c\u8acb\u50b3\u7d66\u5c0d\u624b",
  answerReady: "\u56de\u8986\u78bc\u5df2\u7522\u751f\uff0c\u8acb\u50b3\u56de\u7d66\u5efa\u7acb\u36938\u6232\u7684\u4eba",
  copied: "\u5df2\u8907\u88fd\u77ed\u78bc",
  copyFailed: "\u7121\u6cd5\u81ea\u52d5\u8907\u88fd\uff0c\u8acb\u624b\u52d5\u8907\u88fd",
  roomCreated: "\u904a\u6232\u9593\u5df2\u5efa\u7acb\uff0c\u628a 6 \u4f4d\u904a\u6232\u9593\u865f\u78bc\u7d66\u5c0d\u624b",
  roomJoined: "\u5df2\u52a0\u5165\u904a\u6232\u9593\uff0c\u6b63\u5728\u9023\u7dda...",
  roomWaiting: "\u7b49\u5f85\u5c0d\u624b\u52a0\u5165...",
  roomUnavailable: "\u904a\u6232\u9593\u865f\u78bc\u9700\u8981\u90e8\u7f72\u5230 Netlify \u5f8c\u624d\u80fd\u4f7f\u7528",
  roomNotFound: "\u627e\u4e0d\u5230\u9019\u500b\u904a\u6232\u9593\u865f\u78bc",
  connected: "\u5df2\u9023\u7dda",
  disconnected: "\u5df2\u65b7\u958b\u9023\u7dda",
  pasteInvite: "\u8acb\u5148\u8cbc\u4e0a\u9080\u8acb\u78bc",
  pasteAnswer: "\u8acb\u5148\u8cbc\u4e0a\u56de\u8986\u78bc",
  invalidCode: "\u9023\u7dda\u78bc\u683c\u5f0f\u4e0d\u6b63\u78ba",
  xWins: "\u73a9\u5bb6 X \u7372\u52dd\uff01",
  oWins: "\u73a9\u5bb6 O \u7372\u52dd\uff01",
  computerWins: "\u96fb\u8166\u7372\u52dd\uff01",
  draw: "\u5e73\u624b\uff0c\u518d\u4f86\u4e00\u5c40\uff01",
  swapO: "\u63db O \u5148\u624b",
  swapX: "\u63db X \u5148\u624b",
  gridLabel: "\u7b2c {number} \u683c",
  occupiedLabel: "\u7b2c {number} \u683c\uff0c\u5df2\u4e0b {mark}",
};

const cells = Array.from(document.querySelectorAll(".cell"));
const statusText = document.querySelector("#status");
const newRoundButton = document.querySelector("#newRound");
const resetScoresButton = document.querySelector("#resetScores");
const swapStarterButton = document.querySelector("#swapStarter");
const computerStartsCheckbox = document.querySelector("#computerStarts");
const modeButtons = Array.from(document.querySelectorAll(".mode-button"));
const computerToggleRow = computerStartsCheckbox.closest(".toggle-row");
const onlinePanel = document.querySelector("#onlinePanel");
const connectionStatus = document.querySelector("#connectionStatus");
const roomCodeInput = document.querySelector("#roomCode");
const createRoomButton = document.querySelector("#createRoom");
const joinRoomButton = document.querySelector("#joinRoom");
const hostGameButton = document.querySelector("#hostGame");
const joinGameButton = document.querySelector("#joinGame");
const disconnectOnlineButton = document.querySelector("#disconnectOnline");
const acceptAnswerButton = document.querySelector("#acceptAnswer");
const copyOutgoingCodeButton = document.querySelector("#copyOutgoingCode");
const incomingCode = document.querySelector("#incomingCode");
const outgoingCode = document.querySelector("#outgoingCode");
const scoreX = document.querySelector("#scoreX");
const scoreO = document.querySelector("#scoreO");
const scoreDraw = document.querySelector("#scoreDraw");
const playerCards = document.querySelectorAll("[data-player-card]");

let board = Array(9).fill("");
let currentPlayer = "X";
let starter = "X";
let mode = "human";
let isRoundOver = false;
let isComputerThinking = false;
let isApplyingRemoteMove = false;
let scores = {
  X: 0,
  O: 0,
  draw: 0,
};

let online = {
  answerTimer: null,
  peer: null,
  channel: null,
  role: "",
  localMark: "",
  remoteMark: "",
  connected: false,
};

function setStatus(message) {
  statusText.textContent = message;
}

function setConnection(message, connected = false) {
  connectionStatus.textContent = message;
  connectionStatus.classList.toggle("connected", connected);
}

function getCurrentActor() {
  if (mode === "computer" && currentPlayer === "O") {
    return text.computer;
  }

  if (mode === "online") {
    if (!online.connected) {
      return text.onlineOpponent;
    }

    return currentPlayer === online.localMark ? `${text.onlineYou} ${currentPlayer}` : `${text.onlineOpponent} ${currentPlayer}`;
  }

  return `${text.player} ${currentPlayer}`;
}

function updateScoreboard() {
  scoreX.textContent = scores.X;
  scoreO.textContent = scores.O;
  scoreDraw.textContent = scores.draw;

  playerCards.forEach((card) => {
    card.classList.toggle("active", card.dataset.playerCard === currentPlayer && !isRoundOver);
  });
}

function canLocalPlayerMove() {
  if (mode === "computer") {
    return currentPlayer === "X" && !isComputerThinking;
  }

  if (mode === "online") {
    return online.connected && currentPlayer === online.localMark;
  }

  return true;
}

function updatePreview() {
  cells.forEach((cell, index) => {
    const showPreview = !board[index] && !isRoundOver && canLocalPlayerMove();
    cell.dataset.preview = showPreview ? currentPlayer : "";
    cell.classList.toggle("preview", showPreview);
  });
}

function updateControls() {
  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });

  computerToggleRow.classList.toggle("hidden", mode !== "computer");
  onlinePanel.classList.toggle("hidden", mode !== "online");
  swapStarterButton.disabled = mode === "computer" || mode === "online";
  swapStarterButton.textContent = starter === "X" ? text.swapO : text.swapX;
  disconnectOnlineButton.disabled = !online.peer;
  acceptAnswerButton.disabled = !(mode === "online" && online.role === "host" && !online.connected);
  copyOutgoingCodeButton.disabled = !outgoingCode.value.trim();
}

async function roomRequest(action, data = {}) {
  const response = await fetch("/api/room", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, ...data }),
  });

  if (!response.ok) {
    throw new Error("room_request_failed");
  }

  return response.json();
}

function findWinningLine(targetBoard = board) {
  return winningLines.find(([a, b, c]) => {
    return targetBoard[a] && targetBoard[a] === targetBoard[b] && targetBoard[a] === targetBoard[c];
  });
}

function getWinner(targetBoard = board) {
  const line = findWinningLine(targetBoard);
  return line ? targetBoard[line[0]] : "";
}

function getEmptyCells(targetBoard = board) {
  return targetBoard
    .map((mark, index) => (mark ? null : index))
    .filter((index) => index !== null);
}

function setCell(index, mark, highlight = false) {
  const cell = cells[index];
  board[index] = mark;
  cell.textContent = mark;
  cell.classList.add(mark.toLowerCase());
  cell.classList.toggle("computer-pick", highlight);
  cell.disabled = true;
  cell.setAttribute("aria-label", text.occupiedLabel.replace("{number}", index + 1).replace("{mark}", mark));
}

function getWinText() {
  if (mode === "computer" && currentPlayer === "O") {
    return text.computerWins;
  }

  if (mode === "online") {
    const who = currentPlayer === online.localMark ? text.onlineYou : text.onlineOpponent;
    return `${who} ${currentPlayer} \u7372\u52dd\uff01`;
  }

  return text[`${currentPlayer.toLowerCase()}Wins`];
}

function finishRound(winningLine) {
  if (winningLine) {
    isRoundOver = true;
    scores[currentPlayer] += 1;
    winningLine.forEach((index) => cells[index].classList.add("win"));
    setStatus(getWinText());
  } else if (board.every(Boolean)) {
    isRoundOver = true;
    scores.draw += 1;
    setStatus(text.draw);
  }

  if (isRoundOver) {
    cells.forEach((cell) => {
      cell.disabled = true;
      cell.dataset.preview = "";
      cell.classList.remove("preview");
    });
  }
}

function changeTurn() {
  currentPlayer = currentPlayer === "X" ? "O" : "X";

  if (mode === "online" && online.connected && currentPlayer !== online.localMark) {
    setStatus(text.waitingOnline);
  } else {
    setStatus(`${text.turn}${getCurrentActor()}`);
  }

  updatePreview();
}

function sendOnlineMessage(message) {
  if (online.channel && online.channel.readyState === "open") {
    online.channel.send(JSON.stringify(message));
  }
}

function playCell(index, highlight = false) {
  if (board[index] || isRoundOver || !canLocalPlayerMove()) {
    return false;
  }

  setCell(index, currentPlayer, highlight);

  if (mode === "online" && !isApplyingRemoteMove) {
    sendOnlineMessage({ type: "move", index });
  }

  const winningLine = findWinningLine();
  finishRound(winningLine);

  if (!isRoundOver) {
    changeTurn();
    maybePlayComputer();
  }

  updateScoreboard();
  updatePreview();
  return true;
}

function applyRemoteMove(index) {
  if (mode !== "online" || !online.connected || currentPlayer !== online.remoteMark || board[index] || isRoundOver) {
    return;
  }

  isApplyingRemoteMove = true;
  setCell(index, currentPlayer, true);

  const winningLine = findWinningLine();
  finishRound(winningLine);

  if (!isRoundOver) {
    changeTurn();
  }

  updateScoreboard();
  updatePreview();
  isApplyingRemoteMove = false;
}

function scoreMove(targetBoard, depth) {
  const winner = getWinner(targetBoard);

  if (winner === "O") {
    return 10 - depth;
  }

  if (winner === "X") {
    return depth - 10;
  }

  if (targetBoard.every(Boolean)) {
    return 0;
  }

  const isComputerTurn = depth % 2 === 0;
  const scoresForMoves = getEmptyCells(targetBoard).map((index) => {
    const nextBoard = [...targetBoard];
    nextBoard[index] = isComputerTurn ? "O" : "X";
    return scoreMove(nextBoard, depth + 1);
  });

  return isComputerTurn ? Math.max(...scoresForMoves) : Math.min(...scoresForMoves);
}

function chooseComputerMove() {
  const available = getEmptyCells();

  return available
    .map((index) => {
      const nextBoard = [...board];
      nextBoard[index] = "O";
      return {
        index,
        score: scoreMove(nextBoard, 1),
      };
    })
    .sort((a, b) => b.score - a.score || centerAndCorners(a.index) - centerAndCorners(b.index))[0].index;
}

function centerAndCorners(index) {
  const priority = {
    4: 0,
    0: 1,
    2: 1,
    6: 1,
    8: 1,
  };

  return priority[index] ?? 2;
}

function maybePlayComputer() {
  if (mode !== "computer" || currentPlayer !== "O" || isRoundOver) {
    return;
  }

  isComputerThinking = true;
  setStatus(text.thinking);
  updatePreview();

  window.setTimeout(() => {
    isComputerThinking = false;
    const move = chooseComputerMove();
    playCell(move, true);
  }, 420);
}

function resetBoard(sendReset = true) {
  board = Array(9).fill("");
  currentPlayer = starter;
  isRoundOver = false;
  isComputerThinking = false;

  cells.forEach((cell, index) => {
    cell.textContent = "";
    cell.disabled = false;
    cell.className = "cell";
    cell.dataset.preview = currentPlayer;
    cell.setAttribute("aria-label", text.gridLabel.replace("{number}", index + 1));
  });

  if (mode === "online" && online.connected && currentPlayer !== online.localMark) {
    setStatus(text.waitingOnline);
  } else {
    setStatus(`${text.turn}${getCurrentActor()}`);
  }

  if (mode === "online" && sendReset) {
    sendOnlineMessage({ type: "newRound" });
  }

  updateControls();
  updateScoreboard();
  updatePreview();
  maybePlayComputer();
}

function resetScores(sendReset = true) {
  scores = {
    X: 0,
    O: 0,
    draw: 0,
  };

  if (mode === "online" && sendReset) {
    sendOnlineMessage({ type: "resetScores" });
  }

  resetBoard(false);
}

function applyOnlineState(state) {
  scores = state.scores;
  starter = state.starter;
  board = [...state.board];
  currentPlayer = state.currentPlayer;
  isRoundOver = Boolean(state.isRoundOver);
  isComputerThinking = false;

  cells.forEach((cell, index) => {
    const mark = board[index];
    cell.textContent = mark;
    cell.disabled = Boolean(mark) || isRoundOver;
    cell.className = mark ? `cell ${mark.toLowerCase()}` : "cell";
    cell.dataset.preview = "";
    cell.setAttribute(
      "aria-label",
      mark ? text.occupiedLabel.replace("{number}", index + 1).replace("{mark}", mark) : text.gridLabel.replace("{number}", index + 1),
    );
  });

  const winningLine = findWinningLine();

  if (winningLine) {
    winningLine.forEach((index) => cells[index].classList.add("win"));
  }

  if (mode === "online" && online.connected && currentPlayer !== online.localMark && !isRoundOver) {
    setStatus(text.waitingOnline);
  } else if (!isRoundOver) {
    setStatus(`${text.turn}${getCurrentActor()}`);
  }

  updateControls();
  updateScoreboard();
  updatePreview();
}

function swapStarter() {
  starter = starter === "X" ? "O" : "X";
  resetBoard();
}

function setMode(nextMode) {
  if (mode === "online" && nextMode !== "online") {
    disconnectOnline();
  }

  mode = nextMode;
  starter = mode === "computer" && computerStartsCheckbox.checked ? "O" : "X";

  if (mode === "online") {
    starter = "X";
    setConnection(text.notConnected);
  }

  resetScores(false);
}

function bytesToBase64Url(bytes) {
  let binary = "";

  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

async function gzipText(value) {
  const stream = new Blob([value]).stream().pipeThrough(new CompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

async function gunzipText(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  return new TextDecoder().decode(buffer);
}

async function encodeCode(payload) {
  const json = JSON.stringify(payload);

  if ("CompressionStream" in window) {
    const compressed = await gzipText(json);
    return `T3.${bytesToBase64Url(compressed)}`;
  }

  return `T1.${bytesToBase64Url(new TextEncoder().encode(json))}`;
}

async function decodeCode(code) {
  const trimmed = code.trim();

  if (trimmed.startsWith("T3.")) {
    return JSON.parse(await gunzipText(base64UrlToBytes(trimmed.slice(3))));
  }

  if (trimmed.startsWith("T1.")) {
    return JSON.parse(new TextDecoder().decode(base64UrlToBytes(trimmed.slice(3))));
  }

  return JSON.parse(decodeURIComponent(escape(atob(trimmed))));
}

function waitForIceGathering(peer) {
  if (peer.iceGatheringState === "complete") {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const fallback = window.setTimeout(resolve, 1800);

    peer.addEventListener("icegatheringstatechange", () => {
      if (peer.iceGatheringState === "complete") {
        window.clearTimeout(fallback);
        resolve();
      }
    });
  });
}

function createPeer() {
  const peer = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
  });

  peer.addEventListener("connectionstatechange", () => {
    if (["failed", "disconnected", "closed"].includes(peer.connectionState)) {
      setConnection(text.disconnected);
      online.connected = false;
      updateControls();
      updatePreview();
    }
  });

  return peer;
}

async function prepareHostConnection() {
  disconnectOnline();
  mode = "online";
  online.role = "host";
  online.localMark = "X";
  online.remoteMark = "O";
  online.peer = createPeer();
  attachChannel(online.peer.createDataChannel("moves"));
  updateControls();

  const offer = await online.peer.createOffer();
  await online.peer.setLocalDescription(offer);
  await waitForIceGathering(online.peer);
  return encodeCode(online.peer.localDescription);
}

async function prepareGuestConnection(offerCode) {
  const offer = await decodeCode(offerCode);
  disconnectOnline();
  mode = "online";
  online.role = "guest";
  online.localMark = "O";
  online.remoteMark = "X";
  online.peer = createPeer();
  online.peer.addEventListener("datachannel", (event) => attachChannel(event.channel));
  await online.peer.setRemoteDescription(offer);
  const answer = await online.peer.createAnswer();
  await online.peer.setLocalDescription(answer);
  await waitForIceGathering(online.peer);
  return encodeCode(online.peer.localDescription);
}

function attachChannel(channel) {
  online.channel = channel;

  channel.addEventListener("open", () => {
    online.connected = true;
    setConnection(`${text.connected} - ${text.onlineYou} ${online.localMark}`, true);

    if (online.role === "host") {
      resetScores(false);
      sendOnlineMessage({ type: "sync", scores, starter, currentPlayer, board, isRoundOver });
    } else {
      resetBoard(false);
    }

    updateControls();
    updatePreview();
  });

  channel.addEventListener("close", () => {
    online.connected = false;
    setConnection(text.disconnected);
    updateControls();
    updatePreview();
  });

  channel.addEventListener("message", (event) => {
    handleOnlineMessage(JSON.parse(event.data));
  });
}

function handleOnlineMessage(message) {
  if (message.type === "move") {
    applyRemoteMove(message.index);
  }

  if (message.type === "newRound") {
    resetBoard(false);
  }

  if (message.type === "resetScores") {
    resetScores(false);
  }

  if (message.type === "sync") {
    applyOnlineState(message);
  }
}

async function hostOnlineGame() {
  setConnection(text.creatingInvite);
  outgoingCode.value = await prepareHostConnection();
  incomingCode.value = "";
  setConnection(text.inviteReady);
  acceptAnswerButton.disabled = false;
  updateControls();
}

async function joinOnlineGame() {
  try {
    outgoingCode.value = await prepareGuestConnection(incomingCode.value);
    setConnection(text.answerReady);
    updateControls();
  } catch {
    setConnection(incomingCode.value.trim() ? text.invalidCode : text.pasteInvite);
  }
}

async function createRoomGame() {
  try {
    setConnection(text.creatingInvite);
    const room = await roomRequest("create");
    const offerCode = await prepareHostConnection();
    await roomRequest("putOffer", { code: room.code, offer: offerCode });
    roomCodeInput.value = room.code;
    outgoingCode.value = offerCode;
    setConnection(text.roomCreated);

    online.answerTimer = window.setInterval(async () => {
      try {
        const result = await roomRequest("getAnswer", { code: room.code });

        if (result.answer && online.peer && !online.connected) {
          window.clearInterval(online.answerTimer);
          online.answerTimer = null;
          incomingCode.value = result.answer;
          await online.peer.setRemoteDescription(await decodeCode(result.answer));
          setConnection("\u6b63\u5728\u9023\u7dda...");
        }
      } catch {
        setConnection(text.roomUnavailable);
      }
    }, 1800);
  } catch {
    setConnection(text.roomUnavailable);
  }

  updateControls();
}

async function joinRoomGame() {
  try {
    const code = roomCodeInput.value.trim().toUpperCase();
    roomCodeInput.value = code;

    if (!code) {
      setConnection(text.roomNotFound);
      return;
    }

    setConnection(text.roomWaiting);
    const room = await roomRequest("getOffer", { code });

    if (!room.offer) {
      setConnection(text.roomNotFound);
      return;
    }

    const answerCode = await prepareGuestConnection(room.offer);
    outgoingCode.value = answerCode;
    await roomRequest("putAnswer", { code, answer: answerCode });
    setConnection(text.roomJoined);
  } catch {
    setConnection(text.roomUnavailable);
  }

  updateControls();
}

async function acceptOnlineAnswer() {
  try {
    if (!online.peer) {
      return;
    }

    const answer = await decodeCode(incomingCode.value);
    await online.peer.setRemoteDescription(answer);
    setConnection("\u6b63\u5728\u9023\u7dda...");
  } catch {
    setConnection(incomingCode.value.trim() ? text.invalidCode : text.pasteAnswer);
  }
}

function disconnectOnline() {
  if (online.answerTimer) {
    window.clearInterval(online.answerTimer);
  }

  if (online.channel) {
    online.channel.close();
  }

  if (online.peer) {
    online.peer.close();
  }

  online = {
    answerTimer: null,
    peer: null,
    channel: null,
    role: "",
    localMark: "",
    remoteMark: "",
    connected: false,
  };

  incomingCode.value = "";
  outgoingCode.value = "";
  setConnection(text.notConnected);
  updateControls();
  updatePreview();
}

async function copyOutgoingCode() {
  const code = outgoingCode.value.trim();

  if (!code) {
    return;
  }

  try {
    await navigator.clipboard.writeText(code);
    setConnection(text.copied, online.connected);
  } catch {
    outgoingCode.select();
    setConnection(text.copyFailed, online.connected);
  }
}

cells.forEach((cell, index) => {
  cell.addEventListener("click", () => playCell(index));
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

computerStartsCheckbox.addEventListener("change", () => {
  starter = computerStartsCheckbox.checked ? "O" : "X";
  resetScores();
});

newRoundButton.addEventListener("click", () => resetBoard());
resetScoresButton.addEventListener("click", () => resetScores());
swapStarterButton.addEventListener("click", swapStarter);
hostGameButton.addEventListener("click", hostOnlineGame);
joinGameButton.addEventListener("click", joinOnlineGame);
createRoomButton.addEventListener("click", createRoomGame);
joinRoomButton.addEventListener("click", joinRoomGame);
acceptAnswerButton.addEventListener("click", acceptOnlineAnswer);
disconnectOnlineButton.addEventListener("click", disconnectOnline);
copyOutgoingCodeButton.addEventListener("click", copyOutgoingCode);

window.addEventListener("keydown", (event) => {
  const number = Number(event.key);

  if (number >= 1 && number <= 9) {
    playCell(number - 1);
  }
});

resetBoard();
