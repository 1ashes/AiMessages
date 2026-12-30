import { Fragment, useState, type ReactNode } from 'react'
import { CheckIcon, CopyIcon } from './Icons'

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g
  let last = 0
  let match: RegExpExecArray | null
  let i = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    const token = match[0]
    const key = `${keyPrefix}-i${i++}`
    if (token.startsWith('`')) {
      nodes.push(<code key={key} className="md-code">{token.slice(1, -1)}</code>)
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('*')) {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>)
    } else {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(token)
      if (linkMatch) {
        nodes.push(
          <a key={key} href={linkMatch[2]} target="_blank" rel="noopener noreferrer">
            {linkMatch[1]}
          </a>,
        )
      }
    }
    last = match.index + token.length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="md-codeblock">
      <div className="md-codeblock-bar">
        <span>{lang || 'code'}</span>
        <button
          type="button"
          className="md-copy-btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code)
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            } catch {
              // ignore
            }
          }}
          aria-label="Copy code"
        >
          {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  )
}

function renderBlocks(text: string): ReactNode[] {
  const parts = text.split(/(```[\w-]*\n[\s\S]*?```)/g)
  const blocks: ReactNode[] = []

  parts.forEach((part, pIdx) => {
    if (part.startsWith('```')) {
      const firstBreak = part.indexOf('\n')
      const lang = part.slice(3, firstBreak).trim()
      const code = part.slice(firstBreak + 1).replace(/\n$/, '').replace(/```$/, '')
      blocks.push(<CodeBlock key={`code-${pIdx}`} code={code} lang={lang} />)
      return
    }

    const lines = part.split('\n')
    let i = 0
    while (i < lines.length) {
      const line = lines[i]
      if (!line.trim()) {
        i++
        continue
      }
      const heading = /^(#{1,4})\s+(.+)$/.exec(line)
      if (heading) {
        blocks.push(<div key={`h-${pIdx}-${i}`} className="md-heading">{inline(heading[2], `h${pIdx}-${i}`)}</div>)
        i++
        continue
      }
      if (/^\s*[-*•]\s+/.test(line)) {
        const items: ReactNode[] = []
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          items.push(<li key={i}>{inline(lines[i].replace(/^\s*[-*•]\s+/, ''), `ul${pIdx}-${i}`)}</li>)
          i++
        }
        blocks.push(<ul key={`ul-${pIdx}-${i}`}>{items}</ul>)
        continue
      }
      if (/^\s*\d+[.)]\s+/.test(line)) {
        const items: ReactNode[] = []
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          items.push(<li key={i}>{inline(lines[i].replace(/^\s*\d+[.)]\s+/, ''), `ol${pIdx}-${i}`)}</li>)
          i++
        }
        blocks.push(<ol key={`ol-${pIdx}-${i}`}>{items}</ol>)
        continue
      }
      if (/^\s*>\s?/.test(line)) {
        const quote: string[] = []
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quote.push(lines[i].replace(/^\s*>\s?/, ''))
          i++
        }
        blocks.push(<blockquote key={`q-${pIdx}-${i}`}>{inline(quote.join(' '), `q${pIdx}-${i}`)}</blockquote>)
        continue
      }
      const para: string[] = []
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,4})\s+/.test(lines[i]) &&
        !/^\s*[-*•]\s+/.test(lines[i]) &&
        !/^\s*\d+[.)]\s+/.test(lines[i]) &&
        !/^\s*>\s?/.test(lines[i])
      ) {
        para.push(lines[i])
        i++
      }
      blocks.push(
        <p key={`p-${pIdx}-${i}`}>
          {para.map((l, li) => (
            <Fragment key={li}>
              {li > 0 && <br />}
              {inline(l, `p${pIdx}-${i}-${li}`)}
            </Fragment>
          ))}
        </p>,
      )
    }
  })
  return blocks
}

export function Markdown({ text }: { text: string }) {
  return <div className="md">{renderBlocks(text)}</div>
}
