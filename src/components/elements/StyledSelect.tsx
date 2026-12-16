"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface StyledSelectOption {
  label: string;
  value: string;
}

interface MenuPosition {
  rect: DOMRect;
  top: number;
  maxHeight: number;
}

interface StyledSelectProps {
  id: string;
  value: string;
  options: StyledSelectOption[];
  onChange: (value: string) => void;
  className?: string;
  ariaLabel?: string;
}

function StyledSelect({
  id,
  value,
  options,
  onChange,
  className = "",
  ariaLabel,
}: StyledSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        !rootRef.current?.contains(event.target as Node) &&
        !menuRef.current?.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const updateMenuRect = () => {
      const button = rootRef.current?.querySelector("button");
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const desiredHeight = Math.min(240, options.length * 40 + 12);
      const spaceBelow = window.innerHeight - rect.bottom - 8;
      const spaceAbove = rect.top - 8;
      const openAbove = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
      const availableHeight = openAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(80, Math.min(desiredHeight, availableHeight));

      setMenuPosition({
        rect,
        top: openAbove ? Math.max(8, rect.top - maxHeight - 4) : rect.bottom + 4,
        maxHeight,
      });
    };
    updateMenuRect();
    window.addEventListener("resize", updateMenuRect);
    window.addEventListener("scroll", updateMenuRect, true);
    return () => {
      window.removeEventListener("resize", updateMenuRect);
      window.removeEventListener("scroll", updateMenuRect, true);
    };
  }, [isOpen, options.length]);

  return (
    <div
      ref={rootRef}
      className={`relative min-w-0 ${isOpen ? "z-50" : "z-0"} ${className}`}
      dir="rtl"
    >
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-11 w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3 text-right text-sm font-medium text-gray-800 outline-none transition-colors hover:border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
      >
        <span className={selectedOption ? "text-gray-800 dark:text-gray-100" : "text-gray-600 dark:text-gray-300"}>
          {selectedOption?.label ?? "انتخاب کنید"}
        </span>
        <ChevronDown size={18} className="shrink-0 text-gray-500 dark:text-gray-300" />
      </button>

      {isOpen && menuPosition && typeof document !== "undefined" && createPortal(
        <div
          ref={menuRef}
          className="fixed z-[120] overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl dark:border-gray-600 dark:bg-gray-800"
          style={{
            top: menuPosition.top,
            left: menuPosition.rect.left,
            width: menuPosition.rect.width,
            maxHeight: menuPosition.maxHeight,
          }}
          role="listbox"
          aria-labelledby={id}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`w-full rounded-lg px-3 py-2 text-right text-sm transition-colors hover:bg-sky-50 dark:hover:bg-gray-700 ${option.value === value ? "bg-sky-100 font-semibold text-sky-700 dark:bg-sky-900/50 dark:text-sky-300" : "text-gray-700 dark:text-gray-200"}`}
            >
              {option.label}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

export default StyledSelect;
