import type { CollectionEntry } from 'astro:content'
import { getCollection } from 'astro:content'

import { absoluteUrl, getMarkdownPath } from '@/lib/markdown'

export type SpeakingTalk = CollectionEntry<'speaking'>['data'] & {
  slug: string
  hasDetail: boolean
}

const hasDetailPage = (entry: CollectionEntry<'speaking'>): boolean =>
  Boolean(entry.data.slidesSlug) || (entry.body?.trim().length ?? 0) > 0

const getSpeakingEntries = () =>
  getCollection('speaking', ({ data }) => !import.meta.env.PROD || !data.draft)

/** Talks that get their own page under /speaking/. */
export const getSpeakingDetailEntries = async () =>
  (await getSpeakingEntries()).filter(hasDetailPage)

export const getSpeakingTalks = async (
  limit?: number
): Promise<SpeakingTalk[]> => {
  const talks = await getSpeakingEntries()

  const sortedTalks = [...talks].sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf()
  )

  const mappedTalks = sortedTalks.map((entry) => ({
    slug: entry.id,
    ...entry.data,
    hasDetail: hasDetailPage(entry),
  }))

  return limit ? mappedTalks.slice(0, limit) : mappedTalks
}

/** Where a talk links to from Markdown: its own .md, else the external link. */
export const getTalkMarkdownUrl = (talk: SpeakingTalk): string | undefined =>
  talk.hasDetail ?
    absoluteUrl(getMarkdownPath(`/speaking/${talk.slug}`))
  : talk.link

// Backwards-compatible alias for existing consumers.
export const getSpeakingData = getSpeakingTalks
