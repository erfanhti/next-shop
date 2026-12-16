"use client";

import { ChevronDown, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface CategoryComboboxItem {
  _id: string;
  name: string;
  parentId?: string | null;
}

interface CategoryOption extends CategoryComboboxItem {
  level: number;
  path: string;
}

interface MenuPosition {
  rect: DOMRect;
  top: number;
  maxHeight: number;
}

interface CategoryComboboxProps {
  categories: CategoryComboboxItem[];
  name?: string;
  id?: string;
  label?: string;
  value?: string;
  defaultValue?: string;
  emptyLabel?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  className?: string;
}

function flattenCategories(
  categories: CategoryComboboxItem[],
): CategoryOption[] {
  const childrenByParent = new Map<string, CategoryComboboxItem[]>();
  const roots: CategoryComboboxItem[] = [];

  categories.forEach((category) => {
    if (category.parentId) {
      const children = childrenByParent.get(category.parentId) ?? [];
      children.push(category);
      childrenByParent.set(category.parentId, children);
    } else {
      roots.push(category);
    }
  });

  const result: CategoryOption[] = [];
  const visit = (
    category: CategoryComboboxItem,
    level: number,
    parentPath = "",
  ) => {
    const path = parentPath
      ? `${parentPath} / ${category.name}`
      : category.name;
    result.push({ ...category, level, path });
    (childrenByParent.get(category._id) ?? []).forEach((child) =>
      visit(child, level + 1, path),
    );
  };

  roots.forEach((root) => visit(root, 0));
  return result;
}

function CategoryCombobox({
  categories,
  name,
  id = "category",
  label,
  value,
  defaultValue = "",
  emptyLabel = "بدون دسته‌بندی",
  placeholder = "جست‌وجوی دسته‌بندی...",
  onChange,
  className = "",
}: CategoryComboboxProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [internalValue, setInternalValue] = useState(defaultValue);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const options = useMemo(() => flattenCategories(categories), [categories]);

  const isControlled = value !== undefined;
  const selectedValue = isControlled ? value : internalValue;
  const selectedOption = options.find((option) => option._id === selectedValue);
  const filteredOptions = options.filter((option) =>
    option.path
      .toLocaleLowerCase("fa")
      .includes(query.trim().toLocaleLowerCase("fa")),
  );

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
      const desiredHeight = Math.min(320, 52 + (filteredOptions.length + 1) * 40);
      const spaceBelow = window.innerHeight - rect.bottom - 8;
      const spaceAbove = rect.top - 8;
      const openAbove = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
      const availableHeight = openAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(120, Math.min(desiredHeight, availableHeight));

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
  }, [filteredOptions.length, isOpen]);

  const selectCategory = (nextValue: string) => {
    if (!isControlled) setInternalValue(nextValue);
    onChange?.(nextValue);
    setQuery("");
    setIsOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className={`relative flex flex-col gap-1 ${isOpen ? "z-50" : "z-0"} ${className}`}
      dir="rtl"
    >
      {label && (
        <label htmlFor={id} className="text-sm font-medium dark:text-gray-300">
          {label}
        </label>
      )}
      {name && <input type="hidden" name={name} value={selectedValue} />}
      <button
        id={id}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-right text-sm font-medium text-gray-800 outline-none transition-all focus:ring-1 focus:ring-sky-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"

        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span
          className={
            selectedOption
              ? "text-gray-800 dark:text-gray-100"
              : "text-gray-600 dark:text-gray-300"
          }
        >
          {selectedOption?.path ?? emptyLabel}
        </span>
        <span className="text-gray-500 dark:text-gray-300">
          <ChevronDown />
        </span>
      </button>

      {isOpen && menuPosition && typeof document !== "undefined" && createPortal(
        <div
          ref={menuRef}
          className="fixed z-120 w-full rounded-lg border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-600 dark:bg-gray-800"
          style={{
            left: menuPosition.rect.left,
            top: menuPosition.top,
            width: menuPosition.rect.width,
            maxHeight: menuPosition.maxHeight,
          }}
        >
          <div className="relative">
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholder}
              className="mb-2 w-full rounded-md border border-gray-200 bg-gray-50 p-2 text-sm outline-none focus:border-sky-500 dark:border-gray-600 dark:bg-gray-700! dark:text-white"
            />
            {query && (
              <X
                onClick={() => setQuery("")}
                size={18}
                className="absolute left-2 top-4 text-gray-500 dark:text-gray-300 cursor-pointer"
              />
            )}
          </div>
          <div className="max-h-60 overflow-y-auto" role="listbox">
            <button
              type="button"
              onClick={() => selectCategory("")}
              className="w-full rounded-md p-2 text-right text-sm text-gray-500 hover:bg-sky-50 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              {emptyLabel}
            </button>
            {filteredOptions.map((option) => (
              <button
                key={option._id}
                type="button"
                onClick={() => selectCategory(option._id)}
                className={`block w-full rounded-md p-2 text-right text-sm hover:bg-sky-50 dark:hover:bg-gray-700 ${selectedValue === option._id ? "bg-sky-100 font-bold text-sky-700 dark:bg-sky-900/50 dark:text-sky-300" : "text-gray-700 dark:text-gray-200"}`}
              >
                <span className="text-gray-400">
                  {"— ".repeat(option.level)}
                </span>
                {option.name}
                {query && (
                  <span className="mr-2 text-xs text-gray-400">
                    ({option.path})
                  </span>
                )}
              </button>
            ))}
            {filteredOptions.length === 0 && (
              <p className="p-3 text-center text-sm text-gray-400">
                دسته‌بندی‌ای پیدا نشد
              </p>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

export default CategoryCombobox;
