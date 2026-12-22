import type { APIRoute } from 'astro'

import {
  absoluteUrl,
  getMarkdownPath,
  linkItem,
  markdownResponse,
  renderDocument,
} from '@/lib/markdown'
import { BLOG } from '@/lib/site'
import { getBlogPosts } from '@/utils/blog-helpers'
import { formatDate } from '@/utils/utils'

export const GET: APIRoute = async () => {
  const posts = await getBlogPosts()
  const list = posts.map((post) =>
    linkItem(
      post.data.title,
      absoluteUrl(getMarkdownPath(`/blog/${post.id}`)),
      `${post.data.description} (${formatDate(post.data.date.toDateString())})`
    )
  )

  return markdownResponse(
    renderDocument({
      title: BLOG.TITLE,
      description: BLOG.DESCRIPTION,
      path: '/blog',
      body: `## Posts\n\n${list.join('\n')}`,
    })
  )
}
