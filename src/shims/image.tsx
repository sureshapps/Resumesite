import type { ComponentPropsWithoutRef } from "react";

type ImageProps = ComponentPropsWithoutRef<"img"> & {
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  placeholder?: string;
  blurDataURL?: string;
};

/** Stands in for next/image, so OpenSourceUI components work in this Vite project. */
export default function Image({ fill, priority, unoptimized, placeholder, blurDataURL, style, alt, ...props }: ImageProps) {
  void [priority, unoptimized, placeholder, blurDataURL];
  return (
    <img
      alt={alt ?? ""}
      decoding="async"
      style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style}
      {...props}
    />
  );
}
