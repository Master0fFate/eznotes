"use client";

import { memo } from "react";
import dynamic from "next/dynamic";
import { MarkdownBody, type MarkdownProps } from "./MarkdownBody";

const MathMarkdown = dynamic(() => import("./MathMarkdown"));

export const Markdown = memo(function Markdown(props: MarkdownProps) {
  return /\$[^$]+\$/.test(props.body) ? <MathMarkdown {...props} /> : <MarkdownBody {...props} />;
});
