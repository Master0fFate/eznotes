import dynamic from "next/dynamic";
import { createContext, useContext } from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import remarkGfm from "remark-gfm";

const CodeBlock = dynamic(() => import("./CodeBlock"));
export type MarkdownProps = { body: string; onChange: (before: string, after: string) => void };

type Node = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  value?: string;
  children?: Node[];
  position?: { start: { offset?: number } };
};

function nodeText(node: Node): string {
  return node.value ?? node.children?.map(nodeText).join("") ?? "";
}

// Give generated checkboxes the label and source position of their own list
// item. Interpret only the toolbar's underline markers, never arbitrary HTML.
function editorMarkup() {
  return (tree: Node) => {
    function visit(node: Node) {
      if (!node.children) return;
      if (node.tagName === "li") {
        const first = node.children.find((n) => n.type === "element");
        const input = first?.tagName === "p" ? first.children?.[0] : first;
        if (input?.tagName === "input" && input.properties?.type === "checkbox") {
          input.properties.ariaLabel = nodeText(node).trim().slice(0, 120) || "Task";
          input.properties["data-offset"] = node.position?.start.offset;
        }
      }
      const children: Node[] = [];
      let start = -1;
      for (const child of node.children) {
        visit(child);
        if (child.type === "raw" && child.value === "<u>") start = children.length;
        if (child.type === "raw" && child.value === "</u>" && start >= 0) {
          const content = children.splice(start);
          children.push({ type: "element", tagName: "u", properties: {}, children: content.slice(1) });
          start = -1;
        } else children.push(child);
      }
      node.children = children;
    }
    visit(tree);
  };
}

type Plugins = { remark?: NonNullable<Options["remarkPlugins"]>; rehype?: NonNullable<Options["rehypePlugins"]> };

// Keep component identities stable across saves so toggling a task preserves
// keyboard focus and syntax-highlighted blocks do not remount on each edit.
const TaskContext = createContext<MarkdownProps | null>(null);
const components: Components = {
  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
  input: function Task({ node, checked, "aria-label": label }) {
    const { body, onChange } = useContext(TaskContext)!;
    const offset = Number(node?.properties?.["data-offset"]);
    const match = Number.isFinite(offset) && /^(?:[-+*]|\d+[.)])[ \t]+\[[ xX]\]/.exec(body.slice(offset, offset + 64));
    const position = match ? offset + match[0].length - 2 : -1;
    return <input type="checkbox" checked={Boolean(checked)} aria-label={label || "Task"}
      className="accent-[#767676] opacity-[.34] hover:opacity-100 focus-visible:opacity-100"
      disabled={position < 0} onChange={(e) => {
        const marker = e.target.checked ? "x" : " ";
        onChange(body, body.slice(0, position) + marker + body.slice(position + 1));
      }} />;
  },
  code({ className, children }) {
    const lang = /language-([\w+#-]+)/.exec(className || "")?.[1];
    if (lang) return <CodeBlock language={lang} value={String(children).replace(/\n$/, "")} />;
    return <code className={className}>{children}</code>;
  },
};

export function MarkdownBody({ body, onChange, remark = [], rehype = [] }: MarkdownProps & Plugins) {
  return (
    <TaskContext.Provider value={{ body, onChange }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, ...remark]}
        rehypePlugins={[editorMarkup, ...rehype]}
        components={components}
      >{body}</ReactMarkdown>
    </TaskContext.Provider>
  );
}
