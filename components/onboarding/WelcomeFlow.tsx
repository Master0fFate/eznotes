"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store/app-store";
import { useNotes } from "@/lib/db/use-notes";

const steps = [
  { 
    title: "Welcome to EzNotes", 
    text: "Let's create your first note together. This will help you get started with the basics.",
    action: "create"
  },
  { 
    title: "Try formatting", 
    text: "Your note has been created with some example content. Feel free to edit it and try different Markdown formatting.",
    action: "format"
  },
  { 
    title: "Ask AI to help", 
    text: "You can use the AI panel to rewrite, summarize, or enhance your notes. Try selecting some text and clicking 'Ask AI'.",
    action: "ai"
  },
  { 
    title: "You're ready!", 
    text: "You've learned the basics. Explore the sidebar to organize notes with tags and favorites. Use Ctrl+K to search quickly.",
    action: "done"
  },
];

export function WelcomeFlow() {
  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(0);
  const [createdNoteId, setCreatedNoteId] = useState<string | null>(null);
  const done = useAppStore((s) => s.settings.onboardingDone);
  const patchSettings = useAppStore((s) => s.patchSettings);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const setActiveNote = useAppStore((s) => s.setActiveNote);
  const { createNote, updateNote } = useNotes();

  useEffect(() => {
    setMounted(true);
  }, []);

  const last = index === steps.length - 1;
  const currentStep = steps[index];

  const handleNext = async () => {
    if (currentStep.action === "create" && !createdNoteId) {
      // Create the welcome note
      const noteId = await createNote("Welcome to EzNotes");
      const welcomeContent = `# Welcome to EzNotes! 🎉

This is your first note. EzNotes is a **local-first, AI-powered** Markdown note-taking app.

## Getting Started

- **Create notes** using the "New note" button or press \`Ctrl+N\`
- **Format text** using Markdown syntax or the floating toolbar
- **Search notes** with \`Ctrl+K\`
- **Use AI** to rewrite, summarize, or enhance your writing

## Markdown Examples

### Text Formatting

You can write **bold**, *italic*, or ~~strikethrough~~ text.

### Lists

- Item 1
- Item 2
  - Nested item

### Code

\`\`\`javascript
function hello() {
  console.log("Hello, EzNotes!");
}
\`\`\`

### Math (KaTeX)

Inline math: $E = mc^2$

Block math:
$$
\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}
$$

---

Happy note-taking! 📝`;
      
      await updateNote(noteId, { body: welcomeContent }, "Create welcome note");
      setCreatedNoteId(noteId);
      setActiveNote(noteId);
    }
    
    if (index < steps.length - 1) {
      setIndex((v) => v + 1);
    } else {
      patchSettings({ onboardingDone: true });
    }
  };

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
        >
          <motion.div 
            className="surface w-full max-w-xl rounded-[32px] p-8 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.2)] relative overflow-hidden bg-bgPrimary/95 backdrop-blur-2xl" 
            initial={{ opacity: 0, y: 15, scale: 0.95 }} 
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
          >
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-accent to-accentSubtle" />
            <h2 className="text-2xl font-bold tracking-tight mb-2">Welcome to EzNotes</h2>
            <p className="text-textSecondary mb-6">Your personal AI-powered knowledge base.</p>
            
            <motion.div 
              key={index}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(e, { offset }) => {
                const swipe = offset.x;
                const swipeThreshold = 50;
                if (swipe < -swipeThreshold) {
                  // Swipe left -> Next
                  handleNext();
                } else if (swipe > swipeThreshold && index > 0) {
                  // Swipe right -> Prev
                  setIndex((v) => v - 1);
                }
              }}
              className="mt-4 rounded-2xl bg-accent/5 border border-accent/10 p-6 touch-pan-y"
            >
              <h3 className="font-semibold text-lg text-accent">{currentStep.title}</h3>
              <p className="mt-2 text-textPrimary leading-relaxed">{currentStep.text}</p>
            </motion.div>

            <div className="mt-8 flex items-center justify-between">
              <div className="flex gap-1.5 shrink-0">
                {steps.map((_, i) => (
                  <button 
                    key={i} 
                    onClick={() => setIndex(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-accent" : "w-1.5 bg-border hover:bg-accent/40"}`} 
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button 
                  className="text-sm font-medium text-textSecondary hover:text-textPrimary transition-colors px-3 py-2 rounded-xl" 
                  onClick={() => patchSettings({ onboardingDone: true })}
                >
                  Skip
                </button>
                {index > 0 && !last && (
                  <button 
                    className="text-sm font-medium text-textSecondary hover:text-textPrimary transition-colors px-3 py-2 rounded-xl" 
                    onClick={() => setIndex((v) => v - 1)}
                  >
                    Previous
                  </button>
                )}
                {!last ? (
                  <button 
                    className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:shadow-md hover:bg-accent/90 transition-all" 
                    onClick={handleNext}
                  >
                    {currentStep.action === "create" ? "Create my first note" : "Next"}
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      className="rounded-xl bg-bgTertiary px-4 py-2.5 text-sm font-medium hover:bg-border/50 transition-colors"
                      onClick={() => {
                        setSettingsOpen(true);
                        patchSettings({ onboardingDone: true });
                      }}
                    >
                      Set up AI
                    </button>
                    <button 
                      className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:shadow-md hover:bg-accent/90 transition-all" 
                      onClick={() => patchSettings({ onboardingDone: true })}
                    >
                      Start writing
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
