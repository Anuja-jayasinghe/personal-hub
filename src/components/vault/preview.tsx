import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function MarkdownPreview({ body }: { body: string }) {
  return (
    <div className="min-h-40 space-y-3 break-words rounded-xl bg-background p-4 text-[15px] [&_a]:text-primary [&_a]:underline [&_h1]:text-xl [&_h2]:text-lg [&_li]:ms-4 [&_ol]:list-decimal [&_pre]:overflow-auto [&_ul]:list-disc">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml disallowedElements={["img"]}>{body || "This note is empty."}</ReactMarkdown>
    </div>
  );
}
