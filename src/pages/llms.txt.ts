import type { APIRoute } from 'astro'

import { PROFILE } from '@/data/home'
import { absoluteUrl, getMarkdownPath, linkItem } from '@/lib/markdown'
import { HOME, SITE, socialLinks } from '@/lib/site'
import { getBlogPosts } from '@/utils/blog-helpers'
import { getSpeakingTalks, getTalkMarkdownUrl } from '@/utils/speaking-helpers'

const PAGES = [
  {
    title: 'Home',
    path: '/',
    note: 'Portfolio homepage with current focus, latest posts, latest talk, and podcast',
  },
  {
    title: 'Blog',
    path: '/blog',
    note: 'Articles on life, tech, and productivity',
  },
  {
    title: 'Speaking',
    path: '/speaking',
    note: 'Upcoming and past speaking engagements',
  },
  {
    title: 'Uses',
    path: '/uses',
    note: 'Software, hardware, and peripherals I use daily',
  },
  { title: 'Contact', path: '/contact', note: 'Get in touch' },
]

const markdownUrl = (path: string) => absoluteUrl(getMarkdownPath(path))

export const GET: APIRoute = async () => {
  const posts = await getBlogPosts()
  const talks = await getSpeakingTalks()

  const sections = [
    `# ${SITE.NAME}`,
    `> ${HOME.DESCRIPTION} Personal portfolio and blog covering tech tutorials, career insights, and productivity tips.`,
    '## About',
    `${SITE.NAME} is a ${PROFILE.role} at ${PROFILE.employer.name} who writes about web development, developer tools, and career growth in tech.`,
    'Every page on this site has a Markdown version at the same path with `.md` appended (the home page is `/index.md`).',
    '## Pages',
    PAGES.map(({ title, path, note }) =>
      linkItem(title, markdownUrl(path), note)
    ).join('\n'),
    '## Blog Posts',
    posts
      .map((post) =>
        linkItem(
          post.data.title,
          markdownUrl(`/blog/${post.id}`),
          post.data.description
        )
      )
      .join('\n'),
    '## Speaking',
    talks
      .map((talk) => {
        const url = getTalkMarkdownUrl(talk)
        return url ?
            linkItem(talk.title, url, talk.description)
          : `- ${talk.title}: ${talk.description}`
      })
      .join('\n'),
    '## Contact',
    [
      `- Email: ${SITE.EMAIL}`,
      ...socialLinks.map(({ name, url }) => `- ${name}: ${url}`),
    ].join('\n'),
  ]

  return new Response(`${sections.join('\n\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
