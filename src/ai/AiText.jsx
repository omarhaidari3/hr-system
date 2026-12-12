// Shows an AI answer written in simple Markdown: headings, bold, lists and tables.
// Built by hand (no HTML injection), so text from the AI can never run as code.

function inline(text, keyBase) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    const key = `${keyBase}-${i}`;
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={key} className="font-semibold text-ink-900">{part.slice(2, -2)}</strong>;
    if (/^`[^`]+`$/.test(part)) return <code key={key} className="font-mono text-[0.92em] bg-cream-200 px-1 rounded">{part.slice(1, -1)}</code>;
    return part;
  });
}

const isTableRow = (line) => /^\s*\|.*\|\s*$/.test(line);
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const isNumber = (value) => /^[-+]?[\d,]+(\.\d+)?\s*(%|[A-Z]{3})?$/.test(value);

export default function AiText({ text }) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (isTableRow(line)) {
      const rows = [];
      while (i < lines.length && isTableRow(lines[i])) rows.push(lines[i++]);
      const body = rows.filter((r) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(r)).map(cells);
      const [head, ...rest] = body;
      blocks.push(
        <div key={`t${i}`} className="overflow-x-auto my-2 border border-ink-200 rounded-md bg-cream-50">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="bg-cream-100 border-b border-ink-300">
                {head.map((c, j) => (
                  <th key={j} className="px-3 py-2 font-semibold text-ink-800 whitespace-nowrap">{inline(c, `h${j}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rest.map((row, r) => (
                <tr key={r} className="border-b border-cream-200 last:border-0">
                  {row.map((c, j) => (
                    <td key={j} className={`px-3 py-1.5 ${isNumber(c) ? 'font-mono text-right tabular-nums' : ''}`}>{inline(c, `c${r}-${j}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push(<p key={`h${i}`} className="font-display font-semibold text-ink-900 mt-3 mb-1">{inline(heading[2], `hd${i}`)}</p>);
      i += 1;
      continue;
    }
    if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*•]|\d+[.)])\s+/, ''));
      const List = ordered ? 'ol' : 'ul';
      blocks.push(
        <List key={`l${i}`} className={`${ordered ? 'list-decimal' : 'list-disc'} pl-5 space-y-0.5 my-1.5`}>
          {items.map((item, j) => <li key={j}>{inline(item, `li${i}-${j}`)}</li>)}
        </List>
      );
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !isTableRow(lines[i]) && !/^(#{1,4})\s/.test(lines[i]) && !/^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) para.push(lines[i++]);
    blocks.push(<p key={`p${i}`} className="my-1.5 leading-relaxed">{inline(para.join(' '), `p${i}`)}</p>);
  }
  return <div dir="auto" className="text-[13px] text-ink-700">{blocks}</div>;
}
