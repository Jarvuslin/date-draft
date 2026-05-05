"use client";

import * as React from "react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface DateTimeInputProps {
  date?: Date;
  time: string;
  minDate?: Date;
  onDateChange: (date: Date | undefined) => void;
  onTimeChange: (time: string) => void;
  className?: string;
}

function DateTimeInput({
  date,
  time,
  minDate,
  onDateChange,
  onTimeChange,
  className,
}: DateTimeInputProps) {
  const disabledDays = minDate ? { before: minDate } : undefined;

  return (
    <div className={cn("date-time-input", className)}>
      <div className="flex flex-col gap-1.5">
        <Label className="field-label">Exact date</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "date-time-trigger",
                !date && "text-ink-soft"
              )}
            >
              <CalendarIcon aria-hidden="true" className="h-4 w-4" />
              <span>{date ? format(date, "EEE, MMM d") : "Pick a date"}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="calendar-popover p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={onDateChange}
              disabled={disabledDays}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="specifics-time" className="field-label">
          Exact time
        </Label>
        <div className="date-time-native-shell">
          <Clock aria-hidden="true" className="date-time-native-icon" />
          <Input
            id="specifics-time"
            type="time"
            value={time}
            onChange={(event) => onTimeChange(event.target.value)}
            step="300"
            className="date-time-native-input"
          />
        </div>
      </div>
    </div>
  );
}

export { DateTimeInput };
