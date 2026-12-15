"use client";

import React, { useState } from "react";
import { e2p } from "@/utils/replaceNumbers";
import { Upload, Trash2, Image, X } from "lucide-react";
import { v4 as uuidv4 } from "uuid";

interface ImageLink {
  id: string;
  url: string;
}

interface InputListProps {
  imageLinks: ImageLink[];
  setImageLinks: React.Dispatch<React.SetStateAction<ImageLink[]>>;
}

type UploadingState = Record<string, boolean>;

function InputList({ imageLinks, setImageLinks }: InputListProps) {
  const [uploading, setUploading] = useState<UploadingState>({});

  const deleteHandler = (id: string): void => {
    if (imageLinks.length === 1) return;
    setImageLinks((prev) => prev.filter((i) => i.id != id));
  };

  const uploadHandler = async (
    id: string,
    file: File | undefined,
  ): Promise<void> => {
    if (!file) return;

    setUploading((prev) => ({ ...prev, [id]: true }));

    const formData = new FormData();
    formData.append("file", file);
    formData.append(
      "upload_preset",
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "",
    );

    try {
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData },
      );
      const data = await res.json();

      if (data.secure_url) {
        setImageLinks((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, url: data.secure_url } : item,
          ),
        );
      }
    } catch (err) {
      console.error("خطا در آپلود:", err);
    } finally {
      setUploading((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <label className="font-bold text-sky-700 dark:text-sky-500 flex items-center gap-2">
        <Image size={18} />
        تصاویر محصول
        <span className="text-[10px] font-normal text-gray-400 dark:text-gray-300">
          (حداکثر ۶ تصویر)
        </span>
      </label>

      <div className="grid grid-cols-1 gap-3">
        {imageLinks.map((item, index) => (
          <div key={item.id} className="flex min-w-0 items-center gap-2">
            <span className="text-xs text-gray-400 w-5">{e2p(index + 1)}</span>

            {item.url ? (
              <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-xl border border-gray-200 bg-white p-2 dark:border-gray-900 dark:bg-gray-800">
                <img
                  src={item.url}
                  alt=""
                  className="w-12 h-10 object-cover rounded-lg border"
                />
                <span className="min-w-0 flex-1 truncate text-xs text-gray-500 dark:text-gray-400">
                  {item.url.split("/").pop()}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setImageLinks((prev) =>
                      prev.map((i) =>
                        i.id === item.id ? { ...i, url: "" } : i,
                      ),
                    )
                  }
                  className="text-red-400 hover:text-red-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label
                className={`flex-1 flex items-center justify-center gap-2 p-3 border-2 border-dashed rounded-xl cursor-pointer transition-all
                  ${
                    uploading[item.id]
                      ? "border-sky-300 bg-sky-50 dark:bg-sky-900/20"
                      : "border-sky-200 dark:border-sky-600 hover:border-sky-400 bg-sky-50 dark:bg-sky-900/20 hover:bg-sky-100 dark:hover:bg-sky-900/40"
                  }`}
              >
                {uploading[item.id] ? (
                  <span className="text-xs text-sky-600 dark:text-sky-400 flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
                    در حال آپلود...
                  </span>
                ) : (
                  <span className="text-xs text-gray-400 flex items-center gap-2">
                    <Upload size={14} />
                    انتخاب تصویر
                  </span>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading[item.id]}
                  onChange={(e) => uploadHandler(item.id, e.target.files?.[0])}
                />
              </label>
            )}

            <input type="hidden" name="url" value={item.url || ""} />

            {!item.url && (
              <button
                type="button"
                disabled={imageLinks?.length === 1}
                className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50  dark:hover:text-red-200 dark:hover:bg-red-700/50 rounded-lg transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                onClick={() => deleteHandler(item.id)}
              >
                <Trash2 size={20} />
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() =>
          setImageLinks((prev) => [...prev, { id: uuidv4(), url: "" }])
        }
        disabled={imageLinks.length >= 6}
        className="mt-2 py-2 px-4 border-2 border-dashed border-sky-200 dark:border-sky-500 dark:text-sky-500 text-sky-600 rounded-xl dark:bg-gray-800 hover:bg-sky-50 dark:hover:bg-gray-800/70 transition-all text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        + افزودن فیلد تصویر جدید
      </button>
    </div>
  );
}

export default InputList;
