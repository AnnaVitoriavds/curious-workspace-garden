import mark from "@/assets/conecta-mark.png.asset.json";

export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <img
      src={mark.url}
      alt=""
      width={size}
      height={size}
      className="brand-mark"
      style={{ width: size, height: size }}
    />
  );
}
