class ChessClient {
    constructor() {
        this.socket = io();
        this.gameState = null;
        this.selectedSquare = null;
        this.playerColor = null;
        this.playerName = null;
        this.validMoves = [];
        
        this.pieceSymbols = {
            white: {
                king: '♔', queen: '♕', rook: '♖',
                bishop: '♗', knight: '♘', pawn: '♙'
            },
            black: {
                king: '♚', queen: '♛', rook: '♜',
                bishop: '♝', knight: '♞', pawn: '♟'
            }
        };
        
        this.initializeUI();
        this.setupSocketListeners();
        this.showJoinModal();
    }

    initializeUI() {
        this.boardElement = document.getElementById('chess-board');
        this.gameStatusElement = document.getElementById('game-status');
        this.currentTurnElement = document.getElementById('current-turn');
        this.moveListElement = document.getElementById('move-list');
        this.joinModal = document.getElementById('join-modal');
        this.messageContainer = document.getElementById('message-container');
        
        // Create the chess board
        this.createBoard();
        
        // Setup event listeners
        document.getElementById('join-form').addEventListener('submit', this.handleJoinGame.bind(this));
        document.getElementById('new-game-btn').addEventListener('click', this.handleNewGame.bind(this));
        document.getElementById('resign-btn').addEventListener('click', this.handleResign.bind(this));
    }

