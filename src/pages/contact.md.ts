import type { APIRoute } from 'astro'

import { markdownResponse, renderDocument } from '@/lib/markdown'
import { CONTACT, SITE, socialLinks } from '@/lib/site'

export const GET: APIRoute = () => {
  const body = [
    `If you want to get in touch with me about something or just to say hi 👋, reach out on social media, schedule a virtual coffee chat or send me an email at [${SITE.EMAIL}](mailto:${SITE.EMAIL}).`,
    socialLinks.map(({ name, url }) => `- ${name}: ${url}`).join('\n'),
  ]

  return markdownResponse(
    renderDocument({
      title: CONTACT.TITLE,
      description: CONTACT.DESCRIPTION,
      path: '/contact',
      body: body.join('\n\n'),
    })
  )
}
