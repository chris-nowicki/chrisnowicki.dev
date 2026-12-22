import type { APIRoute, InferGetStaticPropsType } from 'astro'

import {
  absoluteUrl,
  contentToMarkdown,
  linkItem,
  markdownResponse,
  renderDocument,
} from '@/lib/markdown'
import { getSpeakingDetailEntries } from '@/utils/speaking-helpers'
import { getSpeakingResources } from '@/utils/speaking-resources'
import { formatDate } from '@/utils/utils'

export async function getStaticPaths() {
  const talks = await getSpeakingDetailEntries()
  return talks.map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }))
}

type Props = InferGetStaticPropsType<typeof getStaticPaths>

export const GET: APIRoute<Props> = ({ props: { entry } }) => {
  const talk = entry.data
  const path = `/speaking/${entry.id}/`

  const resources = getSpeakingResources(talk).map(({ label, href }) =>
    linkItem(label, absoluteUrl(href))
  )
  const body = [
    resources.length > 0 && `## Resources\n\n${resources.join('\n')}`,
    contentToMarkdown(entry, path),
  ]

  return markdownResponse(
    renderDocument({
      title: talk.title,
      description: talk.description,
      path,
      meta: {
        Event: talk.event,
        Date: formatDate(talk.date.toDateString()),
      },
      body: body.filter(Boolean).join('\n\n'),
    })
  )
}
