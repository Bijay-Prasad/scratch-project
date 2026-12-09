import React, { useState } from "react";
import BlockItem from "./BlockItem";
import Icon from "./Icon";
import { SpriteGraphic } from "./SpriteCharacters";

function DropSlot({ parentId, index, activeTarget, onDragOverSlot, onDropSlot }) {
  const isOver =
    activeTarget &&
    activeTarget.parentId === parentId &&
    activeTarget.index === index;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDragOverSlot(parentId, index);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDropSlot(e, parentId, index);
      }}
      className={`transition-all rounded ${
        isOver
          ? "h-3 my-1 bg-indigo-400 bg-opacity-50 border-2 border-dashed border-indigo-600"
          : "h-2"
      }`}
    />
  );
}

export default function MidArea({
  activeSprite,
  onUpdateBlockParams,
  onDeleteBlock,
  onClearBlocks,
  onRunActiveSprite,
  onDropBlock,
  onDragStartWorkspaceBlock,
  onDragEndBlock,
  activeBlockId,
  isPlaying,
}) {
  const [dropTarget, setDropTarget] = useState(null);

  const handleDragOverSlot = (parentId, index) => {
    setDropTarget((prev) => {
      if (prev && prev.parentId === parentId && prev.index === index) {
        return prev;
      }
      return { parentId, index };
    });
  };

  const handleDropAt = (e, parentId, index) => {
    setDropTarget(null);
    onDropBlock(e, parentId, index);
  };

  const renderBlockList = (blocks, parentId = null) => {
    if (!blocks || blocks.length === 0) {
      if (parentId) {
        const isContainerOver =
          dropTarget && dropTarget.parentId === parentId;
        return (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleDragOverSlot(parentId, 0);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleDropAt(e, parentId, 0);
            }}
            className={`py-3 px-2 rounded border-2 border-dashed text-center text-xs transition-colors ${
              isContainerOver
                ? "border-yellow-600 bg-yellow-100 text-yellow-900 font-semibold"
                : "border-yellow-300 text-yellow-700"
            }`}
          >
            Drop blocks inside to repeat (or leave empty to repeat preceding blocks)
          </div>
        );
      }
      return null;
    }

    return (
      <div>
        <DropSlot
          parentId={parentId}
          index={0}
          activeTarget={dropTarget}
          onDragOverSlot={handleDragOverSlot}
          onDropSlot={handleDropAt}
        />
        {blocks.map((blk, idx) => (
          <React.Fragment key={blk.id}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                // Determine top vs bottom half for smoother dropping directly onto blocks
                const rect = e.currentTarget.getBoundingClientRect();
                const offsetY = e.clientY - rect.top;
                const targetIdx = offsetY < rect.height / 2 ? idx : idx + 1;
                handleDragOverSlot(parentId, targetIdx);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                const offsetY = e.clientY - rect.top;
                const targetIdx = offsetY < rect.height / 2 ? idx : idx + 1;
                handleDropAt(e, parentId, targetIdx);
              }}
            >
              <BlockItem
                block={blk}
                mode="workspace"
                onChangeParams={onUpdateBlockParams}
                onDelete={onDeleteBlock}
                onDragStartBlock={onDragStartWorkspaceBlock}
                onDragEndBlock={() => {
                  setDropTarget(null);
                  onDragEndBlock();
                }}
                activeBlockId={activeBlockId}
                renderChildren={(repeatBlock) =>
                  renderBlockList(repeatBlock.children || [], repeatBlock.id)
                }
              />
            </div>
            <DropSlot
              parentId={parentId}
              index={idx + 1}
              activeTarget={dropTarget}
              onDragOverSlot={handleDragOverSlot}
              onDropSlot={handleDropAt}
            />
          </React.Fragment>
        ))}
      </div>
    );
  };

  const blocks = activeSprite ? activeSprite.blocks : [];

  return (
    <div className="flex-1 h-full flex flex-col bg-white overflow-hidden">
      {/* Workspace Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center space-x-2">
          {activeSprite && (
            <div className="w-7 h-7 rounded bg-white border border-gray-200 flex items-center justify-center overflow-hidden p-0.5">
              <div style={{ transform: "scale(0.24)", transformOrigin: "center" }}>
                <SpriteGraphic costumeId={activeSprite.costumeId} />
              </div>
            </div>
          )}
          <div>
            <div className="text-sm font-bold text-gray-800">
              {activeSprite ? activeSprite.name : "No Sprite"} Script
            </div>
            <div className="text-xs text-gray-500">
              {blocks.length} top-level block{blocks.length === 1 ? "" : "s"}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            disabled={!activeSprite || blocks.length === 0 || isPlaying}
            onClick={onRunActiveSprite}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center space-x-1 transition-colors ${
              !activeSprite || blocks.length === 0 || isPlaying
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : "bg-green-500 hover:bg-green-600 text-white shadow-sm"
            }`}
            title="Run only this sprite's script"
          >
            <Icon name="play" size={11} className="text-current mr-1" />
            <span>Run Sprite</span>
          </button>

          <button
            type="button"
            disabled={!activeSprite || blocks.length === 0}
            onClick={onClearBlocks}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              !activeSprite || blocks.length === 0
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
            }`}
          >
            Clear
          </button>
        </div>
      </div>

      {/* Drop Canvas */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (blocks.length === 0) {
            handleDragOverSlot(null, 0);
          } else {
            handleDragOverSlot(null, blocks.length);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setDropTarget(null);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          const idx =
            dropTarget && dropTarget.parentId === null
              ? dropTarget.index
              : blocks.length;
          handleDropAt(e, null, idx);
        }}
        className="flex-1 overflow-y-auto p-4 relative"
        style={{
          backgroundImage:
            "radial-gradient(circle, #e5e7eb 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        {blocks.length === 0 ? (
          <div
            style={{ minHeight: "12rem" }}
            className={`h-full border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 text-center transition-colors ${
              dropTarget
                ? "border-indigo-500 bg-indigo-50 bg-opacity-70"
                : "border-gray-300 bg-white bg-opacity-70"
            }`}
          >
            <div className="text-sm font-semibold text-gray-600 mb-1">
              Drag animation blocks here for {activeSprite?.name || "Sprite"}
            </div>
            <div className="text-xs text-gray-400 max-w-xs">
              Combine Motion, Looks, and Repeat blocks. Click Play (Green Flag)
              to animate all sprites at once!
            </div>
          </div>
        ) : (
          <div className="max-w-md">
            {/* Green Flag Event Header Card (Scratch style) */}
            <div className="inline-flex items-center bg-yellow-400 text-yellow-900 font-bold text-xs px-3 py-1.5 rounded-t-lg rounded-br-lg shadow-sm mb-1 border border-yellow-500">
              <span>When</span>
              <Icon name="flag" size={12} className="text-green-700 mx-1.5" />
              <span>Play clicked</span>
            </div>

            {renderBlockList(blocks, null)}
          </div>
        )}
      </div>
    </div>
  );
}
