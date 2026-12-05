"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

type ReorderButtonsProps = {
  // Names the entry so each control is distinguishable to assistive technology.
  label: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (direction: "up" | "down") => void;
  disabled?: boolean;
};

export function ReorderButtons({
  label,
  canMoveUp,
  canMoveDown,
  onMove,
  disabled = false,
}: ReorderButtonsProps) {
  return (
    <div role="group" aria-label={`Reorder ${label}`} className="flex gap-1">
      <Button
        type="button"
        variant="outline"
        className="size-10"
        onClick={() => onMove("up")}
        disabled={disabled || !canMoveUp}
        aria-label={`Move ${label} up`}
      >
        <ArrowUp aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="outline"
        className="size-10"
        onClick={() => onMove("down")}
        disabled={disabled || !canMoveDown}
        aria-label={`Move ${label} down`}
      >
        <ArrowDown aria-hidden="true" />
      </Button>
    </div>
  );
}
