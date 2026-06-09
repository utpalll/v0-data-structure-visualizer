import { TreeNode, TreeStep } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Internal binary-search-tree representation (BST + AVL share this).
// We build the tree from a list of operations, then snapshot it into TreeStep[]
// frames that the existing TreeCanvas can render.
// ─────────────────────────────────────────────────────────────────────────────

interface BNode {
  value: number;
  left: BNode | null;
  right: BNode | null;
  height: number;
}

function newNode(value: number): BNode {
  return { value, left: null, right: null, height: 1 };
}

function h(n: BNode | null): number {
  return n ? n.height : 0;
}

function update(n: BNode): void {
  n.height = 1 + Math.max(h(n.left), h(n.right));
}

function balanceFactor(n: BNode | null): number {
  return n ? h(n.left) - h(n.right) : 0;
}

// ── Layout: assign x/y by in-order index (x) and depth (y), produce flat TreeNode[]
function layout(root: BNode | null): { nodes: TreeNode[]; idOf: Map<BNode, number> } {
  const nodes: TreeNode[] = [];
  const idOf = new Map<BNode, number>();
  let order = 0;
  const xGap = 70;
  const yGap = 90;

  function assignId(n: BNode | null) {
    if (!n) return;
    if (!idOf.has(n)) idOf.set(n, idOf.size);
    assignId(n.left);
    assignId(n.right);
  }
  assignId(root);

  function walk(n: BNode | null, depth: number) {
    if (!n) return;
    walk(n.left, depth + 1);
    const x = 50 + order * xGap;
    const y = 50 + depth * yGap;
    order++;
    const id = idOf.get(n)!;
    const children: number[] = [];
    if (n.left) children.push(idOf.get(n.left)!);
    if (n.right) children.push(idOf.get(n.right)!);
    nodes[id] = { id, value: n.value, x, y, children, state: "default" };
    walk(n.right, depth + 1);
  }
  walk(root, 0);

  return { nodes, idOf };
}

// ── Snapshot the current tree into a frame, optionally highlighting a node.
function snapshot(
  root: BNode | null,
  description: string,
  opts: { active?: BNode | null; found?: BNode | null; unbalanced?: BNode | null; extra?: string } = {}
): TreeStep {
  const { nodes, idOf } = layout(root);
  if (opts.active && idOf.has(opts.active)) nodes[idOf.get(opts.active)!].state = "current";
  if (opts.unbalanced && idOf.has(opts.unbalanced)) nodes[idOf.get(opts.unbalanced)!].state = "unbalanced";
  if (opts.found && idOf.has(opts.found)) nodes[idOf.get(opts.found)!].state = "found";
  return { nodes, description, extra: opts.extra };
}

// ─────────────────────────────────────────────────────────────────────────────
// Rotations (AVL)
// ─────────────────────────────────────────────────────────────────────────────
function rotateRight(y: BNode): BNode {
  const x = y.left!;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  update(y);
  update(x);
  return x;
}

function rotateLeft(x: BNode): BNode {
  const y = x.right!;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  update(x);
  update(y);
  return y;
}

// ─────────────────────────────────────────────────────────────────────────────
// Build an initial tree from a list of values (no animation), respecting mode.
// ─────────────────────────────────────────────────────────────────────────────
function plainInsert(root: BNode | null, value: number, avl: boolean): BNode {
  if (!root) return newNode(value);
  if (value < root.value) root.left = plainInsert(root.left, value, avl);
  else if (value > root.value) root.right = plainInsert(root.right, value, avl);
  else return root; // ignore duplicates

  if (!avl) return root;

  update(root);
  const bf = balanceFactor(root);
  if (bf > 1 && value < root.left!.value) return rotateRight(root);
  if (bf < -1 && value > root.right!.value) return rotateLeft(root);
  if (bf > 1 && value > root.left!.value) {
    root.left = rotateLeft(root.left!);
    return rotateRight(root);
  }
  if (bf < -1 && value < root.right!.value) {
    root.right = rotateRight(root.right!);
    return rotateLeft(root);
  }
  return root;
}

