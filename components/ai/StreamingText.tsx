"use client";

import { motion } from "framer-motion";

interface StreamingTextProps {
  text: string;
  loading: boolean;
}

export function StreamingText({ text, loading }: StreamingTextProps) {
  return (
    <div className="whitespace-pre-wrap text-sm leading-7">
      {text}
      {loading && (
        <motion.span 
          className="ml-1.5 inline-block h-3 w-3 rounded-full bg-accent align-middle" 
          aria-hidden 
          animate={{ scale: [1, 0.5, 1], opacity: [1, 0.4, 1] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
    </div>
  );
}
