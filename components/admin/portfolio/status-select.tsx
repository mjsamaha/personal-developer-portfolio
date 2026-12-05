"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATUS_OPTIONS, type EntryStatus } from "@/components/admin/portfolio/form-utils";
import { StatusBadge } from "@/components/admin/portfolio/status-badge";

type StatusSelectProps = {
  status: EntryStatus;
  // Names the entry so each control is distinguishable to assistive technology.
  label: string;
  onChange: (status: EntryStatus) => void;
  disabled?: boolean;
};

// Shows the current status as its badge and changes it directly from the list.
export function StatusSelect({ status, label, onChange, disabled = false }: StatusSelectProps) {
  return (
    <Select
      value={status}
      onValueChange={(next) => {
        if (next !== null && next !== status) {
          onChange(next as EntryStatus);
        }
      }}
      items={STATUS_OPTIONS}
      disabled={disabled}
    >
      <SelectTrigger className="w-36" aria-label={`Status of ${label}`}>
        <SelectValue>{(value: EntryStatus) => <StatusBadge status={value} />}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {STATUS_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
