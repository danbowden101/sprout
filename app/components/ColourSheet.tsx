"use client";

import { useState, useRef, useTransition } from "react";
import Image from "next/image";
import { generateSheet } from "@/app/actions/generate";
import type { Sheet } from "@/app/actions/history";

const SUGGESTIONS = [
  "a unicorn in an enchanted forest",
  "a dragon guarding a castle",
  "a mermaid under the sea",
  "a rocket ship flying to the moon",
  "a dinosaur in a jungle",
  "a fairy garden with flowers",
];

export default function ColourSheet({ initialHistory }: { initialHistory: Sheet[] }) {
  const [prompt, setPrompt] = useState("");
  const [copies, setCopies] = useState(1);
  const [result, setResult] = useState<{ imageUrl: string; easterEgg: string } | null>(null);
  const [history, setHistory] = useState<Sheet[]>(initialHistory);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const printAreaRef = useRef<HTMLDivElement>(null);

  function handleGenerate() {
    if (!prompt.trim()) return;
    setError(null);
    startTransition(async () => {
      try {
        const sheet = await generateSheet(prompt.trim(), copies);
        setResult(sheet);
        setHistory((prev) => [
          {
            id: Date.now().toString(),
            prompt: prompt.trim(),
            imageUrl: sheet.imageUrl,
            easterEgg: sheet.easterEgg,
            copies,
            createdAt: new Date().toISOString(),
          },
          ...prev.slice(0, 9),
        ]);
      } catch (e) {
        setError("Something went wrong — please try again!");
        console.error(e);
      }
    });
  }

  function handlePrint() {
    window.print();
  }

  function handleHistoryClick(sheet: Sheet) {
    setResult({ imageUrl: sheet.imageUrl, easterEgg: sheet.easterEgg });
    setPrompt(sheet.prompt);
    setCopies(sheet.copies);
  }

  return (
    <>
      {/* Print area — only visible when printing */}
      <div id="print-area" ref={printAreaRef} className="hidden print:block">
        {result &&
          Array.from({ length: copies }).map((_, i) => (
            <div key={i} className="print-page">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.imageUrl} alt="Colouring sheet" className="w-full h-full object-contain" />
            </div>
          ))}
      </div>

      {/* Main UI — hidden when printing */}
      <div className="print:hidden min-h-screen bg-amber-50 flex flex-col items-center px-4 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-5xl font-bold text-violet-600 tracking-tight">🌱 Sprout</h1>
          <p className="text-gray-500 mt-1 text-lg">What would you like to colour today?</p>
        </div>

        {/* Input card */}
        <div className="w-full max-w-xl bg-white rounded-3xl shadow-md p-6 space-y-5">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleGenerate()}
            placeholder="a dragon flying over a rainbow castle…"
            rows={3}
            className="w-full text-lg rounded-2xl border-2 border-violet-200 focus:border-violet-400 focus:outline-none p-3 resize-none text-gray-800 placeholder-gray-300"
          />

          {/* Suggestions */}
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => setPrompt(s)}
                className="text-xs bg-violet-50 hover:bg-violet-100 text-violet-600 rounded-full px-3 py-1 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Copies */}
          <div className="flex items-center gap-3">
            <span className="text-gray-600 font-medium">Copies:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setCopies(n)}
                className={`w-9 h-9 rounded-full font-bold text-sm transition-colors ${
                  copies === n
                    ? "bg-violet-500 text-white"
                    : "bg-violet-50 text-violet-600 hover:bg-violet-100"
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={isPending || !prompt.trim()}
            className="w-full py-4 rounded-2xl bg-violet-500 hover:bg-violet-600 disabled:bg-violet-200 text-white font-bold text-xl transition-colors"
          >
            {isPending ? "✨ Creating…" : "✨ Create!"}
          </button>

          {error && <p className="text-red-500 text-center text-sm">{error}</p>}
        </div>

        {/* Result */}
        {result && !isPending && (
          <div className="w-full max-w-xl mt-8 space-y-4">
            <div className="bg-white rounded-3xl shadow-md overflow-hidden">
              <div className="relative w-full" style={{ aspectRatio: "210/297" }}>
                <Image
                  src={result.imageUrl}
                  alt="Your colouring sheet"
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            </div>

            {/* Easter egg hint */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-2xl px-5 py-3 text-center">
              <p className="text-yellow-700 text-sm font-medium">
                🔍 Psst… can you find the hidden <span className="font-bold">{result.easterEgg}</span>?
              </p>
            </div>

            {/* Print button */}
            <button
              onClick={handlePrint}
              className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xl transition-colors"
            >
              🖨️ Print {copies > 1 ? `(${copies} copies)` : ""}
            </button>
          </div>
        )}

        {/* Loading state */}
        {isPending && (
          <div className="mt-12 text-center space-y-3">
            <div className="text-5xl animate-bounce">🎨</div>
            <p className="text-violet-500 font-medium text-lg">Drawing your picture…</p>
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <div className="w-full max-w-xl mt-10">
            <h2 className="text-gray-400 font-semibold text-sm uppercase tracking-widest mb-3">Recent sheets</h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {history.map((sheet) => (
                <button
                  key={sheet.id}
                  onClick={() => handleHistoryClick(sheet)}
                  className="flex-none w-20 h-28 rounded-xl overflow-hidden border-2 border-transparent hover:border-violet-400 transition-colors bg-white shadow-sm"
                  title={sheet.prompt}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sheet.imageUrl} alt={sheet.prompt} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
