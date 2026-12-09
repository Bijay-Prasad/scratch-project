import React, { useCallback, useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar";
import MidArea from "./components/MidArea";
import PreviewArea, { STAGE_HEIGHT, STAGE_WIDTH } from "./components/PreviewArea";
import Icon from "./components/Icon";
import { getCostumeDimensions } from "./components/SpriteCharacters";
import {
  BLOCK_TYPES,
  cloneBlocks,
  createBlock,
  generateId,
  insertBlockInTree,
  isDescendant,
  removeBlockFromTree,
  updateBlockInTree,
} from "./utils/blocks";

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function createInitialSprites() {
  const initialBlocks = [
    createBlock(BLOCK_TYPES.MOVE, { steps: 10 }),
    createBlock(BLOCK_TYPES.SAY, { text: "Hello!", seconds: 2 }),
  ];
  return [
    {
      id: "sprite_1",
      name: "Sprite 1",
      costumeId: "cat",
      x: 0,
      y: 0,
      angle: 0,
      size: 100,
      initialX: 0,
      initialY: 0,
      initialAngle: 0,
      blocks: initialBlocks,
      initialBlocks: cloneBlocks(initialBlocks),
      bubble: null,
      scriptVersion: 0,
    },
  ];
}

export default function App() {
  const [sprites, setSprites] = useState(createInitialSprites);
  const [activeSpriteId, setActiveSpriteId] = useState("sprite_1");
  const [isPlaying, setIsPlaying] = useState(false);
  const [collisionSwapEnabled, setCollisionSwapEnabled] = useState(true);
  const [collisionBanner, setCollisionBanner] = useState("");
  const [collidedSpriteIds, setCollidedSpriteIds] = useState([]);
  const [activeBlockIds, setActiveBlockIds] = useState({});
  const [dragState, setDragState] = useState(null);
  const [mobileTab, setMobileTab] = useState("stage"); // "blocks" | "script" | "stage"

  const spritesRef = useRef(sprites);
  const isPlayingRef = useRef(false);
  const runIdRef = useRef(0);
  const collisionEnabledRef = useRef(collisionSwapEnabled);
  const activeCollisionsRef = useRef(new Set());
  const collisionCooldownRef = useRef({});
  const bannerTimerRef = useRef(null);
  const glowTimerRef = useRef(null);

  useEffect(() => {
    spritesRef.current = sprites;
  }, [sprites]);

  useEffect(() => {
    collisionEnabledRef.current = collisionSwapEnabled;
  }, [collisionSwapEnabled]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
    };
  }, []);

  const commitSprites = useCallback((updater) => {
    setSprites((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      spritesRef.current = next;
      return next;
    });
  }, []);

  const activeSprite =
    sprites.find((s) => s.id === activeSpriteId) || sprites[0] || null;

  // --- Sprite CRUD ---
  const handleAddSprite = useCallback(
    (costumeId) => {
      const idx = spritesRef.current.length + 1;
      const offsetX = ((idx - 1) % 4) * 50 - 60;
      const offsetY = ((idx - 1) % 2) * 40 - 20;
      const newSprite = {
        id: generateId("sprite"),
        name: `Sprite ${idx}`,
        costumeId,
        x: offsetX,
        y: offsetY,
        angle: 0,
        size: 100,
        initialX: offsetX,
        initialY: offsetY,
        initialAngle: 0,
        blocks: [],
        initialBlocks: [],
        bubble: null,
        scriptVersion: 0,
      };
      commitSprites((prev) => [...prev, newSprite]);
      setActiveSpriteId(newSprite.id);
    },
    [commitSprites]
  );

  const handleDeleteSprite = useCallback(
    (spriteId) => {
      if (spritesRef.current.length <= 1) return;
      commitSprites((prev) => {
        const filtered = prev.filter((s) => s.id !== spriteId);
        if (activeSpriteId === spriteId && filtered.length > 0) {
          setActiveSpriteId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeSpriteId, commitSprites]
  );

  const handleUpdateSprite = useCallback(
    (spriteId, patch) => {
      commitSprites((prev) =>
        prev.map((s) => {
          if (s.id !== spriteId) return s;
          const next = { ...s, ...patch };
          // Update reset baseline when user manually edits sprite while stopped
          if (!isPlayingRef.current) {
            if ("x" in patch) next.initialX = patch.x;
            if ("y" in patch) next.initialY = patch.y;
            if ("angle" in patch) next.initialAngle = patch.angle;
          }
          return next;
        })
      );
    },
    [commitSprites]
  );

  // --- Workspace Block Editing ---
  const handleUpdateBlockParams = useCallback(
    (blockId, nextParams) => {
      if (!activeSprite) return;
      commitSprites((prev) =>
        prev.map((s) => {
          if (s.id !== activeSprite.id) return s;
          const nextBlocks = updateBlockInTree(s.blocks, blockId, (blk) => ({
            ...blk,
            params: nextParams,
          }));
          return {
            ...s,
            blocks: nextBlocks,
            initialBlocks: isPlayingRef.current
              ? s.initialBlocks
              : cloneBlocks(nextBlocks),
          };
        })
      );
    },
    [activeSprite, commitSprites]
  );

  const handleDeleteBlock = useCallback(
    (blockId) => {
      if (!activeSprite) return;
      commitSprites((prev) =>
        prev.map((s) => {
          if (s.id !== activeSprite.id) return s;
          const nextBlocks = removeBlockFromTree(s.blocks, blockId).blocks;
          return {
            ...s,
            blocks: nextBlocks,
            initialBlocks: isPlayingRef.current
              ? s.initialBlocks
              : cloneBlocks(nextBlocks),
          };
        })
      );
    },
    [activeSprite, commitSprites]
  );

  const handleClearBlocks = useCallback(() => {
    if (!activeSprite) return;
    commitSprites((prev) =>
      prev.map((s) =>
        s.id === activeSprite.id
          ? {
              ...s,
              blocks: [],
              initialBlocks: isPlayingRef.current ? s.initialBlocks : [],
            }
          : s
      )
    );
  }, [activeSprite, commitSprites]);

  const handleAddBlockToActive = useCallback(
    (paletteBlock) => {
      if (!activeSprite) return;
      const newBlock = createBlock(paletteBlock.type, paletteBlock.params);
      commitSprites((prev) =>
        prev.map((s) => {
          if (s.id !== activeSprite.id) return s;
          const nextBlocks = [...s.blocks, newBlock];
          return {
            ...s,
            blocks: nextBlocks,
            initialBlocks: isPlayingRef.current
              ? s.initialBlocks
              : cloneBlocks(nextBlocks),
          };
        })
      );
    },
    [activeSprite, commitSprites]
  );

  // --- Drag and Drop Handlers ---
  const handleDragStartPalette = useCallback((e, paletteBlock) => {
    const payload = {
      source: "palette",
      type: paletteBlock.type,
      params: paletteBlock.params,
    };
    e.dataTransfer.setData("application/json", JSON.stringify(payload));
    e.dataTransfer.setData("text/plain", paletteBlock.type);
    setDragState(payload);
  }, []);

  const handleDragStartWorkspaceBlock = useCallback((e, block) => {
    const payload = {
      source: "workspace",
      blockId: block.id,
    };
    e.dataTransfer.setData("application/json", JSON.stringify(payload));
    e.dataTransfer.setData("text/plain", block.id);
    setDragState(payload);
  }, []);

  const handleDragEndBlock = useCallback(() => {
    setDragState(null);
  }, []);

  const handleDropBlock = useCallback(
    (e, parentId, index) => {
      if (!activeSprite) return;
      let payload = dragState;
      try {
        const raw = e.dataTransfer.getData("application/json");
        if (raw) payload = JSON.parse(raw);
      } catch (_) {
        // fallback to dragState
      }
      setDragState(null);
      if (!payload) return;

      commitSprites((prev) =>
        prev.map((s) => {
          if (s.id !== activeSprite.id) return s;

          if (payload.source === "palette") {
            const newBlock = createBlock(payload.type, payload.params);
            const nextBlocks = insertBlockInTree(
              s.blocks,
              parentId,
              index,
              newBlock
            );
            return {
              ...s,
              blocks: nextBlocks,
              initialBlocks: isPlayingRef.current
                ? s.initialBlocks
                : cloneBlocks(nextBlocks),
            };
          }

          if (payload.source === "workspace" && payload.blockId) {
            if (payload.blockId === parentId) return s;
            if (parentId && isDescendant(s.blocks, payload.blockId, parentId)) {
              return s;
            }

            // Compute adjusted index if moving within the same list
            const currentList = parentId
              ? (function findChildren(list) {
                  for (const item of list) {
                    if (item.id === parentId) return item.children || [];
                    if (item.children) {
                      const found = findChildren(item.children);
                      if (found) return found;
                    }
                  }
                  return [];
                })(s.blocks)
              : s.blocks;

            const oldIdx = currentList.findIndex(
              (b) => b.id === payload.blockId
            );
            const { blocks: withoutMoved, removed } = removeBlockFromTree(
              s.blocks,
              payload.blockId
            );
            if (!removed) return s;

            let targetIndex = index;
            if (oldIdx !== -1 && oldIdx < index) {
              targetIndex = Math.max(0, index - 1);
            }

            const nextBlocks = insertBlockInTree(
              withoutMoved,
              parentId,
              targetIndex,
              removed
            );
            return {
              ...s,
              blocks: nextBlocks,
              initialBlocks: isPlayingRef.current
                ? s.initialBlocks
                : cloneBlocks(nextBlocks),
            };
          }

          return s;
        })
      );
    },
    [activeSprite, commitSprites, dragState]
  );

  const handleDropDeleteWorkspaceBlock = useCallback(
    (e) => {
      if (!activeSprite) return;
      let payload = dragState;
      try {
        const raw = e.dataTransfer.getData("application/json");
        if (raw) payload = JSON.parse(raw);
      } catch (_) {
        // fallback
      }
      setDragState(null);
      if (payload && payload.source === "workspace" && payload.blockId) {
        handleDeleteBlock(payload.blockId);
      }
    },
    [activeSprite, dragState, handleDeleteBlock]
  );

  // --- Collision Detection & Animation Swap ---
  const checkAndHandleCollisions = useCallback(() => {
    if (!collisionEnabledRef.current) return;
    const list = spritesRef.current;
    if (list.length < 2) return;

    const now = Date.now();
    let swappedAny = false;
    let nextSprites = [...list];

    for (let i = 0; i < nextSprites.length; i += 1) {
      for (let j = i + 1; j < nextSprites.length; j += 1) {
        const a = nextSprites[i];
        const b = nextSprites[j];
        const pairKey = [a.id, b.id].sort().join("::");

        const dimA = getCostumeDimensions(a.costumeId);
        const dimB = getCostumeDimensions(b.costumeId);
        const scaleA = (a.size || 100) / 100;
        const scaleB = (b.size || 100) / 100;

        const halfWA = (dimA.width * scaleA * 0.62) / 2;
        const halfHA = (dimA.height * scaleA * 0.62) / 2;
        const halfWB = (dimB.width * scaleB * 0.62) / 2;
        const halfHB = (dimB.height * scaleB * 0.62) / 2;

        const overlapping =
          Math.abs(a.x - b.x) < halfWA + halfWB &&
          Math.abs(a.y - b.y) < halfHA + halfHB;

        if (overlapping) {
          const lastSwap = collisionCooldownRef.current[pairKey] || 0;
          if (!activeCollisionsRef.current.has(pairKey) && now - lastSwap > 350) {
            activeCollisionsRef.current.add(pairKey);
            collisionCooldownRef.current[pairKey] = now;
            swappedAny = true;

            const aBlocksClone = cloneBlocks(a.blocks);
            const bBlocksClone = cloneBlocks(b.blocks);

            nextSprites[i] = {
              ...a,
              blocks: bBlocksClone,
              bubble: null,
              scriptVersion: (a.scriptVersion || 0) + 1,
            };
            nextSprites[j] = {
              ...b,
              blocks: aBlocksClone,
              bubble: null,
              scriptVersion: (b.scriptVersion || 0) + 1,
            };

            setCollisionBanner(
              `Collision! ${a.name} & ${b.name} swapped animations`
            );
            setCollidedSpriteIds([a.id, b.id]);

            if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
            bannerTimerRef.current = setTimeout(() => {
              setCollisionBanner("");
            }, 2500);

            if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
            glowTimerRef.current = setTimeout(() => {
              setCollidedSpriteIds([]);
            }, 650);
          }
        } else {
          activeCollisionsRef.current.delete(pairKey);
        }
      }
    }

    if (swappedAny) {
      spritesRef.current = nextSprites;
      setSprites(nextSprites);
    }
  }, []);

  // --- Execution Engine ---
  const sleepInterruptible = useCallback((ms, runId, spriteId, expectedVersion) => {
    return new Promise((resolve) => {
      const start = Date.now();
      const step = () => {
        if (runId !== runIdRef.current) {
          resolve("stopped");
          return;
        }
        const currentSprite = spritesRef.current.find((s) => s.id === spriteId);
        if (!currentSprite) {
          resolve("stopped");
          return;
        }
        if (
          expectedVersion !== undefined &&
          currentSprite.scriptVersion !== expectedVersion
        ) {
          resolve("swapped");
          return;
        }
        const elapsed = Date.now() - start;
        if (elapsed >= ms) {
          resolve("ok");
          return;
        }
        setTimeout(step, Math.min(50, ms - elapsed));
      };
      setTimeout(step, Math.min(50, ms));
    });
  }, []);

  const executeSingleBlock = useCallback(
    async (spriteId, block, runId, expectedVersion) => {
      if (runId !== runIdRef.current) return "stopped";

      const getSprite = () => spritesRef.current.find((s) => s.id === spriteId);
      const sprite = getSprite();
      if (!sprite) return "stopped";
      if (
        expectedVersion !== undefined &&
        sprite.scriptVersion !== expectedVersion
      ) {
        return "swapped";
      }

      setActiveBlockIds((prev) => ({ ...prev, [spriteId]: block.id }));

      const halfW = STAGE_WIDTH / 2 - 20;
      const halfH = STAGE_HEIGHT / 2 - 20;

      switch (block.type) {
        case BLOCK_TYPES.MOVE: {
          const steps = Number(block.params.steps) || 0;
          const rad = (sprite.angle * Math.PI) / 180;
          const dx = steps * Math.cos(rad);
          const dy = -steps * Math.sin(rad);
          const nextX = clamp(sprite.x + dx, -halfW, halfW);
          const nextY = clamp(sprite.y + dy, -halfH, halfH);

          commitSprites((prev) =>
            prev.map((s) =>
              s.id === spriteId ? { ...s, x: nextX, y: nextY } : s
            )
          );
          checkAndHandleCollisions();
          return await sleepInterruptible(80, runId, spriteId, expectedVersion);
        }

        case BLOCK_TYPES.TURN_CW: {
          const deg = Number(block.params.degrees) || 0;
          commitSprites((prev) =>
            prev.map((s) =>
              s.id === spriteId ? { ...s, angle: s.angle + deg } : s
            )
          );
          return await sleepInterruptible(80, runId, spriteId, expectedVersion);
        }

        case BLOCK_TYPES.TURN_CCW: {
          const deg = Number(block.params.degrees) || 0;
          commitSprites((prev) =>
            prev.map((s) =>
              s.id === spriteId ? { ...s, angle: s.angle - deg } : s
            )
          );
          return await sleepInterruptible(80, runId, spriteId, expectedVersion);
        }

        case BLOCK_TYPES.GOTO: {
          const targetX = clamp(Number(block.params.x) || 0, -halfW, halfW);
          const targetY = clamp(Number(block.params.y) || 0, -halfH, halfH);
          commitSprites((prev) =>
            prev.map((s) =>
              s.id === spriteId ? { ...s, x: targetX, y: targetY } : s
            )
          );
          checkAndHandleCollisions();
          return await sleepInterruptible(90, runId, spriteId, expectedVersion);
        }

        case BLOCK_TYPES.SAY:
        case BLOCK_TYPES.THINK: {
          const type = block.type === BLOCK_TYPES.THINK ? "think" : "say";
          const text = String(block.params.text ?? "");
          const secs = Math.max(0.1, Number(block.params.seconds) || 0);

          commitSprites((prev) =>
            prev.map((s) =>
              s.id === spriteId ? { ...s, bubble: { type, text } } : s
            )
          );
          const status = await sleepInterruptible(
            secs * 1000,
            runId,
            spriteId,
            expectedVersion
          );
          commitSprites((prev) =>
            prev.map((s) => (s.id === spriteId ? { ...s, bubble: null } : s))
          );
          return status;
        }

        default:
          return "ok";
      }
    },
    [checkAndHandleCollisions, commitSprites, sleepInterruptible]
  );

  const executeBlockList = useCallback(
    async (spriteId, blocks, runId, expectedVersion) => {
      for (let i = 0; i < blocks.length; i += 1) {
        if (runId !== runIdRef.current) return "stopped";
        const blk = blocks[i];

        if (blk.type === BLOCK_TYPES.REPEAT) {
          const hasChildren =
            Array.isArray(blk.children) && blk.children.length > 0;
          const bodyBlocks = hasChildren ? blk.children : blocks.slice(0, i);
          const isForever = Boolean(blk.params.forever);
          const totalCount = Math.max(0, Number(blk.params.count) || 0);

          if (bodyBlocks.length === 0) {
            const waitRes = await sleepInterruptible(
              60,
              runId,
              spriteId,
              expectedVersion
            );
            if (waitRes !== "ok") return waitRes;
            continue;
          }

          let iter = 0;
          while (isForever || iter < totalCount) {
            if (runId !== runIdRef.current) return "stopped";
            const res = await executeBlockList(
              spriteId,
              bodyBlocks,
              runId,
              expectedVersion
            );
            if (res !== "ok") return res;
            iter += 1;
          }
        } else {
          const res = await executeSingleBlock(
            spriteId,
            blk,
            runId,
            expectedVersion
          );
          if (res !== "ok") return res;
        }
      }
      return "ok";
    },
    [executeSingleBlock, sleepInterruptible]
  );

  const runSpriteLoop = useCallback(
    async (spriteId, runId) => {
      while (runId === runIdRef.current) {
        const sprite = spritesRef.current.find((s) => s.id === spriteId);
        if (!sprite || sprite.blocks.length === 0) break;

        const version = sprite.scriptVersion || 0;
        const result = await executeBlockList(
          spriteId,
          sprite.blocks,
          runId,
          version
        );

        if (result === "swapped" && runId === runIdRef.current) {
          // Immediately continue running the newly swapped script!
          continue;
        }
        break;
      }

      setActiveBlockIds((prev) => {
        const next = { ...prev };
        delete next[spriteId];
        return next;
      });
    },
    [executeBlockList]
  );

  const handleStopAll = useCallback(() => {
    runIdRef.current += 1;
    isPlayingRef.current = false;
    setIsPlaying(false);
    setActiveBlockIds({});
    activeCollisionsRef.current.clear();
    commitSprites((prev) => prev.map((s) => ({ ...s, bubble: null })));
  }, [commitSprites]);

  const handlePlayAll = useCallback(async () => {
    const newRunId = runIdRef.current + 1;
    runIdRef.current = newRunId;
    isPlayingRef.current = true;
    setIsPlaying(true);
    setCollisionBanner("");
    activeCollisionsRef.current.clear();

    // Clear existing bubbles and snapshot current manual positions as initial if needed
    commitSprites((prev) => prev.map((s) => ({ ...s, bubble: null })));

    const spriteIds = spritesRef.current.map((s) => s.id);
    await Promise.all(spriteIds.map((id) => runSpriteLoop(id, newRunId)));

    if (runIdRef.current === newRunId) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      setActiveBlockIds({});
    }
  }, [commitSprites, runSpriteLoop]);

  const handleRunActiveSprite = useCallback(async () => {
    if (!activeSprite) return;
    const newRunId = runIdRef.current + 1;
    runIdRef.current = newRunId;
    isPlayingRef.current = true;
    setIsPlaying(true);
    activeCollisionsRef.current.clear();

    await runSpriteLoop(activeSprite.id, newRunId);

    if (runIdRef.current === newRunId) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      setActiveBlockIds({});
    }
  }, [activeSprite, runSpriteLoop]);

  const handleQuickRunBlock = useCallback(
    async (paletteBlock) => {
      if (!activeSprite) return;
      const newRunId = runIdRef.current + 1;
      runIdRef.current = newRunId;
      await executeSingleBlock(
        activeSprite.id,
        paletteBlock,
        newRunId,
        activeSprite.scriptVersion
      );
      if (runIdRef.current === newRunId) {
        setActiveBlockIds({});
      }
    },
    [activeSprite, executeSingleBlock]
  );

  const handleResetPositions = useCallback(() => {
    handleStopAll();
    setCollisionBanner("");
    setCollidedSpriteIds([]);
    commitSprites((prev) =>
      prev.map((s) => ({
        ...s,
        x: s.initialX ?? 0,
        y: s.initialY ?? 0,
        angle: s.initialAngle ?? 0,
        blocks: cloneBlocks(s.initialBlocks ?? s.blocks),
        bubble: null,
        scriptVersion: (s.scriptVersion || 0) + 1,
      }))
    );
  }, [commitSprites, handleStopAll]);

  const handleLoadCollisionDemo = useCallback(() => {
    handleStopAll();
    const char1Blocks = [
      createBlock(BLOCK_TYPES.REPEAT, { count: 20, forever: false }, [
        createBlock(BLOCK_TYPES.MOVE, { steps: 10 }),
      ]),
    ];
    const char2Blocks = [
      createBlock(BLOCK_TYPES.REPEAT, { count: 20, forever: false }, [
        createBlock(BLOCK_TYPES.MOVE, { steps: -10 }),
      ]),
    ];
    const demoSprites = [
      {
        id: "demo_sprite_1",
        name: "Character 1",
        costumeId: "cat",
        x: -130,
        y: 0,
        angle: 0,
        size: 100,
        initialX: -130,
        initialY: 0,
        initialAngle: 0,
        blocks: char1Blocks,
        initialBlocks: cloneBlocks(char1Blocks),
        bubble: null,
        scriptVersion: 0,
      },
      {
        id: "demo_sprite_2",
        name: "Character 2",
        costumeId: "robot",
        x: 130,
        y: 0,
        angle: 0,
        size: 100,
        initialX: 130,
        initialY: 0,
        initialAngle: 0,
        blocks: char2Blocks,
        initialBlocks: cloneBlocks(char2Blocks),
        bubble: null,
        scriptVersion: 0,
      },
    ];
    commitSprites(demoSprites);
    setActiveSpriteId("demo_sprite_1");
    setCollisionSwapEnabled(true);
    setCollisionBanner("Demo loaded! Click Play to watch Collision Swap");
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setCollisionBanner(""), 3500);
  }, [commitSprites, handleStopAll]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-indigo-50 font-sans">
      {/* Top Navbar (Scratch-inspired) */}
      <header className="flex-none bg-indigo-600 text-white px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between shadow-md z-30">
        <div className="flex items-center space-x-2">
          <span className="bg-yellow-400 text-indigo-900 font-extrabold text-xs px-2 py-1 rounded-md tracking-wide">
            SCRATCH
          </span>
          <h1 className="text-xs sm:text-sm font-bold tracking-tight hidden sm:block">
            Visual Coding Playground
          </h1>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            type="button"
            onClick={handleLoadCollisionDemo}
            className="px-2 sm:px-3 py-1 rounded-md bg-yellow-400 hover:bg-yellow-300 text-indigo-900 text-xs font-bold shadow-sm transition-colors"
            title="Set up Character 1 (Move 10) & Character 2 (Move -10) to demonstrate Collision Animation Swap"
          >
            <span className="hidden sm:inline">Load Collision Demo</span>
            <span className="sm:hidden">Demo</span>
          </button>

          <label
            className="flex items-center space-x-1 sm:space-x-1.5 bg-indigo-700 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer select-none"
            title="Hero Feature: Automatically swap animations when two sprites collide"
          >
            <input
              type="checkbox"
              checked={collisionSwapEnabled}
              onChange={(e) => setCollisionSwapEnabled(e.target.checked)}
              className="h-3.5 w-3.5 text-yellow-400 rounded cursor-pointer"
            />
            <span className="hidden sm:inline">Collision Swap</span>
            <span className="sm:hidden">Swap</span>
          </label>

          <button
            type="button"
            onClick={handlePlayAll}
            className="px-2.5 sm:px-3 py-1 rounded-md bg-green-500 hover:bg-green-400 text-white text-xs font-bold flex items-center shadow-sm transition-colors"
          >
            <Icon name="flag" size={12} className="text-white mr-1.5" />
            <span>Play All</span>
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Pane Switcher */}
      <div className="lg:hidden flex-none bg-white border-b border-gray-200 px-2 py-1.5 flex items-center space-x-1.5">
        <button
          type="button"
          onClick={() => setMobileTab("blocks")}
          className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors ${
            mobileTab === "blocks"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          Blocks
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("script")}
          className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors ${
            mobileTab === "script"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          Script ({activeSprite ? activeSprite.blocks.length : 0})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("stage")}
          className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors ${
            mobileTab === "stage"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          Stage ({sprites.length})
        </button>
      </div>

      {/* Main 3-Pane Editor Layout (Tabbed on mobile/tablet, 3-pane on lg+) */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-2 lg:space-x-2">
        <div
          className={`flex-1 h-full overflow-hidden flex-row bg-white border border-gray-200 rounded-xl shadow-sm ${
            mobileTab === "stage" ? "hidden lg:flex" : "flex"
          }`}
        >
          <div
            className={`h-full overflow-hidden ${
              mobileTab === "blocks" ? "flex w-full lg:w-auto" : "hidden lg:flex"
            }`}
          >
            <Sidebar
              onDragStartPalette={handleDragStartPalette}
              onDragEndPalette={handleDragEndBlock}
              onQuickRunBlock={handleQuickRunBlock}
              onAddBlockToActive={handleAddBlockToActive}
              onDropDeleteWorkspaceBlock={handleDropDeleteWorkspaceBlock}
              isDraggingWorkspaceBlock={dragState?.source === "workspace"}
            />
          </div>
          <div
            className={`flex-1 h-full overflow-hidden ${
              mobileTab === "script" ? "flex" : "hidden lg:flex"
            }`}
          >
            <MidArea
              activeSprite={activeSprite}
              onUpdateBlockParams={handleUpdateBlockParams}
              onDeleteBlock={handleDeleteBlock}
              onClearBlocks={handleClearBlocks}
              onRunActiveSprite={handleRunActiveSprite}
              onDropBlock={handleDropBlock}
              onDragStartWorkspaceBlock={handleDragStartWorkspaceBlock}
              onDragEndBlock={handleDragEndBlock}
              activeBlockId={
                activeSprite ? activeBlockIds[activeSprite.id] : null
              }
              isPlaying={isPlaying}
            />
          </div>
        </div>

        <div
          className={`h-full overflow-hidden flex-col bg-white border border-gray-200 rounded-xl shadow-sm flex-none w-full lg:w-2/5 xl:w-1/3 ${
            mobileTab === "stage" ? "flex" : "hidden lg:flex"
          }`}
        >
          <PreviewArea
            sprites={sprites}
            activeSpriteId={activeSprite ? activeSprite.id : null}
            onSelectSprite={setActiveSpriteId}
            onUpdateSprite={handleUpdateSprite}
            onAddSprite={handleAddSprite}
            onDeleteSprite={handleDeleteSprite}
            onPlayAll={handlePlayAll}
            onStopAll={handleStopAll}
            onResetPositions={handleResetPositions}
            isPlaying={isPlaying}
            collisionBanner={collisionBanner}
            collidedSpriteIds={collidedSpriteIds}
          />
        </div>
      </div>
    </div>
  );
}
