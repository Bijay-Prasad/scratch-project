# Scratch Visual Coding Playground

A ReactJS + TailwindCSS visual coding editor inspired by MIT Scratch, featuring drag-and-drop block programming, multi-sprite concurrent animations, and **Collision-Based Animation Swap**.

## Features Implemented

### 1. Motion & Control Blocks

- **Move `____` steps** - Moves the sprite along its current facing angle.
- **Turn ↻ / ↺ `____` degrees** - Rotates the sprite clockwise or counter-clockwise.
- **Go to `x: ___ y: ___`** - Teleports the sprite to stage coordinates (`x ∈ [-240, 240]`, `y ∈ [-180, 180]`).
- **Repeat `____` times (`∞ Forever` toggle)** - Under **Controls**; supports both C-block nesting (drop blocks inside) and sequential repeat (repeat preceding blocks).

### 2. Looks Blocks

- **Say `____` for `____` secs** - Displays a speech bubble above the sprite for the specified duration.
- **Think `____` for `____` secs** - Displays a thought bubble above the sprite for the specified duration.

### 3. Drag-and-Drop Workspace

- Drag blocks from the **Sidebar** palette into the **MidArea** workspace (or directly into a `Repeat` C-block).
- Reorder blocks across slots, move blocks in and out of `Repeat` containers, or drag workspace blocks back to the sidebar (or click `×`) to delete.
- Click `+` next to any palette block to append it to the active sprite, or click a palette block directly to preview it on the stage.
- Drag sprites directly on the **Stage** to reposition them and update `(x, y)` coordinates live.

### 4. Multiple Sprites Support

- Create multiple sprites via **+ Add Sprite** with 5 selectable SVG characters (`Cat`, `Robot`, `Rocket`, `Star`, `Ball`).
- Each sprite maintains its own independent script, position, direction, and size.
- **Play / Play All** runs all sprites' scripts concurrently.
- **Stop** halts running animations; **Reset** restores initial positions, directions, and pre-collision scripts.

### 5. Hero Feature - Collision-Based Animation Swap

- During playback, pairwise sprite bounding-box collisions are detected in real time (with collision-entry tracking and cooldown so sprites swap once and separate cleanly).
- On collision, both sprites swap their animation scripts immediately—updating both the live execution and the visible blocks in the workspace—and display a collision banner on the stage.
- Use the **Load Collision Demo** button in the top bar for a 1-click setup (`Character 1` with `Move 10 steps` and `Character 2` with `Move -10 steps`), then click **Play All** to watch them collide and swap animations.

### 6. Responsive Layout

- Desktop (`lg+`): 3-pane workspace (Block Palette + Script Editor + Stage & Sprite Manager).
- Mobile / Tablet (`< 1024px`): Tabbed switcher (`Blocks`, `Script`, `Stage`) for full-width editing on smaller viewports.

## Getting Started

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To create a production bundle (emits `public/app.js` and `public/app.css`):

```bash
npm run build
```

## Project Structure

- `src/App.js` - Main layout, sprite state management, drag-and-drop handlers, async execution engine, and collision swap logic.
- `src/utils/blocks.js` - Block definitions, category styles, and immutable nested block-tree helpers.
- `src/components/Sidebar.js` - Categorized block palette (`Motion`, `Looks`, `Controls`) and drop-to-delete zone.
- `src/components/MidArea.js` - Per-sprite script workspace with insertion indicators and `Repeat` C-block nesting.
- `src/components/BlockItem.js` - Scratch-style block UI with inline inputs and active-execution highlighting.
- `src/components/PreviewArea.js` - Scaled `480×360` coordinate stage, speech/thought bubbles, playback controls, and multi-sprite manager.
- `src/components/SpriteCharacters.js` & `src/components/CatSprite.js` - Custom SVG sprite characters.
