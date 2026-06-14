# Mission-Based RPG Engine

A comprehensive, extensible mission-based RPG engine built with **React**, **Three.js**, and **Zustand**. This project provides a robust foundation for creating 3D RPGs with complex quest systems, dynamic environments, and integrated world-building tools.

## 🚀 Features

### 🌍 World & Environment
- **Dynamic Area System:** Seamlessly transition between different map areas with localized rendering.
- **Atmospheric Effects:** Integrated day/night cycles, dynamic weather (rain, snow), and biome-specific particles.
- **Physics-Based World:** Powered by `@react-three/rapier` for realistic character movement and environmental collisions.
- **Indoor/Outdoor Support:** Optimized rendering for both interior spaces and vast outdoor landscapes.

### 🎭 Character & Gameplay
- **Advanced Movement:** Support for walking, running, and flight modes with high-quality VFX (skid marks, afterimages, jet trails).
- **Transformation System:** A unique state-based transformation system for character abilities and visual changes.
- **Combat Ready:** Built-in encounter system and battle overlays for engaging gameplay loops.
- **Inventory & Shop:** Full support for item management, currency, and NPC trading.

### 📜 Quest & Dialogue System
- **Mission-Based Progression:** Complex quest chains with multiple objective types, rewards (EXP, items, flags), and tracking.
- **Interactive Dialogues:** Typewriter-style dialogue system with branching paths and NPC interaction prompts.
- **Event Flags:** Global state management for tracking player decisions and world progress.

### 🛠️ In-Game Editor (Developer Tools)
- **Layout Editor:** Place and transform 3D assets directly in the scene.
- **Environment Tools:** Real-time adjustment of lighting, fog, and skybox settings.
- **Quest & NPC Designer:** Configure mission structures and NPC behaviors without leaving the game.
- **Terrain Brush:** Modify ground surfaces and textures dynamically.

## 🛠️ Tech Stack

- **Framework:** [React 19](https://react.dev/)
- **3D Rendering:** [Three.js](https://threejs.org/) via [React Three Fiber](https://docs.pmnd.rs/react-three-fiber)
- **State Management:** [Zustand](https://github.com/pmndrs/zustand)
- **Physics:** [Rapier](https://rapier.rs/) via [@react-three/rapier](https://github.com/pmndrs/react-three-rapier)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Build Tool:** [Vite](https://vitejs.dev/)

## 📦 Getting Started

### Prerequisites
- Node.js (Latest LTS recommended)
- npm or yarn

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/Justin21523/mission-based-rpg.git
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

### Building for Production
```bash
npm run build
```

## 📂 Project Structure

- `src/game`: Core logic (Physics, Camera, Player, Battle, etc.)
- `src/stores`: Zustand state management for all game systems.
- `src/ui`: React components for HUDs, menus, and editor panels.
- `src/data`: Static definitions for quests, NPCs, items, and world areas.
- `public/models`: 3D assets and textures.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
