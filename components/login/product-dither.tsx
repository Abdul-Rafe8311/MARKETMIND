import { DitherShader } from "@/components/ui/dither-shader";

/** Dark burgundy, burgundy, then blush: the three tones the dots are drawn in. */
const PALETTE = ["#1a0a10", "#7a1f3d", "#f7bdc9"];

/** The dithered product shot, fitted whole so the straw and the price tag both show. */
export function ProductDither({ className }: { className?: string }) {
  return (
    <div className={className}>
      <DitherShader
        src="/login-product.svg"
        gridSize={3}
        colorMode="custom"
        customPalette={PALETTE}
        backgroundColor={PALETTE[0]}
        objectFit="contain"
        brightness={0.2}
        contrast={1.2}
        threshold={0.1}
        className="animate-appear"
      />
    </div>
  );
}
