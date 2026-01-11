const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Game state management
class ChessGame {
    constructor(gameId) {
        this.gameId = gameId;
        this.players = {};
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.gameStatus = 'waiting'; // waiting, active, finished
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.isCheck = false;
        this.isCheckmate = false;
        this.isStalemate = false;
    }

    initializeBoard() {
        const board = Array(8).fill(null).map(() => Array(8).fill(null));
        
        // Place pawns
        for (let i = 0; i < 8; i++) {
            board[1][i] = { type: 'pawn', color: 'black' };
            board[6][i] = { type: 'pawn', color: 'white' };
        }
        
        // Place other pieces
        const pieceOrder = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
        for (let i = 0; i < 8; i++) {
            board[0][i] = { type: pieceOrder[i], color: 'black' };
            board[7][i] = { type: pieceOrder[i], color: 'white' };
        }
        
        return board;
    }

    addPlayer(playerId, playerName) {
        if (Object.keys(this.players).length >= 2) {
            return false;
        }
        
        const color = Object.keys(this.players).length === 0 ? 'white' : 'black';
        this.players[playerId] = {
            id: playerId,
            name: playerName,
            color: color
        };
        
        if (Object.keys(this.players).length === 2) {
            this.gameStatus = 'active';
        }
        
        return true;
    }

    removePlayer(playerId) {
        delete this.players[playerId];
        if (Object.keys(this.players).length === 0) {
            this.gameStatus = 'finished';
        }
    }

    isValidMove(from, to, playerId) {
        // Basic validation
        if (!this.players[playerId] || this.players[playerId].color !== this.currentPlayer) {
            return false;
        }
        
        const piece = this.board[from.row][from.col];
        if (!piece || piece.color !== this.currentPlayer) {
            return false;
        }
        
        // Add more sophisticated move validation here
        return this.validatePieceMove(piece, from, to);
    }

    validatePieceMove(piece, from, to) {
        const rowDiff = to.row - from.row;
        const colDiff = to.col - from.col;
        const absRowDiff = Math.abs(rowDiff);
        const absColDiff = Math.abs(colDiff);
        
        switch (piece.type) {
            case 'pawn':
                return this.validatePawnMove(piece, from, to, rowDiff, colDiff);
            case 'rook':
                return (rowDiff === 0 || colDiff === 0) && this.isPathClear(from, to);
            case 'bishop':
                return absRowDiff === absColDiff && this.isPathClear(from, to);
            case 'queen':
                return (rowDiff === 0 || colDiff === 0 || absRowDiff === absColDiff) && this.isPathClear(from, to);
            case 'king':
                return absRowDiff <= 1 && absColDiff <= 1;
            case 'knight':
                return (absRowDiff === 2 && absColDiff === 1) || (absRowDiff === 1 && absColDiff === 2);
            default:
                return false;
        }
    }

    validatePawnMove(piece, from, to, rowDiff, colDiff) {
        const direction = piece.color === 'white' ? -1 : 1;
        const startRow = piece.color === 'white' ? 6 : 1;
        
        // Forward move
        if (colDiff === 0) {
            if (rowDiff === direction && !this.board[to.row][to.col]) {
                return true;
            }
            if (from.row === startRow && rowDiff === 2 * direction && !this.board[to.row][to.col]) {
                return true;
            }
        }
        
        // Diagonal capture
        if (Math.abs(colDiff) === 1 && rowDiff === direction) {
            const targetPiece = this.board[to.row][to.col];
            return targetPiece && targetPiece.color !== piece.color;
        }
        
        return false;
    }

    isPathClear(from, to) {
        const rowStep = to.row > from.row ? 1 : to.row < from.row ? -1 : 0;
        const colStep = to.col > from.col ? 1 : to.col < from.col ? -1 : 0;
        
        let currentRow = from.row + rowStep;
        let currentCol = from.col + colStep;
        
        while (currentRow !== to.row || currentCol !== to.col) {
            if (this.board[currentRow][currentCol]) {
                return false;
            }
            currentRow += rowStep;
            currentCol += colStep;
        }
        
        return true;
    }

    makeMove(from, to, playerId) {
        if (!this.isValidMove(from, to, playerId)) {
            return false;
        }
        
        const piece = this.board[from.row][from.col];
        const capturedPiece = this.board[to.row][to.col];
        
        // Capture piece if present
        if (capturedPiece) {
            this.capturedPieces[capturedPiece.color].push(capturedPiece);
        }
        
        // Move piece
        this.board[to.row][to.col] = piece;
        this.board[from.row][from.col] = null;
        
        // Record move
        this.moveHistory.push({
            from,
            to,
            piece: piece.type,
            color: piece.color,
            captured: capturedPiece ? capturedPiece.type : null,
            timestamp: new Date()
        });
        
        // Switch turns
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        return true;
    }

    getGameState() {
        return {
            gameId: this.gameId,
            board: this.board,
            currentPlayer: this.currentPlayer,
            players: this.players,
            gameStatus: this.gameStatus,
            moveHistory: this.moveHistory,
            capturedPieces: this.capturedPieces,
            isCheck: this.isCheck,
            isCheckmate: this.isCheckmate,
            isStalemate: this.isStalemate
        };
    }
}

// Store active games
const activeGames = new Map();
const waitingPlayers = [];

io.on('connection', (socket) => {
    console.log('Player connected:', socket.id);

    socket.on('joinGame', (playerName) => {
        let game;
        let gameId;

        // Try to find a waiting game
        if (waitingPlayers.length > 0) {
            const waitingPlayer = waitingPlayers.shift();
            gameId = waitingPlayer.gameId;
            game = activeGames.get(gameId);
        } else {
            // Create new game
            gameId = uuidv4();
            game = new ChessGame(gameId);
            activeGames.set(gameId, game);
            waitingPlayers.push({ gameId, playerId: socket.id });
        }

        // Add player to game
        if (game.addPlayer(socket.id, playerName)) {
            socket.join(gameId);
            socket.gameId = gameId;
            socket.playerId = socket.id;

            // Notify all players in the game
            io.to(gameId).emit('gameUpdate', game.getGameState());
            
            if (game.gameStatus === 'active') {
                io.to(gameId).emit('gameStart', game.getGameState());
            }
        } else {
            socket.emit('error', 'Game is full');
        }
    });

    socket.on('makeMove', (moveData) => {
        const { from, to } = moveData;
        const game = activeGames.get(socket.gameId);
        
        if (game && game.makeMove(from, to, socket.playerId)) {
            io.to(socket.gameId).emit('gameUpdate', game.getGameState());
            io.to(socket.gameId).emit('moveMade', {
                from,
                to,
                player: game.players[socket.playerId]
            });
        } else {
            socket.emit('invalidMove', 'Invalid move');
        }
    });

    socket.on('disconnect', () => {
        console.log('Player disconnected:', socket.id);
        
        if (socket.gameId) {
            const game = activeGames.get(socket.gameId);
            if (game) {
                game.removePlayer(socket.playerId);
                
                if (Object.keys(game.players).length === 0) {
                    activeGames.delete(socket.gameId);
                } else {
                    io.to(socket.gameId).emit('playerDisconnected', socket.playerId);
                    io.to(socket.gameId).emit('gameUpdate', game.getGameState());
                }
            }
        }
        
        // Remove from waiting players
        const waitingIndex = waitingPlayers.findIndex(p => p.playerId === socket.id);
        if (waitingIndex !== -1) {
            waitingPlayers.splice(waitingIndex, 1);
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Chess server running on port ${PORT}`);
});
