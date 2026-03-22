"use client";

import dynamic from "next/dynamic";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
});

interface CodeEditorProps {
  value: string;
  language: string;
  onChange: (next: string) => void;
}

export function CodeEditor({ value, language, onChange }: CodeEditorProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-(--border)">
      <MonacoEditor
        height="300px"
        defaultLanguage={language || "typescript"}
        language={language || "typescript"}
        value={value}
        onChange={(next) => onChange(next ?? "")}
        theme="vs-dark"
        options={{
          fontSize: 14,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
        }}
      />
    </div>
  );
}