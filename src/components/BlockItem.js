import React, { useState } from "react";
import Icon from "./Icon";
import { BLOCK_TYPES, getCategoryStyles } from "../utils/blocks";

function InlineNumberInput({ value, onChange, widthClass = "w-12" }) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => {
        const raw = e.target.value;
        onChange(raw === "" ? "" : Number(raw));
      }}
      onBlur={(e) => {
        if (e.target.value === "" || Number.isNaN(Number(e.target.value))) {
          onChange(0);
        }
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`${widthClass} mx-1 px-1.5 py-0.5 text-xs font-semibold text-gray-900 bg-white rounded-full text-center focus:outline-none focus:ring-2 focus:ring-yellow-300`}
    />
  );
}

function InlineTextInput({ value, onChange, widthClass = "w-20" }) {
  return (
    <input
      type="text"
      value={value}
      spellCheck={false}
      data-gramm="false"
      data-gramm_editor="false"
      data-enable-grammarly="false"
      onChange={(e) => onChange(e.target.value)}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`${widthClass} mx-1 px-2 py-0.5 text-xs font-semibold text-gray-900 bg-white rounded-full text-center focus:outline-none focus:ring-2 focus:ring-yellow-300`}
    />
  );
}

export default function BlockItem({
  block,
  mode = "workspace", // "palette" | "workspace"
  onChangeParams,
  onDelete,
  onExecuteSingle,
  onDragStartBlock,
  onDragEndBlock,
  activeBlockId,
  renderChildren,
}) {
  const [inputFocused, setInputFocused] = useState(false);
  const styles = getCategoryStyles(block.category);
  const isActive = activeBlockId === block.id;

  const updateParam = (key, val) => {
    if (onChangeParams) {
      onChangeParams(block.id, { ...block.params, [key]: val });
    }
  };

  const handleDragStart = (e) => {
    if (inputFocused || e.target.tagName === "INPUT") {
      e.preventDefault();
      return;
    }
    e.stopPropagation();
    if (onDragStartBlock) {
      onDragStartBlock(e, block);
    }
  };

  const handleDragEnd = (e) => {
    e.stopPropagation();
    if (onDragEndBlock) {
      onDragEndBlock(e);
    }
  };

  const renderBlockContent = () => {
    switch (block.type) {
      case BLOCK_TYPES.MOVE:
        return (
          <div className="flex items-center flex-wrap">
            <span>Move</span>
            <InlineNumberInput
              value={block.params.steps}
              onChange={(v) => updateParam("steps", v)}
              widthClass="w-12"
            />
            <span>steps</span>
          </div>
        );

      case BLOCK_TYPES.TURN_CW:
        return (
          <div className="flex items-center flex-wrap">
            <span>Turn</span>
            <Icon name="redo" size={13} className="text-white mx-1" />
            <InlineNumberInput
              value={block.params.degrees}
              onChange={(v) => updateParam("degrees", v)}
              widthClass="w-12"
            />
            <span>degrees</span>
          </div>
        );

      case BLOCK_TYPES.TURN_CCW:
        return (
          <div className="flex items-center flex-wrap">
            <span>Turn</span>
            <Icon name="undo" size={13} className="text-white mx-1" />
            <InlineNumberInput
              value={block.params.degrees}
              onChange={(v) => updateParam("degrees", v)}
              widthClass="w-12"
            />
            <span>degrees</span>
          </div>
        );

      case BLOCK_TYPES.GOTO:
        return (
          <div className="flex items-center flex-wrap">
            <span>Go to x:</span>
            <InlineNumberInput
              value={block.params.x}
              onChange={(v) => updateParam("x", v)}
              widthClass="w-12"
            />
            <span>y:</span>
            <InlineNumberInput
              value={block.params.y}
              onChange={(v) => updateParam("y", v)}
              widthClass="w-12"
            />
          </div>
        );

      case BLOCK_TYPES.SAY:
        return (
          <div className="flex items-center flex-wrap">
            <span>Say</span>
            <InlineTextInput
              value={block.params.text}
              onChange={(v) => updateParam("text", v)}
              widthClass="w-20"
            />
            <span>for</span>
            <InlineNumberInput
              value={block.params.seconds}
              onChange={(v) => updateParam("seconds", v)}
              widthClass="w-10"
            />
            <span>secs</span>
          </div>
        );

      case BLOCK_TYPES.THINK:
        return (
          <div className="flex items-center flex-wrap">
            <span>Think</span>
            <InlineTextInput
              value={block.params.text}
              onChange={(v) => updateParam("text", v)}
              widthClass="w-20"
            />
            <span>for</span>
            <InlineNumberInput
              value={block.params.seconds}
              onChange={(v) => updateParam("seconds", v)}
              widthClass="w-10"
            />
            <span>secs</span>
          </div>
        );

      case BLOCK_TYPES.REPEAT:
        return (
          <div className="flex items-center flex-wrap">
            <span>Repeat</span>
            {!block.params.forever && (
              <>
                <InlineNumberInput
                  value={block.params.count}
                  onChange={(v) => updateParam("count", v)}
                  widthClass="w-12"
                />
                <span>times</span>
              </>
            )}
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                updateParam("forever", !block.params.forever);
              }}
              title="Toggle loop forever"
              className={`ml-2 px-1.5 py-0.5 rounded text-xs font-bold transition-colors ${
                block.params.forever
                  ? "bg-white text-yellow-700"
                  : "bg-yellow-600 text-yellow-100 hover:bg-yellow-700"
              }`}
            >
              {block.params.forever ? "∞ Forever" : "∞"}
            </button>
          </div>
        );

      default:
        return <span>Unknown block</span>;
    }
  };

  if (block.type === BLOCK_TYPES.REPEAT && mode === "workspace") {
    return (
      <div
        draggable={!inputFocused}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onFocus={() => setInputFocused(true)}
        onBlur={() => setInputFocused(false)}
        className={`select-none rounded-lg shadow-sm border ${styles.border} transition-all ${
          isActive ? "ring-4 ring-yellow-200 shadow-md" : ""
        }`}
      >
        <div
          onClick={() => onExecuteSingle && onExecuteSingle(block)}
          className={`${styles.bg} text-white px-3 py-2 rounded-t-lg text-xs font-medium flex items-center justify-between cursor-grab`}
        >
          {renderBlockContent()}
          {onDelete && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(block.id);
              }}
              title="Remove block"
              className="ml-2 text-yellow-100 hover:text-white px-1 font-bold text-sm leading-none"
            >
              ×
            </button>
          )}
        </div>
        <div className="flex">
          <div className={`w-3 ${styles.bg} flex-none`} />
          <div className="flex-1 bg-yellow-50 p-2" style={{ minHeight: "3rem" }}>
            {renderChildren ? renderChildren(block) : null}
          </div>
        </div>
        <div className={`h-3 ${styles.bg} rounded-b-lg`} />
      </div>
    );
  }

  return (
    <div
      draggable={!inputFocused}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onFocus={() => setInputFocused(true)}
      onBlur={() => setInputFocused(false)}
      onClick={() => onExecuteSingle && onExecuteSingle(block)}
      className={`select-none ${styles.bg} text-white px-3 py-2 rounded-lg text-xs font-medium shadow-sm border ${
        styles.border
      } flex items-center justify-between cursor-grab hover:opacity-95 transition-all ${
        isActive ? "ring-4 ring-yellow-300 shadow-md" : ""
      }`}
    >
      <div className="flex items-center flex-wrap">{renderBlockContent()}</div>
      {mode === "workspace" && onDelete && (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete(block.id);
          }}
          title="Remove block"
          className="ml-2 text-white text-opacity-80 hover:text-opacity-100 px-1 font-bold text-sm leading-none"
        >
          ×
        </button>
      )}
    </div>
  );
}
