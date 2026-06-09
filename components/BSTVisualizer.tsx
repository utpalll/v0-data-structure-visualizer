"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { TreeNode, TreeStep } from "@/lib/algorithms/types";
import { runBSTAlgo } from "@/lib/algorithms/bst";
import PlaybackControls from "./PlaybackControls";
import StatsPanel from "./StatsPanel";

interface BSTVisualizerProps {
  algoId: string; // e.g. "bst-insert", "avl-search"
}

const DEFAULT_VALUES = "50,30,70,20,40,60,80";

export default function BSTVisualizer({ algoId }: BSTVisualizerProps) {
  const [mounted, setMounted] = useState(false);
  const [valuesText, setValuesText] = useState(DEFAULT_VALUES);
  const [target, setTarget] = useState(45);
  const [steps, setSteps] = useState<TreeStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAVL = algoId.startsWith("avl");
  const op = algoId.split("-")[1] as "insert" | "delete" | "search";
  const structureLabel = isAVL ? "AVL Tree" : "Binary Search Tree";

  const parseValues = useCallback(
    () =>
      valuesText
        .split(",")
        .map((v) => parseInt(v.trim()))
        .filter((v) => !isNaN(v))
        .slice(0, 31),
    [valuesText]
  );

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const recompute = useCallback(
    (vals?: number[], tgt?: number) => {
      stopPlayback();
      const s = runBSTAlgo(algoId, vals ?? parseValues(), tgt ?? target);
      setSteps(s);
      setCurrentStep(0);
    },
    [algoId, parseValues, target, stopPlayback]
  );

  useEffect(() => {
    setMounted(true);
    const s = runBSTAlgo(algoId, DEFAULT_VALUES.split(",").map(Number), 45);
    setSteps(s);
    setCurrentStep(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algoId]);

  useEffect(() => {
    if (!isPlaying || currentStep >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    timerRef.current = setTimeout(() => setCurrentStep((p) => p + 1), 1000 / (speed || 1));
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, currentStep, speed, steps.length]);

  const handleRandom = () => {
    // Unique random values for a clean tree of 7–15 nodes.
    const size = Math.floor(Math.random() * 9) + 7;
    const pool = new Set<number>();
    while (pool.size < size) pool.add(Math.floor(Math.random() * 99) + 1);
    const vals = Array.from(pool);
    setValuesText(vals.join(","));
    let tgt: number;
    if (op === "search" || op === "delete") {
      // Half the time target an existing value.
      tgt = Math.random() < 0.6 ? vals[Math.floor(Math.random() * vals.length)] : Math.floor(Math.random() * 99) + 1;
    } else {
      tgt = Math.floor(Math.random() * 99) + 1;
    }
    setTarget(tgt);
    recompute(vals, tgt);
  };

  if (!mounted) {
    return (
      <div className="animate-pulse space-y-4">
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="h-20 bg-card rounded-lg" />
        ))}
      </div>
    );
  }

  const currentData = steps[currentStep];
  const nodes = currentData?.nodes ?? [];
  const isFinished = currentStep >= steps.length - 1;

  const opVerb = op === "insert" ? "Insert" : op === "delete" ? "Delete" : "Search";

  return (
    <div className="flex flex-col gap-4">
      {/* Info Panel */}
      <div className="bg-card border border-border rounded-lg p-4 space-y-2">
        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          {structureLabel} — {opVerb}
        </span>
        <p className="text-sm text-foreground">
          {op === "insert" && `Insert a value while keeping the ${isAVL ? "AVL balance (rotations) and " : ""}BST ordering (left < parent < right).`}
          {op === "delete" && `Remove a value and restructure the tree${isAVL ? ", rebalancing with rotations if needed" : " using the in-order successor"}.`}
          {op === "search" && `Walk down from the root, going left or right by comparison until the value is found or a leaf is passed.`}
        </p>
      </div>

      {/* Canvas */}
      <div style={{ height: "360px", background: "#0a0a0a", border: "1px solid #1a1a1a", borderRadius: "6px", padding: "20px" }}>
        <TreeCanvas nodes={nodes} />
      </div>

      {/* Stats */}
      <StatsPanel
        comparisons={0}
        swaps={0}
        currentStep={currentStep}
        totalSteps={steps.length}
        description={currentData?.description ?? ""}
        isSearching={op === "search"}
        isPlaying={isPlaying}
        isFinished={isFinished}
      />

      {/* Controls */}
      <PlaybackControls
        isPlaying={isPlaying}
        isFinished={isFinished}
        onPlay={() => setIsPlaying(true)}
        onPause={stopPlayback}
        onReset={() => { stopPlayback(); setCurrentStep(0); }}
        onStepBack={() => { stopPlayback(); setCurrentStep(Math.max(0, currentStep - 1)); }}
        onStepForward={() => { stopPlayback(); setCurrentStep(Math.min(steps.length - 1, currentStep + 1)); }}
        currentStep={currentStep}
        totalSteps={steps.length}
        speed={speed}
        onSpeedChange={setSpeed}
        onSliderChange={(step) => setCurrentStep(step)}
      />

      {/* Editor */}
      <div className="bg-card border border-border rounded-lg p-4 space-y-3">
        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          {structureLabel} Configuration
        </span>

        <div className="space-y-2">
          <label className="text-xs font-mono text-muted-foreground block">
            Initial tree values (comma-separated)
          </label>
          <input
            type="text"
            value={valuesText}
            onChange={(e) => setValuesText(e.target.value)}
            placeholder="50, 30, 70, 20, 40"
            className="w-full px-3 py-2 bg-background border border-border rounded text-sm font-mono"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-mono text-muted-foreground block">
            Value to {opVerb.toLowerCase()}
          </label>
          <input
            type="number"
            value={target}
            onChange={(e) => setTarget(parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 bg-background border border-border rounded text-sm font-mono"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => recompute()}
            className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-mono hover:bg-primary/90 transition-colors"
          >
            Run {opVerb}
          </button>
          <button
            onClick={handleRandom}
            className="px-4 py-2 bg-background border border-border text-foreground rounded text-sm font-mono hover:bg-secondary transition-colors"
            title="Generate a random tree"
          >
            Random
          </button>
        </div>
      </div>
    </div>
  );
}

function TreeCanvas({ nodes }: { nodes: TreeNode[] }) {
  if (nodes.length === 0) {
    return <div className="text-muted-foreground text-sm">Empty tree</div>;
  }

  const minX = Math.min(...nodes.map((n) => n.x));
  const maxX = Math.max(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  const maxY = Math.max(...nodes.map((n) => n.y));
  const padding = 50;
  const width = maxX - minX + padding * 2;
  const height = maxY - minY + padding * 2;

  const getColor = (state: string) => {
    if (state === "found") return "#4ade80";
    if (state === "visited") return "#4ade80";
    if (state === "visiting") return "#c8843a";
    if (state === "current") return "#a855f7";
    if (state === "unbalanced") return "#e05252";
    return "#1a1a1a";
  };

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Edges */}
      {nodes.map((node) =>
        node.children.map((childId) => {
          const child = nodes.find((n) => n.id === childId);
          if (!child) return null;
          return (
            <line
              key={`edge-${node.id}-${childId}`}
              x1={node.x - minX + padding}
              y1={node.y - minY + padding}
              x2={child.x - minX + padding}
              y2={child.y - minY + padding}
              stroke="#444"
              strokeWidth="2"
            />
          );
        })
      )}

      {/* Nodes */}
      {nodes.map((node) => (
        <g key={`node-${node.id}`}>
          <circle
            cx={node.x - minX + padding}
            cy={node.y - minY + padding}
            r="24"
            fill={getColor(node.state)}
            stroke={node.state === "default" ? "#333" : getColor(node.state)}
            strokeWidth="2"
            style={{ transition: "all 0.2s" }}
          />
          <text
            x={node.x - minX + padding}
            y={node.y - minY + padding}
            textAnchor="middle"
            dy="0.35em"
            fill="#fff"
            fontSize="15"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {node.value}
          </text>
        </g>
      ))}
    </svg>
  );
}
