export function BlockRenderer({ html, className = '' }: { html: string; className?: string }) {
  if (!html || !html.trim()) return null;
  return (
    <div
      className={`prose-vioba ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
