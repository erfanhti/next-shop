import type { Metadata } from "next";

const siteName = "نکست شاپ";

export function createPageMetadata(
  title: string,
  description: string,
): Metadata {
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName,
      locale: "fa_IR",
      type: "website",
      images: [
        {
          url: "../../public/images/image.JPG",
          width: 1200,
          height: 630,
        },
      ],
    },
  };
}
