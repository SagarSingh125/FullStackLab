const boardElement = document.getElementById("chessboard");
const turnIndicator = document.getElementById("turn-indicator");
const resetBtn = document.getElementById("reset-btn");

const pieceSymbols = {
  r: "♜", n: "♞", b: "♝", q: "♛", k: "♚", p: "♟",
  R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔", P: "♙"
};

const initialSetup = [
  ["r", "n", "b", "q", "k", "b", "n", "r"],
  ["p", "p", "p", "p", "p", "p", "p", "p"],
  ["", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", ""],
  ["P", "P", "P", "P", "P", "P", "P", "P"],
  ["R", "N", "B", "Q", "K", "B", "N", "R"]
];

let boardState = [];
let selectedSquare = null;
let validMoves = [];
let currentTurn = "white";
let gameOver = false;

function initGame() {
  boardState = initialSetup.map(row => [...row]);
  selectedSquare = null;
  validMoves = [];
  currentTurn = "white";
  gameOver = false;
  updateStatus();
  renderBoard();
}

function isWhite(piece) {
  return piece !== "" && piece === piece.toUpperCase();
}

function isBlack(piece) {
  return piece !== "" && piece === piece.toLowerCase();
}

function isAlly(piece, turn) {
  return turn === "white" ? isWhite(piece) : isBlack(piece);
}

function isEnemy(piece, turn) {
  return turn === "white" ? isBlack(piece) : isWhite(piece);
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

// Generate pseudo-legal moves for a piece based on chess rules
function getPseudoLegalMoves(board, row, col) {
  const piece = board[row][col];
  if (!piece) return [];

  const moves = [];
  const turn = isWhite(piece) ? "white" : "black";
  const type = piece.toLowerCase();

  const addSlideMoves = (directions) => {
    for (const [dr, dc] of directions) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const target = board[r][c];
        if (!target) {
          moves.push({ row: r, col: c });
        } else {
          if (isEnemy(target, turn)) moves.push({ row: r, col: c });
          break; // Blocked by piece
        }
        r += dr;
        c += dc;
      }
    }
  };

  if (type === "p") {
    const dir = turn === "white" ? -1 : 1;
    const startRow = turn === "white" ? 6 : 1;

    // 1 step forward
    if (inBounds(row + dir, col) && !board[row + dir][col]) {
      moves.push({ row: row + dir, col });
      // 2 steps forward from starting rank
      if (row === startRow && !board[row + 2 * dir][col]) {
        moves.push({ row: row + 2 * dir, col });
      }
    }

    // Diagonal captures
    for (const dc of [-1, 1]) {
      const r = row + dir;
      const c = col + dc;
      if (inBounds(r, c) && isEnemy(board[r][c], turn)) {
        moves.push({ row: r, col: c });
      }
    }
  } else if (type === "r") {
    addSlideMoves([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  } else if (type === "b") {
    addSlideMoves([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  } else if (type === "q") {
    addSlideMoves([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
  } else if (type === "n") {
    const jumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of jumps) {
      const r = row + dr;
      const c = col + dc;
      if (inBounds(r, c) && !isAlly(board[r][c], turn)) {
        moves.push({ row: r, col: c });
      }
    }
  } else if (type === "k") {
    const steps = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    for (const [dr, dc] of steps) {
      const r = row + dr;
      const c = col + dc;
      if (inBounds(r, c) && !isAlly(board[r][c], turn)) {
        moves.push({ row: r, col: c });
      }
    }
  }

  return moves;
}

// Check if a player's King is currently under attack
function isKingInCheck(board, turn) {
  const kingSymbol = turn === "white" ? "K" : "k";
  let kingPos = null;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === kingSymbol) {
        kingPos = { row: r, col: c };
        break;
      }
    }
  }
  if (!kingPos) return false;

  const opponent = turn === "white" ? "black" : "white";
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (isAlly(board[r][c], opponent)) {
        const enemyMoves = getPseudoLegalMoves(board, r, c);
        if (enemyMoves.some(m => m.row === kingPos.row && m.col === kingPos.col)) {
          return true;
        }
      }
    }
  }
  return false;
}

// Filter out moves that leave the current player's King in check
function getLegalMoves(board, row, col) {
  const piece = board[row][col];
  if (!piece) return [];
  const turn = isWhite(piece) ? "white" : "black";

  return getPseudoLegalMoves(board, row, col).filter(move => {
    const tempBoard = board.map(r => [...r]);
    tempBoard[move.row][move.col] = tempBoard[row][col];
    tempBoard[row][col] = "";
    return !isKingInCheck(tempBoard, turn);
  });
}

function hasAnyLegalMoves(board, turn) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (isAlly(board[r][c], turn) && getLegalMoves(board, r, c).length > 0) {
        return true;
      }
    }
  }
  return false;
}

function updateStatus() {
  const label = currentTurn === "white" ? "White" : "Black";
  const inCheck = isKingInCheck(boardState, currentTurn);
  const anyMoves = hasAnyLegalMoves(boardState, currentTurn);

  if (!anyMoves) {
    gameOver = true;
    if (inCheck) {
      const winner = currentTurn === "white" ? "Black" : "White";
      turnIndicator.textContent = `Checkmate! ${winner} Wins`;
    } else {
      turnIndicator.textContent = "Stalemate! Draw";
    }
    return;
  }

  turnIndicator.textContent = inCheck ? `Turn: ${label} (Check!)` : `Turn: ${label}`;
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = document.createElement("div");
      square.classList.add("square");
      square.classList.add((row + col) % 2 === 0 ? "light" : "dark");

      if (selectedSquare && selectedSquare.row === row && selectedSquare.col === col) {
        square.classList.add("selected");
      }

      const isTarget = validMoves.some(m => m.row === row && m.col === col);
      const piece = boardState[row][col];

      if (isTarget) {
        square.classList.add(piece ? "valid-capture" : "valid-move");
      }

      if (piece) {
        square.textContent = pieceSymbols[piece];
      }

      square.addEventListener("click", () => handleSquareClick(row, col));
      boardElement.appendChild(square);
    }
  }
}

function handleSquareClick(row, col) {
  if (gameOver) return;

  const clickedPiece = boardState[row][col];

  if (selectedSquare) {
    // Deselect if clicking the same square
    if (selectedSquare.row === row && selectedSquare.col === col) {
      selectedSquare = null;
      validMoves = [];
      renderBoard();
      return;
    }

    // Switch selection to another friendly piece
    if (isAlly(clickedPiece, currentTurn)) {
      selectedSquare = { row, col };
      validMoves = getLegalMoves(boardState, row, col);
      renderBoard();
      return;
    }

    // Execute move ONLY if it is in validMoves
    const chosenMove = validMoves.find(m => m.row === row && m.col === col);
    if (chosenMove) {
      let movingPiece = boardState[selectedSquare.row][selectedSquare.col];

      // Auto-promote pawn to Queen at the opposite end
      if (movingPiece === "P" && row === 0) movingPiece = "Q";
      if (movingPiece === "p" && row === 7) movingPiece = "q";

      boardState[row][col] = movingPiece;
      boardState[selectedSquare.row][selectedSquare.col] = "";

      selectedSquare = null;
      validMoves = [];
      currentTurn = currentTurn === "white" ? "black" : "white";
      updateStatus();
      renderBoard();
    }
    return;
  }

  // Select a friendly piece and calculate its legal moves
  if (isAlly(clickedPiece, currentTurn)) {
    selectedSquare = { row, col };
    validMoves = getLegalMoves(boardState, row, col);
    renderBoard();
  }
}

resetBtn.addEventListener("click", initGame);
initGame();
