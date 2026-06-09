"use client";

import { useState } from "react";

interface TreeEditorProps {
  onRunAlgorithm: (customValues: number[]) => void;
}

export default function TreeEditor({ onRunAlgorithm }: TreeEditorProps) {
  const [values, setValues] = useState("1,2,3,4,5,6,7");

  const parsed = values
    .split(",")
    .map((v) => parseInt(v.trim()))
    .filter((v) => !isNaN(v));

  const handleRun = () => {
    if (parsed.length > 0) onRunAlgorithm(parsed);
  };

  const handleRandom = () => {
    // Random tree of 8–25 nodes with random values.
    const size = Math.floor(Math.random() * 18) + 8;
    const nums = Array.from({ length: size }, () => Math.floor(Math.random() * 99) + 1);
    setValues(nums.join(","));
    onRunAlgorithm(nums);
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4 space-y-3">
      <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
        Tree Configuration
      </span>

      {/* Custom values input */}
      <div className="space-y-2">
        <label className="text-xs font-mono text-muted-foreground block">
          Node values (comma-separated)
        </label>
        <input
          type="text"
          value={values}
          onChange={(e) => setValues(e.target.value)}
          placeholder="1, 2, 3, 4, 5"
          className="w-full px-3 py-2 bg-background border border-border rounded text-sm font-mono"
        />
        <p className="text-xs text-muted-foreground">
          Will create a tree with {parsed.length} node{parsed.length === 1 ? "" : "s"} (supports up to 31)
        </p>
      </div>

      {/* Buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleRun}
          className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-mono hover:bg-primary/90 transition-colors"
        >
          Run Algorithm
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
  );
}
