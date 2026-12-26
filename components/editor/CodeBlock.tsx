import Prism from "react-syntax-highlighter/dist/esm/prism-async-light";
import theme from "react-syntax-highlighter/dist/esm/styles/prism/vsc-dark-plus";

export default function CodeBlock({ language, value }: { language: string; value: string }) {
  return (
    <Prism language={language} style={theme} PreTag="span"
      customStyle={{ display: "block", margin: 0, padding: 0, background: "transparent" }}>
      {value}
    </Prism>
  );
}