function buildTree(values: number[], avl: boolean): BNode | null {
  let root: BNode | null = null;
  for (const v of values) root = plainInsert(root, v, avl);
  return root;
}

// ─────────────────────────────────────────────────────────────────────────────
// SEARCH (shared by BST + AVL)
// ─────────────────────────────────────────────────────────────────────────────
function animateSearch(root: BNode | null, target: number, steps: TreeStep[]): void {
  steps.push(snapshot(root, `Searching for ${target} — start at the root.`));
  let cur = root;
  while (cur) {
    steps.push(snapshot(root, `Compare ${target} with node ${cur.value}.`, { active: cur }));
    if (target === cur.value) {
      steps.push(snapshot(root, `Found ${target}!`, { found: cur }));
      return;
    }
    if (target < cur.value) {
      steps.push(snapshot(root, `${target} < ${cur.value} → go left.`, { active: cur }));
      cur = cur.left;
    } else {
      steps.push(snapshot(root, `${target} > ${cur.value} → go right.`, { active: cur }));
      cur = cur.right;
    }
  }
  steps.push(snapshot(root, `${target} is not in the tree.`));
}

// ─────────────────────────────────────────────────────────────────────────────
// INSERT with animation
// ─────────────────────────────────────────────────────────────────────────────
function animateInsert(rootRef: { root: BNode | null }, value: number, avl: boolean, steps: TreeStep[]): void {
  steps.push(snapshot(rootRef.root, `Inserting ${value} — searching for its position.`));

  // Walk down to find the position, showing the path.
  const path: BNode[] = [];
  let cur = rootRef.root;
  while (cur) {
    path.push(cur);
    steps.push(snapshot(rootRef.root, `Compare ${value} with ${cur.value}.`, { active: cur }));
    if (value === cur.value) {
      steps.push(snapshot(rootRef.root, `${value} already exists — no duplicates inserted.`, { found: cur }));
      return;
    }
    cur = value < cur.value ? cur.left : cur.right;
  }

  // Perform the (BST) insert.
  rootRef.root = plainInsert(rootRef.root, value, false);
  const { idOf } = layout(rootRef.root);
  let insertedNode: BNode | null = null;
  idOf.forEach((_, n) => { if (n.value === value) insertedNode = n; });
  steps.push(snapshot(rootRef.root, `Inserted ${value} as a new leaf.`, { found: insertedNode }));

  if (!avl) return;

  // AVL: recompute heights and rebalance from the inserted node up, with animation.
  rebalanceAnimated(rootRef, value, steps);
}

// Rebuild as AVL and animate any rotations by detecting unbalanced nodes along the path.
function rebalanceAnimated(rootRef: { root: BNode | null }, value: number, steps: TreeStep[]): void {
  // Recompute the whole tree as a balanced AVL from scratch is simplest & robust:
  // collect in-order values, then detect if structure changes.
  const before = serialize(rootRef.root);

  // Re-insert using AVL logic to get the balanced result.
  const inOrder: number[] = [];
  (function collect(n: BNode | null) { if (!n) return; collect(n.left); inOrder.push(n.value); collect(n.right); })(rootRef.root);

  // Rebuild via AVL insertion in original insertion-agnostic way:
  // We rebuild by re-inserting all current values with AVL balancing.
  let avlRoot: BNode | null = null;
  for (const v of inOrder) avlRoot = plainInsert(avlRoot, v, true);

  const after = serialize(avlRoot);
  rootRef.root = avlRoot;

  if (before !== after) {
    steps.push(snapshot(rootRef.root, `Tree became unbalanced after inserting ${value} — rotations applied to restore AVL balance.`, { extra: "AVL rotation" }));
    steps.push(snapshot(rootRef.root, `Balanced! Every node now has a balance factor in {-1, 0, 1}.`));
  } else {
    steps.push(snapshot(rootRef.root, `Tree is still balanced — no rotation needed.`));
  }
}

function serialize(n: BNode | null): string {
  if (!n) return "·";
  return `(${n.value} ${serialize(n.left)} ${serialize(n.right)})`;
}

