import React, { useState } from "react";
import BlockItem from "./BlockItem";
import {
  CATEGORIES,
  PALETTE_BLOCKS,
  getCategoryStyles,
} from "../utils/blocks";

const CATEGORY_LIST = [
  CATEGORIES.MOTION,
  CATEGORIES.LOOKS,
  CATEGORIES.CONTROLS,
];

export default function Sidebar({
  onDragStartPalette,
  onDragEndPalette,
  onQuickRunBlock,
  onAddBlockToActive,
  onDropDeleteWorkspaceBlock,
  isDraggingWorkspaceBlock,
}) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [paletteParams, setPaletteParams] = useState(() => {
    const map = {};
    PALETTE_BLOCKS.forEach((b) => {
      map[b.type] = { ...b.defaultParams };
    });
    return map;
  });
  const [isTrashHover, setIsTrashHover] = useState(false);

  const handlePaletteParamChange = (blockId, nextParams) => {
    // Here blockId is palette_<type>
    const type = blockId.replace("palette_", "");
    setPaletteParams((prev) => ({ ...prev, [type]: nextParams }));
  };

  const visibleCategories =
    selectedCategory === "ALL" ? CATEGORY_LIST : [selectedCategory];

  return (
    <div
      onDragOver={(e) => {
        if (isDraggingWorkspaceBlock) {
          e.preventDefault();
          setIsTrashHover(true);
        }
      }}
      onDragLeave={() => setIsTrashHover(false)}
      onDrop={(e) => {
        setIsTrashHover(false);
        if (isDraggingWorkspaceBlock) {
          e.preventDefault();
          onDropDeleteWorkspaceBlock(e);
        }
      }}
      className={`w-full lg:w-72 flex-none h-full flex flex-row border-r border-gray-200 bg-gray-50 relative transition-colors ${
        isTrashHover ? "bg-red-50 border-red-300" : ""
      }`}
    >
      {/* Category Rail (Scratch-style left rail) */}
      <div className="w-16 flex-none bg-white border-r border-gray-200 flex flex-col items-center py-3 space-y-3">
        <button
          type="button"
          onClick={() => setSelectedCategory("ALL")}
          className={`w-12 py-2 rounded-lg flex flex-col items-center justify-center text-xs font-semibold transition-colors ${
            selectedCategory === "ALL"
              ? "bg-indigo-50 text-indigo-700"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 mb-1" />
          <span style={{ fontSize: "10px" }}>All</span>
        </button>

        {CATEGORY_LIST.map((cat) => {
          const styles = getCategoryStyles(cat);
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`w-12 py-2 rounded-lg flex flex-col items-center justify-center text-xs font-semibold transition-colors ${
                active
                  ? "bg-gray-100 text-gray-900"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <span className={`w-4 h-4 rounded-full ${styles.dot} mb-1`} />
              <span style={{ fontSize: "10px" }}>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Block Palette List */}
      <div className="flex-1 h-full overflow-y-auto p-3 space-y-4">
        {isDraggingWorkspaceBlock && (
          <div
            className={`p-3 rounded-lg border-2 border-dashed text-center text-xs font-semibold transition-colors ${
              isTrashHover
                ? "border-red-500 bg-red-100 text-red-700"
                : "border-red-300 bg-red-50 text-red-500"
            }`}
          >
            Drop here to delete block
          </div>
        )}

        {visibleCategories.map((cat) => {
          const styles = getCategoryStyles(cat);
          const blocks = PALETTE_BLOCKS.filter((b) => b.category === cat);
          return (
            <div key={cat}>
              <div
                className={`text-xs font-bold uppercase tracking-wider mb-2 ${styles.headerText}`}
              >
                {cat}
              </div>
              <div className="space-y-2">
                {blocks.map((def) => {
                  const paletteBlock = {
                    id: `palette_${def.type}`,
                    type: def.type,
                    category: def.category,
                    params: paletteParams[def.type] || def.defaultParams,
                  };
                  return (
                    <div key={def.type} className="flex items-center space-x-1">
                      <div className="flex-1 min-w-0">
                        <BlockItem
                          block={paletteBlock}
                          mode="palette"
                          onChangeParams={handlePaletteParamChange}
                          onExecuteSingle={(blk) =>
                            onQuickRunBlock && onQuickRunBlock(blk)
                          }
                          onDragStartBlock={(e, blk) =>
                            onDragStartPalette(e, blk)
                          }
                          onDragEndBlock={onDragEndPalette}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAddBlockToActive && onAddBlockToActive(paletteBlock)
                        }
                        title="Add block to active sprite script"
                        className="flex-none w-6 h-7 rounded bg-white border border-gray-200 text-gray-500 hover:text-indigo-600 hover:border-indigo-300 flex items-center justify-center text-sm font-bold shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="pt-2 border-t border-gray-200 text-xs text-gray-500 leading-relaxed">
          <p className="font-semibold text-gray-600 mb-1">Tips:</p>
          <p>Drag blocks into the middle workspace, or click + to add.</p>
          <p className="mt-1">Click any block in the palette to test it on the selected sprite.</p>
        </div>
      </div>
    </div>
  );
}
