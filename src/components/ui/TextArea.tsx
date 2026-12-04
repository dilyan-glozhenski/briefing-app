"use client";

import type { TextareaHTMLAttributes } from "react";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export default function TextArea({ className, ...props }: TextAreaProps) {
  return (
    <textarea
      className={className ? `textarea ${className}` : "textarea"}
      {...props}
    />
  );
}
