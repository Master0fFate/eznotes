import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { MarkdownBody, type MarkdownProps } from "./MarkdownBody";

export default function MathMarkdown(props: MarkdownProps) {
  return <MarkdownBody {...props} remark={[remarkMath]} rehype={[rehypeKatex]} />;
}
