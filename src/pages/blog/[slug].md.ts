import type { APIRoute, InferGetStaticPropsType } from 'astro'

import {
  contentToMarkdown,
  markdownResponse,
  renderDocument,
} from '@/lib/markdown'
import { getBlogPosts } from '@/utils/blog-helpers'
import { formatDate } from '@/utils/utils'

export async function getStaticPaths() {
  const posts = await getBlogPosts()
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }))
}

type Props = InferGetStaticPropsType<typeof getStaticPaths>

export const GET: APIRoute<Props> = ({ props: { post } }) => {
  const path = `/blog/${post.id}/`

  return markdownResponse(
    renderDocument({
      title: post.data.title,
      description: post.data.description,
      path,
      meta: { Published: formatDate(post.data.date.toDateString()) },
      body: contentToMarkdown(post, path),
    })
  )
}
