import Image from "next/image";

export function ExatasLabMark({ size = 36 }: { size?: number }) {
  return (
    <Image
      src="/brand/exataslab-mark.webp"
      width={size}
      height={size}
      alt=""
      className="shrink-0"
    />
  );
}
