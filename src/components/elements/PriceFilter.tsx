"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { sp } from "@/utils/replaceNumbers";
import Slider from "rc-slider";
import "rc-slider/assets/index.css";

interface PriceFilterProps {
  minLimit?: number;
  maxLimit?: number;
  value?: PriceRange;
  onValueChange?: (value: PriceRange) => void;
}

type PriceRange = [number, number];

const PriceFilter = ({
  minLimit = 0,
  maxLimit = 1000000000,
  value,
  onValueChange,
}: PriceFilterProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const currentMin = Number(searchParams.get("minPrice") ?? minLimit);
  const currentMax = Number(searchParams.get("maxPrice")) || maxLimit;

  const [internalRange, setInternalRange] = useState<PriceRange>([currentMin, currentMax]);
  const range = value ?? internalRange;

  useEffect(() => {
    if (!value) setInternalRange([currentMin, currentMax]);
  }, [currentMin, currentMax, value]);

  const handleChange = (value: number | number[]) => {
    if (!Array.isArray(value)) return;

    const nextRange: PriceRange = [value[0], value[1]];
    if (onValueChange) onValueChange(nextRange);
    else setInternalRange(nextRange);
  };

  const handleChangeComplete = (value: number | number[]) => {
    if (onValueChange) {
      if (!Array.isArray(value)) return;
      onValueChange([value[0], value[1]]);
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("minPrice", value[0].toString());
    params.set("maxPrice", value[1].toString());
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex justify-between items-end">
        <label className="text-xs font-bold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
          محدوده قیمت (تومان)
        </label>
        <div className="flex gap-2 text-xs font-bold text-sky-700 dark:text-gray-300 px-2 py-0.5 rounded">
          <span>از</span>
          <span>{sp(range[0])}</span>
          <span>تا</span>
          <span>{sp(range[1])}</span>
        </div>
      </div>

      <div className="relative pt-2 pb-1 px-2">
        <Slider
          range
          min={minLimit}
          max={maxLimit}
          step={1000000}
          value={range}
          onChange={handleChange}
          onChangeComplete={handleChangeComplete}
          trackStyle={[{ backgroundColor: "#0284c7", height: 5 }]}
          railStyle={{ backgroundColor: "#f1f5f9", height: 5 }}
          handleStyle={[
            {
              borderColor: "#0284c7",
              height: 16,
              width: 16,
              marginTop: -6,
              backgroundColor: "#fff",
              boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
              opacity: 1,
            },
            {
              borderColor: "#0284c7",
              height: 16,
              width: 16,
              marginTop: -6,
              backgroundColor: "#fff",
              boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
              opacity: 1,
            },
          ]}
        />
      </div>
    </div>
  );
};

export default PriceFilter;
