export const CATEGORIES = {
  MOTION: "Motion",
  LOOKS: "Looks",
  CONTROLS: "Controls",
};

export const BLOCK_TYPES = {
  MOVE: "MOVE",
  TURN_CW: "TURN_CW",
  TURN_CCW: "TURN_CCW",
  GOTO: "GOTO",
  REPEAT: "REPEAT",
  SAY: "SAY",
  THINK: "THINK",
};

export const PALETTE_BLOCKS = [
  {
    type: BLOCK_TYPES.MOVE,
    category: CATEGORIES.MOTION,
    label: "Move steps",
    defaultParams: { steps: 10 },
  },
  {
    type: BLOCK_TYPES.TURN_CW,
    category: CATEGORIES.MOTION,
    label: "Turn clockwise",
    defaultParams: { degrees: 15 },
  },
  {
    type: BLOCK_TYPES.TURN_CCW,
    category: CATEGORIES.MOTION,
    label: "Turn counter-clockwise",
    defaultParams: { degrees: 15 },
  },
  {
    type: BLOCK_TYPES.GOTO,
    category: CATEGORIES.MOTION,
    label: "Go to x y",
    defaultParams: { x: 0, y: 0 },
  },
  {
    type: BLOCK_TYPES.SAY,
    category: CATEGORIES.LOOKS,
    label: "Say for seconds",
    defaultParams: { text: "Hello!", seconds: 2 },
  },
  {
    type: BLOCK_TYPES.THINK,
    category: CATEGORIES.LOOKS,
    label: "Think for seconds",
    defaultParams: { text: "Hmm...", seconds: 2 },
  },
  {
    type: BLOCK_TYPES.REPEAT,
    category: CATEGORIES.CONTROLS,
    label: "Repeat animation",
    defaultParams: { count: 10, forever: false },
    isContainer: true,
  },
];

let uidCounter = 1;
export function generateId(prefix = "blk") {
  uidCounter += 1;
  return `${prefix}_${Date.now()}_${uidCounter}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function createBlock(type, overrideParams = {}, children = []) {
  const def = PALETTE_BLOCKS.find((b) => b.type === type);
  if (!def) {
    throw new Error(`Unknown block type: ${type}`);
  }
  return {
    id: generateId("blk"),
    type: def.type,
    category: def.category,
    params: { ...def.defaultParams, ...overrideParams },
    children: def.isContainer ? cloneBlocks(children) : undefined,
  };
}

export function cloneBlocks(blocks = []) {
  return blocks.map((blk) => ({
    ...blk,
    id: generateId("blk"),
    params: { ...blk.params },
    children: Array.isArray(blk.children) ? cloneBlocks(blk.children) : undefined,
  }));
}

export function updateBlockInTree(blocks, blockId, updater) {
  return blocks.map((blk) => {
    if (blk.id === blockId) {
      return updater(blk);
    }
    if (Array.isArray(blk.children)) {
      return {
        ...blk,
        children: updateBlockInTree(blk.children, blockId, updater),
      };
    }
    return blk;
  });
}

export function removeBlockFromTree(blocks, blockId) {
  let removed = null;
  const next = [];
  for (const blk of blocks) {
    if (blk.id === blockId) {
      removed = blk;
      continue;
    }
    if (Array.isArray(blk.children)) {
      const res = removeBlockFromTree(blk.children, blockId);
      if (res.removed) {
        removed = res.removed;
      }
      next.push({ ...blk, children: res.blocks });
    } else {
      next.push(blk);
    }
  }
  return { blocks: next, removed };
}

export function findBlockInTree(blocks, blockId) {
  for (const blk of blocks) {
    if (blk.id === blockId) return blk;
    if (Array.isArray(blk.children)) {
      const found = findBlockInTree(blk.children, blockId);
      if (found) return found;
    }
  }
  return null;
}

export function isDescendant(blocks, ancestorId, targetId) {
  const ancestor = findBlockInTree(blocks, ancestorId);
  if (!ancestor || !Array.isArray(ancestor.children)) return false;
  return Boolean(findBlockInTree(ancestor.children, targetId));
}

export function insertBlockInTree(blocks, parentId, index, blockToInsert) {
  if (!parentId) {
    const copy = [...blocks];
    const safeIdx = Math.max(0, Math.min(index, copy.length));
    copy.splice(safeIdx, 0, blockToInsert);
    return copy;
  }
  return blocks.map((blk) => {
    if (blk.id === parentId) {
      const children = Array.isArray(blk.children) ? [...blk.children] : [];
      const safeIdx = Math.max(0, Math.min(index, children.length));
      children.splice(safeIdx, 0, blockToInsert);
      return { ...blk, children };
    }
    if (Array.isArray(blk.children)) {
      return {
        ...blk,
        children: insertBlockInTree(blk.children, parentId, index, blockToInsert),
      };
    }
    return blk;
  });
}

export function getCategoryStyles(category) {
  switch (category) {
    case CATEGORIES.MOTION:
      return {
        bg: "bg-blue-500",
        border: "border-blue-600",
        headerText: "text-blue-600",
        dot: "bg-blue-500",
        badge: "bg-blue-100 text-blue-700",
        innerBg: "bg-blue-600",
      };
    case CATEGORIES.LOOKS:
      return {
        bg: "bg-purple-500",
        border: "border-purple-600",
        headerText: "text-purple-600",
        dot: "bg-purple-500",
        badge: "bg-purple-100 text-purple-700",
        innerBg: "bg-purple-600",
      };
    case CATEGORIES.CONTROLS:
      return {
        bg: "bg-yellow-500",
        border: "border-yellow-600",
        headerText: "text-yellow-600",
        dot: "bg-yellow-500",
        badge: "bg-yellow-100 text-yellow-800",
        innerBg: "bg-yellow-600",
      };
    default:
      return {
        bg: "bg-gray-500",
        border: "border-gray-600",
        headerText: "text-gray-600",
        dot: "bg-gray-500",
        badge: "bg-gray-100 text-gray-700",
        innerBg: "bg-gray-600",
      };
  }
}
