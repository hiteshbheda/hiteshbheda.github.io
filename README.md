# Multiplayer Chess Game

A real-time multiplayer chess game built with Node.js, Express, Socket.IO, and vanilla JavaScript. Play chess with friends online with real-time synchronization.

## Features

### Core Gameplay
- **Real-time multiplayer** - Play with friends online instantly
- **Complete chess rules** - All standard chess piece movements
- **Turn-based gameplay** - Automatic turn switching
- **Move validation** - Server-side move validation prevents cheating
- **Game state synchronization** - All players see the same board state

### User Interface
- **Modern responsive design** - Works on desktop and mobile
- **Interactive chess board** - Click to select and move pieces
- **Visual feedback** - Highlighted selected pieces and valid moves
- **Move history** - Complete game move log with timestamps
- **Player information** - Shows current turn and player names
- **Captured pieces display** - Track captured pieces for each player

### Technical Features
- **WebSocket communication** - Real-time bidirectional communication
- **Automatic matchmaking** - Join games automatically or create new ones
- **Connection handling** - Graceful handling of player disconnections
- **Game state persistence** - Maintains game state during the session

## Installation

1. **Clone or navigate to the project directory:**
   ```bash
   cd /Users/hiteshbheda/multiplayer-chess
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

4. **Open your browser and go to:**
   ```
   http://localhost:3000
   ```

## How to Play

1. **Join a Game:**
   - Enter your name when prompted
   - You'll be automatically matched with another player or wait for one

2. **Make Moves:**
   - Click on your pieces to select them
   - Valid moves will be highlighted in blue
   - Click on a highlighted square to move
   - Only move during your turn

3. **Game Rules:**
   - Standard chess rules apply
   - White moves first
   - Capture opponent pieces by moving to their square
   - Game continues until checkmate, stalemate, or resignation

## Project Structure

```
multiplayer-chess/
├── server.js              # Main server file with game logic
├── package.json           # Node.js dependencies and scripts
├── public/
│   ├── index.html        # Main game interface
│   ├── style.css         # Game styling and animations
│   └── chess.js          # Client-side game logic
└── README.md             # This file
```

## Technical Architecture

### Server Side (Node.js + Socket.IO)
- **Express server** serves static files and handles HTTP requests
- **Socket.IO** manages real-time WebSocket connections
- **ChessGame class** handles game state, move validation, and rules
- **Game management** handles player matching and game lifecycle

### Client Side (Vanilla JavaScript)
- **ChessClient class** manages UI and server communication
- **Real-time updates** via Socket.IO events
- **Interactive board** with drag-and-drop functionality
- **Responsive design** adapts to different screen sizes

## Game Logic

### Move Validation
- Server-side validation prevents invalid moves
- Piece-specific movement rules (pawn, rook, bishop, etc.)
- Path checking for sliding pieces
- Turn validation ensures players move in order

### Game States
- **Waiting** - Looking for players
- **Active** - Game in progress
- **Finished** - Game completed

### Events
- `joinGame` - Player joins a game
- `makeMove` - Player attempts a move
- `gameUpdate` - Broadcast game state changes
- `moveMade` - Successful move notification
- `playerDisconnected` - Handle player leaving

## Customization

### Adding Features
- **Timer system** - Add move timers and game clocks
- **Spectator mode** - Allow observers to watch games
- **Game replay** - Save and replay completed games
- **Rating system** - Track player ratings and statistics
- **Chat system** - Add in-game messaging

### Styling
- Modify `public/style.css` to change colors, fonts, and layout
- Update piece symbols in `chess.js` for different piece sets
- Add animations and transitions for enhanced user experience

### Game Rules
- Extend move validation in `server.js` for special moves
- Add castling, en passant, and pawn promotion
- Implement check and checkmate detection
- Add draw conditions (stalemate, insufficient material, etc.)

## Deployment

### Local Network
The game works on your local network. Other devices can connect using your computer's IP address:
```
http://YOUR_IP_ADDRESS:3000
```

### Cloud Deployment
Deploy to platforms like:
- **Heroku** - Easy deployment with git
- **AWS EC2** - Full control over server environment
- **DigitalOcean** - Simple cloud hosting
- **Railway** - Modern deployment platform

### Environment Variables
For production deployment, set:
```bash
PORT=3000  # Server port
NODE_ENV=production  # Production mode
```

## Browser Compatibility

Works in all modern browsers supporting:
- WebSocket/Socket.IO
- ES6 Classes and Arrow Functions
- CSS Grid and Flexbox
- Modern JavaScript APIs

## Performance

- Optimized for real-time gameplay
- Efficient game state synchronization
- Minimal bandwidth usage
- Responsive UI updates

## Security Considerations

- Server-side move validation prevents cheating
- Input sanitization for player names
- Rate limiting can be added for move frequency
- HTTPS recommended for production

## Troubleshooting

### Common Issues
1. **Connection problems** - Check firewall and network settings
2. **Port conflicts** - Change PORT in server.js if 3000 is occupied
3. **Browser compatibility** - Use modern browsers (Chrome, Firefox, Safari, Edge)

### Debug Mode
Enable debug logging by adding to server.js:
```javascript
const debug = require('debug')('chess');
```

## Contributing

Feel free to enhance the game with:
- Additional chess rules (castling, en passant)
- Better AI opponents
- Tournament systems
- Mobile app versions
- Performance optimizations

## License

MIT License - Feel free to use and modify for your projects!
