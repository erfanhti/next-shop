"use client";

import DesktopProductFilters from "@/components/modules/adminPanel/DesktopProductFilters";
import MobileProductFilters from "@/components/modules/adminPanel/MobileProductFilters";
import { useProductFilters } from "@/hooks/useProductFilters";

interface Category {
  name: string;
  _id: string;
  parentId?: string | null;
}

interface FilterSectionProps {
  categoryList: Category[];
}

function FilterSection({ categoryList }: FilterSectionProps) {
  const filters = useProductFilters();

  return (
    <>
      <DesktopProductFilters categoryList={categoryList} filters={filters} />
      <MobileProductFilters categoryList={categoryList} filters={filters} />
    </>
  );
}

export default FilterSection;
