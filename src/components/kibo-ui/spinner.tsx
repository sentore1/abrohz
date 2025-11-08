export interface SpinnerProps {
  className?: string;
  size?: number;
  variant?: "default" | "throbber" | "pinwheel" | "circle-filled" | "ellipsis" | "ring" | "bars" | "infinite";
}

export const Spinner = ({ className = "", size = 24, variant = "default" }: SpinnerProps) => {
  const variants = {
    default: "animate-spin rounded-full border-2 border-current border-t-transparent",
    throbber: "animate-pulse rounded-full bg-current",
    pinwheel: "animate-spin rounded-full border-4 border-current border-l-transparent border-r-transparent",
    "circle-filled": "animate-spin rounded-full bg-gradient-to-r from-current to-transparent",
    ellipsis: "animate-bounce rounded-full bg-current",
    ring: "animate-spin rounded-full border-2 border-current border-b-transparent",
    bars: "animate-pulse bg-current",
    infinite: "animate-spin rounded-full border-2 border-dashed border-current"
  };

  return (
    <div
      className={`${variants[variant]} ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

export type { SpinnerProps };