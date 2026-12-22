import type { APIRoute } from 'astro'

import { NOW_ITEMS, PODCAST, PROFILE } from '@/data/home'
import {
  absoluteUrl,
  getMarkdownPath,
  linkItem,
  markdownResponse,
  renderDocument,
} from '@/lib/markdown'
import {
  BLOG,
  CONTACT,
  HOME,
  NUMBER_OF_ENTRIES,
  SITE,
  SPEAKING,
  USES,
} from '@/lib/site'
import { getBlogPosts } from '@/utils/blog-helpers'
import { getSpeakingTalks, getTalkMarkdownUrl } from '@/utils/speaking-helpers'
import { formatDate, formatMonthYear } from '@/utils/utils'

const pageItem = (path: string, page: { TITLE: string; DESCRIPTION: string }) =>
  linkItem(page.TITLE, absoluteUrl(getMarkdownPath(path)), page.DESCRIPTION)

export const GET: APIRoute = async () => {
  const posts = await getBlogPosts(NUMBER_OF_ENTRIES)
  const [talk] = await getSpeakingTalks(1)

  const latestPosts = posts.map((post) =>
    linkItem(
      post.data.title,
      absoluteUrl(getMarkdownPath(`/blog/${post.id}`)),
      `${post.data.description} (${formatDate(post.data.date.toDateString())})`
    )
  )

  let latestTalk: string | undefined
  if (talk) {
    const url = getTalkMarkdownUrl(talk)
    const details = [talk.event, formatMonthYear(talk.date.toDateString())]
      .filter(Boolean)
      .join(' · ')
    const summary = `${talk.description} (${details})`
    latestTalk =
      url ? linkItem(talk.title, url, summary) : `- ${talk.title}: ${summary}`
  }

  const body = [
    `${PROFILE.role} at [${PROFILE.employer.name}](${PROFILE.employer.url})`,
    PROFILE.bio,
    PROFILE.aside,
    '## Now',
    NOW_ITEMS.map(({ label, value }) => `- ${label}: ${value}`).join('\n'),
    '## Latest posts',
    latestPosts.join('\n'),
    latestTalk && `## Latest talk\n\n${latestTalk}`,
    '## Podcast',
    `[${PODCAST.name}](${PODCAST.url}): ${PODCAST.description}`,
    '## More',
    [
      pageItem('/blog', BLOG),
      pageItem('/speaking', SPEAKING),
      pageItem('/uses', USES),
      pageItem('/contact', CONTACT),
    ].join('\n'),
  ]

  return markdownResponse(
    renderDocument({
      title: SITE.NAME,
      description: HOME.DESCRIPTION,
      path: '/',
      body: body.filter(Boolean).join('\n\n'),
    })
  )
}
