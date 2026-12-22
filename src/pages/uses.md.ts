import type { APIRoute } from 'astro'

import { coffeeData, gitHubData, hardwareData, softwareData } from '@/data/uses'
import { linkItem, markdownResponse, renderDocument } from '@/lib/markdown'
import { USES } from '@/lib/site'

// Same order as the sections on /uses/
const SECTIONS = [
  { heading: 'GitHub', items: gitHubData },
  { heading: 'Coffee', items: coffeeData },
  { heading: 'Software', items: softwareData },
  { heading: 'Hardware', items: hardwareData },
]

export const GET: APIRoute = () => {
  const body = SECTIONS.map(({ heading, items }) => {
    const list = items.map(({ title, link, description }) =>
      linkItem(title, link, description)
    )
    return `## ${heading}\n\n${list.join('\n')}`
  }).join('\n\n')

  return markdownResponse(
    renderDocument({
      title: USES.TITLE,
      description: USES.DESCRIPTION,
      path: '/uses',
      body,
    })
  )
}