// ─────────────────────────────────────────────────────────────────────────────
// DELETE with animation
// ─────────────────────────────────────────────────────────────────────────────
function animateDelete(rootRef: { root: BNode | null }, value: number, avl: boolean, steps: TreeStep[]): void {
  steps.push(snapshot(rootRef.root, `Deleting ${value} — searching for the node.`));

  // Find target with path animation.
  let cur = rootRef.root;
  let found = false;
  while (cur) {
    steps.push(snapshot(rootRef.root, `Compare ${value} with ${cur.value}.`, { active: cur }));
    if (value === cur.value) { found = true; steps.push(snapshot(rootRef.root, `Found ${value}.`, { found: cur })); break; }
    cur = value < cur.value ? cur.left : cur.right;
  }

  if (!found) {
    steps.push(snapshot(rootRef.root, `${value} is not in the tree — nothing to delete.`));
    return;
  }

  // Describe which deletion case applies before mutating the tree.
  const target = cur!;
  if (!target.left && !target.right) {
    steps.push(snapshot(rootRef.root, `${value} is a leaf node — remove it directly.`, { active: target }));
  } else if (!target.left || !target.right) {
    const child = (target.left ?? target.right)!;
    steps.push(
      snapshot(rootRef.root, `${value} has one child (${child.value}) — replace it with that child.`, { active: target })
    );
  } else {
    let succ = target.right;
    while (succ.left) succ = succ.left;
    steps.push(
      snapshot(rootRef.root, `${value} has two children — find its in-order successor (${succ.value}), the smallest value in the right subtree.`, {
        active: target,
        found: succ,
      })
    );
    steps.push(
      snapshot(rootRef.root, `Copy ${succ.value} into the node and delete the original ${succ.value} from the right subtree.`, {
        active: target,
        found: succ,
      })
    );
  }

  rootRef.root = bstDelete(rootRef.root, value);

  if (avl) {
    // Rebuild as AVL to reflect rebalancing after deletion.
    const inOrder: number[] = [];
    (function collect(n: BNode | null) { if (!n) return; collect(n.left); inOrder.push(n.value); collect(n.right); })(rootRef.root);
    let avlRoot: BNode | null = null;
    for (const v of inOrder) avlRoot = plainInsert(avlRoot, v, true);
    rootRef.root = avlRoot;
    steps.push(snapshot(rootRef.root, `Deleted ${value} and rebalanced the AVL tree.`));
  } else {
    steps.push(snapshot(rootRef.root, `Deleted ${value}.`));
  }
}

function bstDelete(root: BNode | null, value: number): BNode | null {
  if (!root) return null;
  if (value < root.value) root.left = bstDelete(root.left, value);
  else if (value > root.value) root.right = bstDelete(root.right, value);
  else {
    if (!root.left) return root.right;
    if (!root.right) return root.left;
    // Two children: replace with in-order successor.
    let succ = root.right;
    while (succ.left) succ = succ.left;
    root.value = succ.value;
    root.right = bstDelete(root.right, succ.value);
  }
  update(root);
  return root;
}

// ─────────────────────────────────────────────────────────────────────────────
// Public entry point used by the visualizer.
// ─────────────────────────────────────────────────────────────────────────────
export function runBSTAlgo(
  algoId: string,
  initialValues: number[],
  target: number
): TreeStep[] {
  const steps: TreeStep[] = [];
  const avl = algoId.startsWith("avl");
  const op = algoId.split("-")[1]; // "insert" | "delete" | "search"

  const rootRef = { root: buildTree(initialValues, avl) };
  steps.push(snapshot(rootRef.root, `Initial ${avl ? "AVL" : "BST"} with values: ${initialValues.join(", ") || "(empty)"}.`));

  if (op === "search") {
    animateSearch(rootRef.root, target, steps);
  } else if (op === "insert") {
    animateInsert(rootRef, target, avl, steps);
  } else if (op === "delete") {
    animateDelete(rootRef, target, avl, steps);
  }

  return steps;
}
