const snakes = {
    17: 4,
    25: 5,
    38: 15,
    52: 29,
    64: 36,
    70: 48,
    87: 56,
    99: 54
};

const ladders = {
    6: 27,
    11: 49,
    46: 68,
    60: 83
};

let gameMode = "ai"; // 'ai' (Human vs AI) or 'pvp' (Human vs Human)
let positions = { 1: 0, 2: 0 };
let currentPlayer = 1;
let gameOver = false;
let aiTimeout = null;

const boardEl = document.getElementById("board");

// Switch between Human vs AI and Human vs Human
function setMode(mode) {
    gameMode = mode;
    document.getElementById("aiModeBtn").classList.toggle("active", mode === "ai");
    document.getElementById("pvpModeBtn").classList.toggle("active", mode === "pvp");
    resetGame();
}

// Build 10x10 Zig-Zag Board (100 down to 1)
function createBoard() {
    boardEl.innerHTML = "";
    for (let row = 9; row >= 0; row--) {
        let rowCells = [];
        for (let col = 0; col < 10; col++) {
            let num = row * 10 + col + 1;
            rowCells.push(num);
        }
        if (row % 2 === 1) {
            rowCells.reverse();
        }

        rowCells.forEach(num => {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.id = `cell-${num}`;

            let label = `<span>${num}</span>`;
            if (ladders[num]) {
                cell.classList.add("ladder");
                label += `<span class="jump-info">🪜→${ladders[num]}</span>`;
            } else if (snakes[num]) {
                cell.classList.add("snake");
                label += `<span class="jump-info">🐍→${snakes[num]}</span>`;
            }

            cell.innerHTML = `${label}<div class="tokens" id="tokens-${num}"></div>`;
            boardEl.appendChild(cell);
        });
    }
    updateTokens();
}
function updateTokens() {
    document.querySelectorAll(".tokens").forEach(el => (el.innerHTML = ""));

    [1, 2].forEach(player => {
        let pos = positions[player];
        if (pos > 0 && pos <= 100) {
            const token = document.createElement("span");
            token.className = `token p${player}`;
            token.title = player === 1 ? "Player 1" : (gameMode === "ai" ? "AI" : "Player 2");
            document.getElementById(`tokens-${pos}`).appendChild(token);
        }
    });
}

function getPlayerName(player) {
    if (player === 1) return "Player 1";
    return gameMode === "ai" ? "AI" : "Player 2";
}

function rollDice(isAiTurn = false) {
    if (gameOver) return;
    // Prevent human from clicking while AI is rolling
    if (gameMode === "ai" && currentPlayer === 2 && !isAiTurn) return;

    const diceBox = document.getElementById("diceBox");
    const statusLog = document.getElementById("statusLog");
    const rollBtn = document.getElementById("rollBtn");

    diceBox.classList.add("shake");
    setTimeout(() => diceBox.classList.remove("shake"), 200);

    const dice = Math.floor(Math.random() * 6) + 1;
    diceBox.innerText = dice;

    let pName = getPlayerName(currentPlayer);
    let pos = positions[currentPlayer];
    let nextPos = pos + dice;
    let message = `${pName} rolled a ${dice}.`;

    if (nextPos > 100) {
        message += ` Needs exact ${100 - pos} to win!`;
    } else {
        pos = nextPos;
        if (ladders[pos]) {
            message += ` Climbed a ladder from ${pos} to ${ladders[pos]}! 🪜`;
            pos = ladders[pos];
        } else if (snakes[pos]) {
            message += ` Bitten by a snake at ${pos}, down to ${snakes[pos]}! 🐍`;
            pos = snakes[pos];
        }
        positions[currentPlayer] = pos;
    }

    updateTokens();
    statusLog.innerText = message;

    // Check Win
    if (positions[currentPlayer] === 100) {
        document.getElementById("turnText").innerText = `🎉 ${pName} Wins! 🎉`;
        rollBtn.disabled = true;
        gameOver = true;
        return;
    }

    // Switch Turn (unless rolled a 6)
    if (dice !== 6) {
        currentPlayer = currentPlayer === 1 ? 2 : 1;
    } else {
        statusLog.innerText += " Rolled a 6 — bonus turn!";
    }

    updateTurnUI();

    // Trigger AI move automatically if it's AI's turn
    if (gameMode === "ai" && currentPlayer === 2 && !gameOver) {
        rollBtn.disabled = true;
        aiTimeout = setTimeout(() => {
            rollDice(true);
        }, 900);
    } else {
        rollBtn.disabled = false;
    }
}

function updateTurnUI() {
    const turnText = document.getElementById("turnText");
    if (currentPlayer === 1) {
        turnText.innerText = "🔵 Player 1's Turn";
        turnText.style.color = "#1976d2";
    } else {
        turnText.innerText = gameMode === "ai" ? "🔴 AI's Turn..." : "🔴 Player 2's Turn";
        turnText.style.color = "#d32f2f";
    }
}

function resetGame() {
    clearTimeout(aiTimeout);
    positions = { 1: 0, 2: 0 };
    currentPlayer = 1;
    gameOver = false;

    const modeLabel = gameMode === "ai" ? "Human vs AI" : "Human vs Human";
    document.getElementById("diceBox").innerText = "🎲";
    document.getElementById("statusLog").innerText = `${modeLabel} mode ready! Player 1 starts.`;
    document.getElementById("rollBtn").disabled = false;

    updateTokens();
    updateTurnUI();
}

createBoard();
