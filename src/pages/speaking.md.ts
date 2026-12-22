import type { APIRoute } from 'astro'

import { linkItem, markdownResponse, renderDocument } from '@/lib/markdown'
import { SPEAKING } from '@/lib/site'
import { getSpeakingTalks, getTalkMarkdownUrl } from '@/utils/speaking-helpers'
import { formatDate } from '@/utils/utils'

export const GET: APIRoute = async () => {
  const talks = await getSpeakingTalks()
  const list = talks.map((talk) => {
    const url = getTalkMarkdownUrl(talk)
    const details = [talk.event, formatDate(talk.date.toDateString())]
      .filter(Boolean)
      .join(', ')
    const summary = `${talk.description} (${details})`

    return url ?
        linkItem(talk.title, url, summary)
      : `- ${talk.title}: ${summary}`
  })

  return markdownResponse(
    renderDocument({
      title: SPEAKING.TITLE,
      description: SPEAKING.DESCRIPTION,
      path: '/speaking',
      body: `## Talks\n\n${list.join('\n')}`,
    })
  )
}