    createBoard() {
        this.boardElement.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                square.addEventListener('click', this.handleSquareClick.bind(this));
                this.boardElement.appendChild(square);
            }
        }
    }

    setupSocketListeners() {
        this.socket.on('gameUpdate', (gameState) => {
            this.gameState = gameState;
            this.updateUI();
        });

        this.socket.on('gameStart', (gameState) => {
            this.gameState = gameState;
            this.playerColor = gameState.players[this.socket.id]?.color;
            this.showMessage('Game started! You are playing as ' + this.playerColor, 'success');
            this.updateUI();
        });

        this.socket.on('moveMade', (moveData) => {
            this.addMoveToHistory(moveData);
            this.clearSelection();
        });

        this.socket.on('invalidMove', (message) => {
            this.showMessage(message, 'error');
            this.clearSelection();
        });

        this.socket.on('playerDisconnected', (playerId) => {
            this.showMessage('Opponent disconnected', 'warning');
        });

        this.socket.on('error', (message) => {
            this.showMessage(message, 'error');
        });
    }

    showJoinModal() {
        this.joinModal.style.display = 'flex';
    }

    hideJoinModal() {
        this.joinModal.style.display = 'none';
    }

    handleJoinGame(event) {
        event.preventDefault();
        const playerName = document.getElementById('player-name').value.trim();
        
        if (playerName) {
            this.playerName = playerName;
            this.socket.emit('joinGame', playerName);
            this.hideJoinModal();
            this.showMessage('Joining game...', 'info');
        }
    }

    handleSquareClick(event) {
        if (!this.gameState || this.gameState.gameStatus !== 'active') {
            return;
        }

        const row = parseInt(event.target.dataset.row);
        const col = parseInt(event.target.dataset.col);
        const clickedSquare = { row, col };

        if (this.selectedSquare) {
            // Try to make a move
            if (this.isValidMove(clickedSquare)) {
                this.makeMove(this.selectedSquare, clickedSquare);
            } else {
                // Select new piece or deselect
                this.selectSquare(clickedSquare);
            }
        } else {
            // Select a piece
            this.selectSquare(clickedSquare);
        }
    }

    selectSquare(square) {
        const piece = this.gameState.board[square.row][square.col];
        
        // Clear previous selection
        this.clearSelection();
        
        // Only select pieces of the current player's color
        if (piece && piece.color === this.playerColor && 
            this.gameState.currentPlayer === this.playerColor) {
            
            this.selectedSquare = square;
            this.highlightSquare(square, 'selected');
            this.calculateValidMoves(square);
        }
    }

    clearSelection() {
        this.selectedSquare = null;
        this.validMoves = [];
        
        // Remove all highlights
        document.querySelectorAll('.square').forEach(square => {
            square.classList.remove('selected', 'valid-move', 'last-move');
        });
    }

    calculateValidMoves(fromSquare) {
        // This is a simplified version - in a real game, you'd calculate all valid moves
        this.validMoves = [];
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const toSquare = { row, col };
                if (this.isBasicValidMove(fromSquare, toSquare)) {
                    this.validMoves.push(toSquare);
                    this.highlightSquare(toSquare, 'valid-move');
                }
            }
        }
    }

    isBasicValidMove(from, to) {
        // Basic validation - this should match server-side logic
        const piece = this.gameState.board[from.row][from.col];
        const targetPiece = this.gameState.board[to.row][to.col];
        
        // Can't capture own pieces
        if (targetPiece && targetPiece.color === piece.color) {
            return false;
        }
        
        // Add basic piece movement rules here
        return true;
    }

    isValidMove(toSquare) {
        return this.validMoves.some(move => 
            move.row === toSquare.row && move.col === toSquare.col
        );
    }

    makeMove(from, to) {
        this.socket.emit('makeMove', { from, to });
    }

    highlightSquare(square, className) {
        const squareElement = document.querySelector(
            `[data-row="${square.row}"][data-col="${square.col}"]`
        );
        if (squareElement) {
            squareElement.classList.add(className);
        }
    }

    updateUI() {
        if (!this.gameState) return;

        this.updateBoard();
        this.updateGameInfo();
        this.updatePlayerInfo();
    }

    updateBoard() {
        const squares = document.querySelectorAll('.square');
        
        squares.forEach(square => {
            const row = parseInt(square.dataset.row);
            const col = parseInt(square.dataset.col);
            const piece = this.gameState.board[row][col];
            
            if (piece) {
                square.textContent = this.pieceSymbols[piece.color][piece.type];
                square.classList.add('piece');
            } else {
                square.textContent = '';
                square.classList.remove('piece');
            }
        });
    }

    updateGameInfo() {
        const status = this.gameState.gameStatus;
        const currentPlayer = this.gameState.currentPlayer;
        
        if (status === 'waiting') {
            this.gameStatusElement.textContent = 'Waiting for another player...';
            this.currentTurnElement.textContent = 'Waiting for players...';
        } else if (status === 'active') {
            this.gameStatusElement.textContent = 'Game in progress';
            this.currentTurnElement.textContent = `${currentPlayer}'s turn`;
            
            if (currentPlayer === this.playerColor) {
                this.currentTurnElement.textContent += ' (Your turn)';
            }
        } else if (status === 'finished') {
            this.gameStatusElement.textContent = 'Game finished';
        }
    }

    updatePlayerInfo() {
        const players = this.gameState.players;
        
        Object.values(players).forEach(player => {
            const playerElement = document.getElementById(`${player.color}-player`);
            if (playerElement) {
                const nameElement = playerElement.querySelector('.player-name');
                nameElement.textContent = player.name;
                
                // Highlight active player
                if (player.color === this.gameState.currentPlayer) {
                    playerElement.classList.add('active');
                } else {
                    playerElement.classList.remove('active');
                }
            }
        });

        // Update captured pieces
        this.updateCapturedPieces();
    }

    updateCapturedPieces() {
        const whiteCaptured = document.getElementById('white-captured');
        const blackCaptured = document.getElementById('black-captured');
        
        whiteCaptured.innerHTML = '';
        blackCaptured.innerHTML = '';
        
        this.gameState.capturedPieces.white.forEach(piece => {
            const pieceElement = document.createElement('span');
            pieceElement.className = 'captured-piece';
            pieceElement.textContent = this.pieceSymbols.white[piece.type];
            whiteCaptured.appendChild(pieceElement);
        });
        
        this.gameState.capturedPieces.black.forEach(piece => {
            const pieceElement = document.createElement('span');
            pieceElement.className = 'captured-piece';
            pieceElement.textContent = this.pieceSymbols.black[piece.type];
            blackCaptured.appendChild(pieceElement);
        });
    }

    addMoveToHistory(moveData) {
        const moveItem = document.createElement('div');
        moveItem.className = 'move-item';
        
        const moveText = this.formatMove(moveData);
        const timeText = new Date().toLocaleTimeString();
        
        moveItem.innerHTML = `
            <span>${moveText}</span>
            <span>${timeText}</span>
        `;
        
        this.moveListElement.appendChild(moveItem);
        this.moveListElement.scrollTop = this.moveListElement.scrollHeight;
    }

    formatMove(moveData) {
        const { from, to, player } = moveData;
        const fromNotation = this.squareToNotation(from);
        const toNotation = this.squareToNotation(to);
        
        return `${player.name}: ${fromNotation}-${toNotation}`;
    }

    squareToNotation(square) {
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
        
        return files[square.col] + ranks[square.row];
    }

    handleNewGame() {
        if (confirm('Start a new game? This will disconnect you from the current game.')) {
            location.reload();
        }
    }

    handleResign() {
        if (confirm('Are you sure you want to resign?')) {
            this.socket.emit('resign');
        }
    }

    showMessage(text, type = 'info') {
        const message = document.createElement('div');
        message.className = `message ${type}`;
        message.textContent = text;
        
        this.messageContainer.appendChild(message);
        
        setTimeout(() => {
            message.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (message.parentNode) {
                    this.messageContainer.removeChild(message);
                }
            }, 300);
        }, 3000);
    }
}

// Add slideOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize the chess client when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChessClient();
});
