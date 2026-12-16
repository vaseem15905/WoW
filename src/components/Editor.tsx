"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Icon, { type IconName } from "./Icon";

type Props = {
  initial: string;
  autoFocus: boolean;
  onChange: (html: string) => void;
};

const TOOLS: { name: IconName; label: string; active: string; run: string }[] = [
  { name: "bold", label: "Bold", active: "bold", run: "toggleBold" },
  { name: "italic", label: "Italic", active: "italic", run: "toggleItalic" },
  { name: "underline", label: "Underline", active: "underline", run: "toggleUnderline" },
  { name: "strike", label: "Strikethrough", active: "strike", run: "toggleStrike" },
  { name: "heading", label: "Heading", active: "heading", run: "toggleHeading" },
  { name: "bullets", label: "Bullet list", active: "bulletList", run: "toggleBulletList" },
  { name: "numbers", label: "Numbered list", active: "orderedList", run: "toggleOrderedList" },
  { name: "quote", label: "Quote", active: "blockquote", run: "toggleBlockquote" },
];

export default function Editor({ initial, autoFocus, onChange }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    autofocus: autoFocus ? "end" : false,
    content: initial,
    extensions: [
      StarterKit.configure({ heading: { levels: [3] }, link: false, code: false, codeBlock: false, horizontalRule: false }),
      Placeholder.configure({ placeholder: "Today what happened is…" }),
    ],
    editorProps: {
      attributes: { class: "rich", role: "textbox", "aria-multiline": "true", "aria-label": "Your words of wisdom" },
    },
    // Nothing but blank lines counts as empty.
    onUpdate: ({ editor }) => onChange(editor.getText().trim() ? editor.getHTML() : ""),
  });

  const active = useEditorState({
    editor,
    selector: ({ editor }) => TOOLS.map((tool) => editor?.isActive(tool.active) ?? false),
  });

  function apply(run: string) {
    if (!editor) return;
    const chain = editor.chain().focus() as unknown as Record<string, (options?: object) => { run: () => void }>;
    chain[run](run === "toggleHeading" ? { level: 3 } : undefined).run();
  }

  return (
    <div className="editor">
      <div className="toolbar" role="toolbar" aria-label="Text style">
        {TOOLS.map((tool, i) => (
          <button
            key={tool.name}
            type="button"
            className={active?.[i] ? "on" : undefined}
            aria-label={tool.label}
            aria-pressed={active?.[i] ?? false}
            title={tool.label}
            // Keeps the phone keyboard open and the text selected.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => apply(tool.run)}
          >
            <Icon name={tool.name} size={18} stroke={2.6} />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
