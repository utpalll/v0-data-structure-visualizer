"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { LinkedListStep } from "@/lib/algorithms/llTypes";
import {
  singlyInsert, singlyDelete, singlySearch, singlyReverse,
  doublyInsert, doublyDelete, doublySearch, doublyReverse,
  circularInsert, circularDelete, circularSearch, circularReverse,
} from "@/lib/algorithms/linkedlist";

type LLType = "singly" | "doubly" | "circular";
type Operation = "insert" | "delete" | "search" | "reverse";

interface LinkedListVisualizerProps {
  llType: LLType;
  operation: Operation;
}

export default function LinkedListVisualizer({
  llType,
  operation,
}: LinkedListVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);
  const [steps, setSteps] = useState<LinkedListStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const animationRef = useRef<number>(0);

  // Configuration
  const [listSize, setListSize] = useState(7);
  const [position, setPosition] = useState(2);
  const [insertValue, setInsertValue] = useState(20);
  const [searchValue, setSearchValue] = useState(15);
  const [customValues, setCustomValues] = useState<string>("10,20,30,40,50,60,70");
  const [useCustom, setUseCustom] = useState(false);

  // Generate initial random values or parse custom values
  const generateValues = useCallback((): number[] => {
    if (useCustom && customValues.trim()) {
      return customValues
        .split(",")
        .map((v) => parseInt(v.trim()))
        .filter((v) => !isNaN(v))
        .slice(0, 31);
    }
    return Array.from({ length: listSize }, () =>
      Math.floor(Math.random() * 100) + 1
    );
  }, [listSize, useCustom, customValues]);

  // Run algorithm. Pass explicit overrides to bypass the current config (used by Random).
  const runAlgorithm = useCallback((override?: { values?: number[]; position?: number; insertValue?: number; searchValue?: number }) => {
    const values = override?.values ?? generateValues();
    const pos = override?.position ?? position;
    const insVal = override?.insertValue ?? insertValue;
    const searchVal = override?.searchValue ?? searchValue;
    let newSteps: LinkedListStep[] = [];

    if (llType === "singly") {
      if (operation === "insert") newSteps = singlyInsert(values, pos, insVal);
      else if (operation === "delete") newSteps = singlyDelete(values, pos);
      else if (operation === "search") newSteps = singlySearch(values, searchVal);
      else if (operation === "reverse") newSteps = singlyReverse(values);
    } else if (llType === "doubly") {
      if (operation === "insert") newSteps = doublyInsert(values, pos, insVal);
      else if (operation === "delete") newSteps = doublyDelete(values, pos);
      else if (operation === "search") newSteps = doublySearch(values, searchVal);
      else if (operation === "reverse") newSteps = doublyReverse(values);
    } else if (llType === "circular") {
      if (operation === "insert") newSteps = circularInsert(values, pos, insVal);
      else if (operation === "delete") newSteps = circularDelete(values, pos);
      else if (operation === "search") newSteps = circularSearch(values, searchVal);
      else if (operation === "reverse") newSteps = circularReverse(values);
    }

    setSteps(newSteps);
    setCurrentStep(0);
    setIsPlaying(false);
  }, [llType, operation, listSize, position, insertValue, searchValue, generateValues]);

  // Generate a random list (random size + random values) and immediately run.
  const handleRandom = useCallback(() => {
    const size = Math.floor(Math.random() * 13) + 4; // 4..16 nodes
    const values = Array.from({ length: size }, () => Math.floor(Math.random() * 100) + 1);
    const override: { values: number[]; position?: number; insertValue?: number; searchValue?: number } = { values };
    setUseCustom(false);
    setListSize(size);
    // For search, target an existing value half the time for a satisfying demo.
    if (operation === "search") {
      const sv = Math.random() < 0.5 ? values[Math.floor(Math.random() * values.length)] : Math.floor(Math.random() * 100) + 1;
      setSearchValue(sv);
      override.searchValue = sv;
    }
    if (operation === "insert") {
      const p = Math.floor(Math.random() * (size + 1));
      const v = Math.floor(Math.random() * 100) + 1;
      setPosition(p);
      setInsertValue(v);
      override.position = p;
      override.insertValue = v;
    }
    if (operation === "delete") {
      const p = Math.floor(Math.random() * size);
      setPosition(p);
      override.position = p;
    }
    runAlgorithm(override);
  }, [operation, runAlgorithm]);

  // Animation loop
  useEffect(() => {
    if (!isPlaying || steps.length === 0) return;

    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        } else {
          setIsPlaying(false);
          return prev;
        }
      });
    }, 800 / speed);

    return () => clearInterval(interval);
  }, [isPlaying, steps.length, speed]);

  // Draw canvas
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !mounted || steps.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const step = steps[currentStep];

    // Background
    ctx.fillStyle = "#f8f9fa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const nodeRadius = 45;
    const nodeSpacing = 100;

    // Draw nodes with pointers
    step.nodes.forEach((node, idx) => {
      // State colors
      const colors: Record<string, string> = {
        default: "#e5e7eb",
        comparing: "#fbbf24",
        visited: "#a78bfa",
        highlight: "#60a5fa",
        found: "#34d399",
        sorted: "#10b981",
      };

      const color = colors[node.state] || colors.default;

      // Draw node circle
      ctx.shadowColor = "rgba(0, 0, 0, 0.2)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = "transparent";
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw value inside node
      ctx.fillStyle = "#1f2937";
      ctx.font = "bold 26px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(node.value), node.x, node.y);

      // Draw pointer labels
      ctx.fillStyle = "#6b7280";
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";

      if (idx === 0) ctx.fillText("HEAD", node.x, node.y - nodeRadius - 8);
      if (idx === step.nodes.length - 1 && llType !== "singly") {
        ctx.fillText("TAIL", node.x, node.y - nodeRadius - 8);
      }
    });

    // Draw arrows between nodes
    for (let i = 0; i < step.nodes.length - 1; i++) {
      const from = step.nodes[i];
      const to = step.nodes[i + 1];

      // Forward arrow (blue)
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(from.x + nodeRadius + 5, from.y);
      ctx.lineTo(to.x - nodeRadius - 5, to.y);
      ctx.stroke();

      // Arrow head
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      ctx.fillStyle = "#3b82f6";
      ctx.beginPath();
      ctx.moveTo(to.x - nodeRadius - 5, to.y);
      ctx.lineTo(to.x - nodeRadius - 12 * Math.cos(angle - Math.PI / 6), to.y - 12 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(to.x - nodeRadius - 12 * Math.cos(angle + Math.PI / 6), to.y - 12 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    }

    // Draw backward arrows for doubly
    if (llType === "doubly") {
      for (let i = step.nodes.length - 1; i > 0; i--) {
        const from = step.nodes[i];
        const to = step.nodes[i - 1];

        ctx.strokeStyle = "#ec4899";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(from.x - nodeRadius - 5, from.y + 15);
        ctx.lineTo(to.x + nodeRadius + 5, to.y + 15);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw circular arrow
    if (llType === "circular" && step.nodes.length > 1) {
      const lastNode = step.nodes[step.nodes.length - 1];
      const firstNode = step.nodes[0];

      // Start just below the tail node, curve underneath, and end just below the head node
      const startX = lastNode.x;
      const startY = lastNode.y + nodeRadius + 4;
      const endX = firstNode.x;
      const endY = firstNode.y + nodeRadius + 4;
      const controlX = (lastNode.x + firstNode.x) / 2;
      const controlY = Math.max(lastNode.y, firstNode.y) + nodeRadius + 90;

      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(controlX, controlY, endX, endY);
      ctx.stroke();

      // Arrow head pointing up into the head node, tangent to the curve
      const angle = Math.atan2(endY - controlY, endX - controlX);
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - 11 * Math.cos(angle - Math.PI / 6), endY - 11 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(endX - 11 * Math.cos(angle + Math.PI / 6), endY - 11 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    }

    // Draw description
    ctx.fillStyle = "rgba(31, 41, 55, 0.08)";
    ctx.fillRect(20, 10, 600, 50);
    ctx.fillStyle = "#1f2937";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(step.description, 30, 18);
    ctx.font = "12px Arial";
    ctx.fillStyle = "#6b7280";
    ctx.fillText(step.detail, 30, 38);

  }, [mounted, steps, currentStep, llType]);

  if (!mounted) return null;

  // Canvas must be wide enough to fit the widest step (positions: startX 70 + i*100, radius 45).
  const maxNodes = steps.reduce((m, s) => Math.max(m, s.nodes.length), 0);
  const canvasWidth = Math.max(1100, 70 + maxNodes * 100 + 60);

  return (
    <div className="space-y-4">
      {/* Configuration */}
      <div className="bg-card border border-border rounded-lg p-4 space-y-4">
        <h3 className="text-sm font-mono font-bold uppercase text-foreground">
          {llType.toUpperCase()} - {operation.toUpperCase()}
        </h3>

        {/* Node Builder */}
        <div className="border-b border-border pb-4">
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setUseCustom(false)}
              className={`px-3 py-1 text-xs font-mono rounded ${
                !useCustom
                  ? "bg-primary text-primary-foreground"
                  : "bg-background border border-border text-foreground"
              }`}
            >
              Random
            </button>
            <button
              onClick={() => setUseCustom(true)}
              className={`px-3 py-1 text-xs font-mono rounded ${
                useCustom
                  ? "bg-primary text-primary-foreground"
                  : "bg-background border border-border text-foreground"
              }`}
            >
              Custom Values
            </button>
          </div>
          {useCustom && (
            <div>
              <label className="text-xs font-mono text-muted-foreground">Nodes (comma-separated)</label>
              <input
                type="text"
                value={customValues}
                onChange={(e) => setCustomValues(e.target.value)}
                placeholder="10,20,30,40,50"
                className="w-full px-2 py-1 bg-background border border-border rounded text-sm font-mono mt-1"
              />
              <div className="text-xs text-muted-foreground mt-1">
                {customValues.split(",").filter(v => v.trim()).length} node(s)
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-mono text-muted-foreground">List Size</label>
            <input
              type="range"
              min="3"
              max="31"
              value={listSize}
              onChange={(e) => setListSize(parseInt(e.target.value))}
              className="w-full"
            />
            <div className="text-xs text-foreground mt-1">{listSize} nodes</div>
          </div>

          {operation === "insert" && (
            <>
              <div>
                <label className="text-xs font-mono text-muted-foreground">Position</label>
                <input
                  type="range"
                  min="0"
                  max={listSize}
                  value={position}
                  onChange={(e) => setPosition(parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="text-xs text-foreground mt-1">Pos: {position}</div>
              </div>
              <div>
                <label className="text-xs font-mono text-muted-foreground">Value to Insert</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={insertValue}
                  onChange={(e) => setInsertValue(parseInt(e.target.value))}
                  className="w-full px-2 py-1 bg-background border border-border rounded text-sm"
                />
              </div>
            </>
          )}

          {operation === "delete" && (
            <div>
              <label className="text-xs font-mono text-muted-foreground">Position to Delete</label>
              <input
                type="range"
                min="0"
                max={Math.max(0, listSize - 1)}
                value={position}
                onChange={(e) => setPosition(parseInt(e.target.value))}
                className="w-full"
              />
              <div className="text-xs text-foreground mt-1">Pos: {position}</div>
            </div>
          )}

          {operation === "search" && (
            <div>
              <label className="text-xs font-mono text-muted-foreground">Search Value</label>
              <input
                type="number"
                min="1"
                max="100"
                value={searchValue}
                onChange={(e) => setSearchValue(parseInt(e.target.value))}
                className="w-full px-2 py-1 bg-background border border-border rounded text-sm"
              />
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => runAlgorithm()}
            className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-mono hover:bg-primary/90"
          >
            Run Algorithm
          </button>
          <button
            onClick={handleRandom}
            className="px-4 py-2 bg-background border border-border text-foreground rounded text-sm font-mono hover:bg-secondary"
            title="Generate a random list"
          >
            Random
          </button>
        </div>
      </div>

      {/* Canvas Visualization */}
      {steps.length > 0 && (
        <>
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={400}
            className="w-full border border-border rounded-lg bg-background"
          />

          {/* Stats and Controls */}
          <div className="space-y-3">
            {/* Stats */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="bg-card border border-border rounded p-2">
                <div className="text-muted-foreground">STEP</div>
                <div className="font-mono font-bold text-primary">{currentStep + 1} / {steps.length}</div>
              </div>
              <div className="bg-card border border-border rounded p-2">
                <div className="text-muted-foreground">COMPARISONS</div>
                <div className="font-mono font-bold">{steps[currentStep]?.comparisons}</div>
              </div>
              <div className="bg-card border border-border rounded p-2">
                <div className="text-muted-foreground">OPERATIONS</div>
                <div className="font-mono font-bold">{steps[currentStep]?.operations}</div>
              </div>
              <div className="bg-card border border-border rounded p-2">
                <div className="text-muted-foreground">SPEED</div>
                <div className="font-mono font-bold">{speed}x</div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setCurrentStep(0); setIsPlaying(false); }}
                className="px-3 py-2 bg-card border border-border rounded hover:bg-background"
                title="Reset"
              >
                ⟲
              </button>
              <button
                onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                className="px-3 py-2 bg-card border border-border rounded hover:bg-background"
                title="Previous"
              >
                ❮
              </button>
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`px-3 py-2 rounded font-bold ${
                  isPlaying
                    ? "bg-red-500 text-white hover:bg-red-600"
                    : "bg-green-500 text-white hover:bg-green-600"
                }`}
                title={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? "⏸" : "▶"}
              </button>
              <button
                onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
                className="px-3 py-2 bg-card border border-border rounded hover:bg-background"
                title="Next"
              >
                ❯
              </button>

              <div className="flex-1" />

              {/* Speed control */}
              <div className="flex items-center gap-1">
                {[0.5, 1, 2, 4, 8].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s)}
                    className={`px-2 py-1 text-xs rounded ${
                      speed === s
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border hover:bg-background"
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
