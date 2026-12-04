"use client";

type ButtonProps = {
  variant: "primary" | "secondary";
  text: string;
  cta: () => void;
};

export default function Button({ variant, text, cta }: ButtonProps) {
  return (
    <button
      type="button"
      className={variant === "primary" ? "btn" : "btn-secondary"}
      onClick={cta}
    >
      {text}
    </button>
  );
}
