import type { Element, ElementContent, Root as HastRoot } from 'hast'
import { toMdast } from 'hast-util-to-mdast'
import type { List, Nodes, Root, RootContent } from 'mdast'
import { toHast } from 'mdast-util-to-hast'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

type JsxElement = Extract<
  Nodes,
  { type: 'mdxJsxFlowElement' | 'mdxJsxTextElement' }
>
type Expression = Extract<
  Nodes,
  { type: 'mdxFlowExpression' | 'mdxTextExpression' }
>

interface DocumentOptions {
  title: string
  description: string
  path: string
  meta?: Record<string, string | undefined>
  body: string
}

interface ContentEntry {
  body?: string
  filePath?: string
  id: string
}

// MDX wraps multi-line JSX children in a paragraph, which these can't contain
const PHRASING_TAGS = /^(a|span|p|td|th|code|strong|em|h[1-6])$/
const PHRASING_NODES =
  /^(break|delete|emphasis|image|inlineCode|link|strong|text)$/

export function getMarkdownPath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '')
  return `${trimmed || '/index'}.md`
}

export function absoluteUrl(path: string): string {
  return new URL(path, import.meta.env.SITE).href
}

export function renderDocument({
  title,
  description,
  path,
  meta = {},
  body,
}: DocumentOptions): string {
  const url = absoluteUrl(path.replace(/\/*$/, '/'))
  const details = Object.entries({ URL: url, ...meta })
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join('\n')

  const sections = [`# ${title}`, `> ${description}`, details, body.trim()]
  return `${sections.filter(Boolean).join('\n\n')}\n`
}

/** A `- [title](url): note` list item. */
export function linkItem(title: string, url: string, note?: string): string {
  const item = `- [${title.replace(/[[\]]/g, '\\$&')}](${url})`
  return note ? `${item}: ${note}` : item
}

export function markdownResponse(text: string): Response {
  return new Response(text, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}

export function contentToMarkdown(
  entry: ContentEntry,
  pagePath: string
): string {
  const parser = unified().use(remarkParse).use(remarkGfm)
  if (entry.filePath?.endsWith('.mdx')) parser.use(remarkMdx)

  const tree = parser.parse(entry.body ?? '')
  replaceMdx(tree, entry.id)
  resolveUrls(tree, absoluteUrl(pagePath.replace(/\/*$/, '/')))

  return unified()
    .use(remarkGfm)
    .use(remarkStringify, { bullet: '-', fences: true })
    .stringify(tree)
}

function resolveUrls(tree: Root, pageUrl: string): void {
  visit(tree, (node) => {
    if (
      node.type === 'link' ||
      node.type === 'image' ||
      node.type === 'definition'
    ) {
      // Anything with a scheme (https:, mailto:) is left exactly as written
      if (!/^[a-z][a-z\d+.-]*:/i.test(node.url)) {
        node.url = new URL(node.url, pageUrl).href
      }
    }
  })
}

/** Rewrites every MDX-only node in place into plain Markdown nodes. */
function replaceMdx(parent: Extract<Nodes, { children: unknown }>, id: string) {
  parent.children = parent.children.flatMap((node): RootContent[] => {
    switch (node.type) {
      case 'mdxjsEsm':
        return []
      case 'mdxFlowExpression':
      case 'mdxTextExpression': {
        const value = readExpression(node, id)
        return value ? [{ type: 'text', value }] : []
      }
      case 'mdxJsxFlowElement':
      case 'mdxJsxTextElement':
        return convertJsx(node, id)
      default:
        if ('children' in node) replaceMdx(node, id)
        return [node]
    }
  }) as typeof parent.children
}

function convertJsx(node: JsxElement, id: string): RootContent[] {
  if (node.name === 'Polaroids') return polaroidsToList(node, id)

  const root = toMdast({
    type: 'root',
    children: [jsxToHast(node, id)],
  } satisfies HastRoot) as Root
  const isLoosePhrasing =
    node.type === 'mdxJsxFlowElement' &&
    root.children.every((child) => PHRASING_NODES.test(child.type))

  return isLoosePhrasing ?
      [{ type: 'paragraph', children: root.children as [] }]
    : root.children
}

function jsxToHast(node: JsxElement, id: string): Element {
  const tagName = node.name ?? 'div'
  if (!/^[a-z][a-z\d-]*$/.test(tagName)) {
    throw new Error(
      `Markdown export of "${id}": unknown component <${tagName}>`
    )
  }

  const properties: Element['properties'] = {}
  for (const attribute of node.attributes) {
    if (attribute.type !== 'mdxJsxAttribute') {
      throw new Error(`Markdown export of "${id}": spread on <${tagName}>`)
    }
    const { name, value } = attribute
    properties[name] =
      typeof value === 'string' ? value
      : value ? readExpression(value, id)
      : true
  }

  let source = (node.children as Nodes[]).flatMap(unwrapTagParagraph)
  const [first] = source
  if (
    PHRASING_TAGS.test(tagName) &&
    source.length === 1 &&
    first?.type === 'paragraph'
  ) {
    source = first.children
  }

  const children = source.flatMap((child, index): ElementContent[] => {
    const converted = childToHast(child, id)
    // Sibling tags on separate lines have no whitespace between them, so their
    // words would run together once the layout markup is gone
    const previous = source[index - 1]
    const needsSpace = isJsx(child) && previous && isJsx(previous)
    return needsSpace ? [{ type: 'text', value: ' ' }, ...converted] : converted
  })

  return { type: 'element', tagName, properties, children }
}

function isJsx(node: Nodes): node is JsxElement {
  return node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement'
}

// Tags written on one line each (table cells, say) get parsed as one paragraph
// of inline elements, which would merge them into a single block
function unwrapTagParagraph(node: Nodes): Nodes[] {
  if (node.type !== 'paragraph') return [node]
  const tags = node.children.filter(
    (child) => child.type !== 'text' || child.value.trim() !== ''
  )
  return tags.every(isJsx) ? tags : [node]
}

function childToHast(node: Nodes, id: string): ElementContent[] {
  const handleJsx = (_: unknown, jsx: JsxElement) => jsxToHast(jsx, id)
  const handleExpression = (_: unknown, expression: Expression) => ({
    type: 'text' as const,
    value: readExpression(expression, id),
  })

  const result = toHast(node, {
    handlers: {
      mdxJsxFlowElement: handleJsx,
      mdxJsxTextElement: handleJsx,
      mdxFlowExpression: handleExpression,
      mdxTextExpression: handleExpression,
    },
  })
  return (
    result.type === 'root' ?
      result.children
    : [result]) as ElementContent[]
}

/** Only literals (and comments) can be evaluated without running the MDX. */
function readExpression(
  node: { data?: Expression['data'] },
  id: string
): string {
  const statement = node.data?.estree?.body[0]
  if (!statement) return ''

  if (statement.type === 'ExpressionStatement') {
    const { expression } = statement
    if (
      expression.type === 'Literal' &&
      (typeof expression.value === 'string' ||
        typeof expression.value === 'number')
    ) {
      return String(expression.value)
    }
  }
  throw new Error(`Markdown export of "${id}": non-literal {expression}`)
}

/** <Polaroids> is a photo grid; only the captions survive as text. */
function polaroidsToList(node: JsxElement, id: string): RootContent[] {
  const figures = node.children.flatMap((child) =>
    child.type === 'paragraph' ? child.children : [child]
  )

  const captions = figures.map((figure) => {
    const caption =
      (
        isJsx(figure) &&
        figure.name === 'figure' &&
        (figure.children as Nodes[])
          .flatMap(unwrapTagParagraph)
          .every((child) => isJsx(child) && child.name === 'Image')
      ) ?
        figure.attributes.find(
          (attribute) =>
            attribute.type === 'mdxJsxAttribute' &&
            attribute.name === 'data-caption'
        )?.value
      : undefined

    if (typeof caption !== 'string') {
      throw new Error(
        `Markdown export of "${id}": <Polaroids> expects only <figure data-caption="..."><Image /></figure> children`
      )
    }
    return caption
  })

  // The lead-in also keeps this list from running into a preceding one, which
  // would make the stringifier switch bullet characters
  const list: List = {
    type: 'list',
    spread: false,
    children: captions.map((caption) => ({
      type: 'listItem',
      children: [
        {
          type: 'paragraph',
          children: [{ type: 'text', value: caption }],
        },
      ],
    })),
  }

  return [
    { type: 'paragraph', children: [{ type: 'text', value: 'Photos:' }] },
    list,
  ]
}
