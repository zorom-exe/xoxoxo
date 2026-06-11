# XOXOXO | Terminal Edition 🟩

A real-time, highly competitive Ultimate Tic-Tac-Toe web game featuring live ELO matchmaking, an interactive cosmetic economy, and a slick hacker-terminal aesthetic. 

🌐 **Live Demo:** [https://xoxoxo-exe.web.app](https://xoxoxo-exe.web.app)

---

## 🚀 Features

- **Ultimate Tic-Tac-Toe Engine:** Fully implemented logic for the 81-cell strategy game, including subgrid capture and forced-move mechanics.
- **Real-Time Multiplayer:** Built on Firebase Realtime Database with robust transaction handling to prevent race conditions during simultaneous moves.
- **Skill-Based Matchmaking:** A public matchmaking queue that calculates ELO gains and losses based on opponent rating differentials.
- **Private Lobbies:** Generate 6-character alphanumeric codes to play directly with friends.
- **In-Game Economy & Armory:** Earn credits `[C]` based on match outcomes and playtime. Spend credits in the Armory on a CS:GO-style lootbox unboxing system with precise cubic-eased animations.
- **Dynamic Audio System:** Features spatial UI sounds and dynamic Background Music that naturally increases its playback rate and pitch to ramp up intensity during active gameplay.
- **PWA & Responsive:** Fully playable on both Desktop and Mobile browsers.

## 🛠️ Tech Stack

- **Frontend Framework:** React 18 (Vite)
- **Styling:** Tailwind CSS + Vanilla CSS (for complex matrix rain and glitch animations)
- **Backend & State Sync:** Firebase (Realtime Database)
- **Authentication:** Firebase Auth (Anonymous & Google Provider)
- **Hosting:** Firebase Hosting

## 🧠 How to Play Ultimate Tic-Tac-Toe

1. The game is played on a large 3x3 board, where each cell contains a smaller 3x3 subgrid.
2. The first player can place their 'X' in any of the 81 cells.
3. **The Catch:** The position of your move determines which subgrid your opponent *must* play in next. (e.g., If you play in the top-right corner of a subgrid, your opponent must make their next move in the top-right subgrid of the main board).
4. Win a subgrid by getting three-in-a-row inside it.
5. Win the game by winning three subgrids in a row on the main board!

## 💻 Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/xoxoxo.git
   cd xoxoxo
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

## 📄 License
This project is for educational and showcase purposes.
