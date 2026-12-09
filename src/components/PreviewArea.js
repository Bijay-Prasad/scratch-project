import React, { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import {
  SPRITE_COSTUMES,
  SpriteGraphic,
  getCostumeDimensions,
} from "./SpriteCharacters";

export const STAGE_WIDTH = 480;
export const STAGE_HEIGHT = 360;

function SpeechOrThoughtBubble({ bubble }) {
  if (!bubble || !bubble.text) return null;

  if (bubble.type === "think") {
    return (
      <div
        className="absolute bottom-full left-1/2 mb-3 pointer-events-none z-30"
        style={{ transform: "translateX(-50%)" }}
      >
        <div className="bg-white border-2 border-purple-400 text-gray-800 text-xs font-semibold px-3 py-1.5 rounded-2xl shadow-md whitespace-nowrap max-w-xs truncate">
          {bubble.text}
        </div>
        <div className="flex flex-col items-center mt-0.5">
          <span className="w-2.5 h-2.5 bg-white border-2 border-purple-400 rounded-full" />
          <span className="w-1.5 h-1.5 bg-white border border-purple-400 rounded-full mt-0.5 ml-2" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute bottom-full left-1/2 mb-3 pointer-events-none z-30"
      style={{ transform: "translateX(-50%)" }}
    >
      <div className="bg-white border-2 border-blue-400 text-gray-800 text-xs font-semibold px-3 py-1.5 rounded-xl shadow-md whitespace-nowrap max-w-xs truncate relative">
        {bubble.text}
        <div
          className="absolute left-1/2 top-full w-2.5 h-2.5 bg-white border-r-2 border-b-2 border-blue-400"
          style={{ transform: "translate(-50%, -50%) rotate(45deg)" }}
        />
      </div>
    </div>
  );
}

export default function PreviewArea({
  sprites,
  activeSpriteId,
  onSelectSprite,
  onUpdateSprite,
  onAddSprite,
  onDeleteSprite,
  onPlayAll,
  onStopAll,
  onResetPositions,
  isPlaying,
  collisionBanner,
  collidedSpriteIds,
}) {
  const stageContainerRef = useRef(null);
  const [stageScale, setStageScale] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [draggingSpriteId, setDraggingSpriteId] = useState(null);

  const dragInfoRef = useRef(null);

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setStageScale(rect.width / STAGE_WIDTH);
      }
    };

    updateScale();
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScale);
      observer.observe(el);
    }
    window.addEventListener("resize", updateScale);
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      const info = dragInfoRef.current;
      if (!info) return;
      const dx = (e.clientX - info.startClientX) / stageScale;
      const dy = (e.clientY - info.startClientY) / stageScale;

      const nextX = Math.max(
        -STAGE_WIDTH / 2 + 20,
        Math.min(STAGE_WIDTH / 2 - 20, Math.round(info.startX + dx))
      );
      // Cartesian Y: up is positive, down is negative
      const nextY = Math.max(
        -STAGE_HEIGHT / 2 + 20,
        Math.min(STAGE_HEIGHT / 2 - 20, Math.round(info.startY - dy))
      );

      onUpdateSprite(info.spriteId, { x: nextX, y: nextY });
    };

    const handleMouseUp = () => {
      dragInfoRef.current = null;
      setDraggingSpriteId(null);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [stageScale, onUpdateSprite]);

  const activeSprite = sprites.find((s) => s.id === activeSpriteId) || sprites[0];

  return (
    <div className="w-full h-full flex flex-col bg-gray-50 overflow-hidden">
      {/* Stage Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onPlayAll}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center shadow-sm transition-colors ${
              isPlaying
                ? "bg-green-600 text-white"
                : "bg-green-500 hover:bg-green-600 text-white"
            }`}
            title="Play all sprites animations"
          >
            <Icon name="flag" size={13} className="text-white mr-1.5" />
            <span>{isPlaying ? "Restart" : "Play"}</span>
          </button>

          <button
            type="button"
            onClick={onStopAll}
            disabled={!isPlaying}
            className={`px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center transition-colors ${
              isPlaying
                ? "bg-red-500 hover:bg-red-600 text-white shadow-sm"
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
            title="Stop all animations"
          >
            <Icon name="stop" size={12} className="text-current mr-1" />
            <span>Stop</span>
          </button>

          <button
            type="button"
            onClick={onResetPositions}
            className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
            title="Reset sprites and scripts to initial state"
          >
            Reset
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowGrid((v) => !v)}
          className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
            showGrid
              ? "bg-indigo-50 border-indigo-200 text-indigo-700"
              : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
          }`}
          title="Toggle coordinate grid"
        >
          Grid
        </button>
      </div>

      {/* Stage Area */}
      <div className="p-3 bg-gray-100 border-b border-gray-200">
        <div
          ref={stageContainerRef}
          className="relative w-full bg-white rounded-xl border border-gray-300 shadow-inner overflow-hidden select-none"
          style={{ aspectRatio: "4 / 3" }}
        >
          {/* Coordinate Grid Overlay */}
          {showGrid && (
            <div className="absolute inset-0 pointer-events-none">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(229,231,235,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(229,231,235,0.6) 1px, transparent 1px)",
                  backgroundSize: "12.5% 16.666%",
                }}
              />
              {/* X and Y Axes */}
              <div className="absolute left-0 right-0 top-1/2 border-t border-indigo-200" />
              <div className="absolute top-0 bottom-0 left-1/2 border-l border-indigo-200" />
              <span className="absolute top-1 left-1/2 ml-1 text-gray-400" style={{ fontSize: "9px" }}>
                +y
              </span>
              <span className="absolute top-1/2 right-1.5 mt-0.5 text-gray-400" style={{ fontSize: "9px" }}>
                +x
              </span>
              <span className="absolute top-1/2 left-1/2 ml-1 mt-0.5 text-gray-400" style={{ fontSize: "9px" }}>
                (0,0)
              </span>
            </div>
          )}

          {/* Collision Swap Banner */}
          {collisionBanner && (
            <div className="absolute top-2 left-1/2 z-40 pointer-events-none" style={{ transform: "translateX(-50%)" }}>
              <div className="bg-yellow-400 text-yellow-900 border border-yellow-600 px-3 py-1 rounded-full text-xs font-bold shadow-md whitespace-nowrap">
                {collisionBanner}
              </div>
            </div>
          )}

          {/* Scaled 480x360 Stage Coordinate Layer */}
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: `${STAGE_WIDTH}px`,
              height: `${STAGE_HEIGHT}px`,
              transform: `scale(${stageScale})`,
            }}
          >
            {sprites.map((sprite) => {
              const dims = getCostumeDimensions(sprite.costumeId);
              const leftPx = STAGE_WIDTH / 2 + sprite.x;
              const topPx = STAGE_HEIGHT / 2 - sprite.y;
              const isSelected = sprite.id === activeSpriteId;
              const isColliding =
                collidedSpriteIds && collidedSpriteIds.includes(sprite.id);

              return (
                <div
                  key={sprite.id}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onSelectSprite(sprite.id);
                    setDraggingSpriteId(sprite.id);
                    dragInfoRef.current = {
                      spriteId: sprite.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      startX: sprite.x,
                      startY: sprite.y,
                    };
                  }}
                  style={{
                    left: `${leftPx}px`,
                    top: `${topPx}px`,
                    width: `${dims.width}px`,
                    height: `${dims.height}px`,
                    transform: "translate(-50%, -50%)",
                    transition:
                      draggingSpriteId === sprite.id
                        ? "none"
                        : "left 60ms linear, top 60ms linear",
                  }}
                  className={`absolute cursor-move ${
                    isSelected ? "z-20" : "z-10"
                  }`}
                >
                  {/* Upright speech/thought bubble */}
                  <SpeechOrThoughtBubble bubble={sprite.bubble} />

                  {/* Rotatable/scalable character body */}
                  <div
                    className={`w-full h-full flex items-center justify-center rounded-xl transition-shadow ${
                      isColliding
                        ? "ring-4 ring-yellow-400 bg-yellow-100 bg-opacity-40"
                        : isSelected
                        ? "ring-2 ring-indigo-400 ring-opacity-60"
                        : ""
                    }`}
                    style={{
                      transform: `rotate(${sprite.angle}deg) scale(${
                        (sprite.size || 100) / 100
                      })`,
                      transition: "transform 60ms linear",
                    }}
                  >
                    <SpriteGraphic costumeId={sprite.costumeId} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Sprite Inspector */}
      {activeSprite && (
        <div className="px-3 py-2 bg-white border-b border-gray-200 text-xs">
          <div className="flex flex-wrap items-center justify-between">
            <div className="flex items-center space-x-1.5 mb-1.5">
              <span className="font-semibold text-gray-500">Sprite</span>
              <input
                type="text"
                value={activeSprite.name}
                spellCheck={false}
                data-gramm="false"
                data-gramm_editor="false"
                data-enable-grammarly="false"
                onChange={(e) =>
                  onUpdateSprite(activeSprite.id, { name: e.target.value })
                }
                className="w-24 px-2 py-0.5 border border-gray-300 rounded text-gray-800 font-semibold focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center space-x-2 mb-1.5">
              <label className="flex items-center space-x-1 text-gray-500">
                <span>x</span>
                <input
                  type="number"
                  value={Math.round(activeSprite.x)}
                  onChange={(e) =>
                    onUpdateSprite(activeSprite.id, {
                      x: Number(e.target.value) || 0,
                    })
                  }
                  className="w-12 px-1.5 py-0.5 border border-gray-300 rounded text-center text-gray-800 font-medium"
                />
              </label>

              <label className="flex items-center space-x-1 text-gray-500">
                <span>y</span>
                <input
                  type="number"
                  value={Math.round(activeSprite.y)}
                  onChange={(e) =>
                    onUpdateSprite(activeSprite.id, {
                      y: Number(e.target.value) || 0,
                    })
                  }
                  className="w-12 px-1.5 py-0.5 border border-gray-300 rounded text-center text-gray-800 font-medium"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center space-x-4 pt-1">
            <label className="flex items-center space-x-1 text-gray-500">
              <span>Direction</span>
              <input
                type="number"
                value={Math.round(activeSprite.angle)}
                onChange={(e) =>
                  onUpdateSprite(activeSprite.id, {
                    angle: Number(e.target.value) || 0,
                  })
                }
                className="w-14 px-1.5 py-0.5 border border-gray-300 rounded text-center text-gray-800 font-medium"
              />
              <span className="text-gray-400">°</span>
            </label>

            <label className="flex items-center space-x-1 text-gray-500">
              <span>Size</span>
              <input
                type="number"
                min="25"
                max="200"
                value={activeSprite.size || 100}
                onChange={(e) =>
                  onUpdateSprite(activeSprite.id, {
                    size: Math.max(25, Math.min(200, Number(e.target.value) || 100)),
                  })
                }
                className="w-14 px-1.5 py-0.5 border border-gray-300 rounded text-center text-gray-800 font-medium"
              />
              <span className="text-gray-400">%</span>
            </label>
          </div>
        </div>
      )}

      {/* Multiple Sprites Manager */}
      <div className="flex-1 overflow-y-auto p-3 relative">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Sprites ({sprites.length})
          </span>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="px-2.5 py-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm flex items-center"
            >
              <span className="mr-1 font-bold">+</span>
              <span>Add Sprite</span>
            </button>

            {showAddMenu && (
              <div className="absolute right-0 bottom-full mb-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 p-2 z-50">
                <div className="text-xs font-bold text-gray-600 px-2 py-1 border-b border-gray-100 mb-1">
                  Choose a Character
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {SPRITE_COSTUMES.map((costume) => (
                    <button
                      key={costume.id}
                      type="button"
                      onClick={() => {
                        onAddSprite(costume.id);
                        setShowAddMenu(false);
                      }}
                      className="flex flex-col items-center p-1.5 rounded-lg hover:bg-indigo-50 border border-transparent hover:border-indigo-200 transition-colors"
                    >
                      <div className="w-10 h-10 flex items-center justify-center overflow-hidden">
                        <div style={{ transform: "scale(0.36)" }}>
                          <SpriteGraphic costumeId={costume.id} />
                        </div>
                      </div>
                      <span className="text-xs font-medium text-gray-700 mt-0.5">
                        {costume.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {sprites.map((sprite) => {
            const selected = sprite.id === activeSpriteId;
            return (
              <div
                key={sprite.id}
                onClick={() => onSelectSprite(sprite.id)}
                className={`relative rounded-xl border-2 p-2 flex flex-col items-center cursor-pointer transition-all bg-white ${
                  selected
                    ? "border-indigo-500 bg-indigo-50 bg-opacity-40 shadow-sm"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                {sprites.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSprite(sprite.id);
                    }}
                    title="Delete sprite"
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-300 flex items-center justify-center text-xs font-bold shadow-sm"
                  >
                    ×
                  </button>
                )}

                <div className="w-12 h-12 flex items-center justify-center overflow-hidden">
                  <div style={{ transform: "scale(0.45)" }}>
                    <SpriteGraphic costumeId={sprite.costumeId} />
                  </div>
                </div>

                <div className="text-xs font-semibold text-gray-800 truncate w-full text-center mt-1">
                  {sprite.name}
                </div>
                <div className="text-gray-400" style={{ fontSize: "10px" }}>
                  {sprite.blocks.length} block{sprite.blocks.length === 1 ? "" : "s"}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
