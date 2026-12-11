import type { Metadata } from 'next'
import { defaultLocale, isLocale, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/getDictionary'
import { buildMetadata } from '@/lib/metadata'
import { Container } from '@/components/ui/container'
import { PageHeader } from '@/components/ui/pageHeader'
import { PolicyBlocks } from '@/components/ui/policyBlocks'
import { youtubeAnchor, youtubeApiCopy } from '@/content/youtubeApi'
import { tiktokAnchor, tiktokApiCopy } from '@/content/tiktokApi'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const loc: Locale = isLocale(locale) ? locale : defaultLocale
  const dict = getDictionary(loc)
  return buildMetadata({
    locale: loc,
    routeKey: 'privacy',
    title: dict.privacyPage.metaTitle,
    description: dict.privacyPage.metaDescription,
  })
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  const locale: Locale = isLocale(raw) ? raw : defaultLocale
  const p = getDictionary(locale).privacyPage
  const yt = youtubeApiCopy[locale]
  const tt = tiktokApiCopy[locale]

  return (
    <>
      <PageHeader title={p.title} subtitle={p.updated} />
      <section>
        <Container className="py-16 sm:py-20">
          <div className="max-w-2xl space-y-10">
            {p.sections.map((s) => (
              <div key={s.heading}>
                <h2 className="text-lg font-semibold">{s.heading}</h2>
                <p className="mt-3 text-[var(--color-ink-2)] text-pretty">{s.body}</p>
              </div>
            ))}
            {/* Linked from the footer « Uses YouTube API Services » line (todo cmwwexn0). */}
            <div id={youtubeAnchor} className="scroll-mt-24">
              <h2 className="text-lg font-semibold">{yt.heading}</h2>
              <div className="mt-3">
                <PolicyBlocks blocks={yt.privacy.map((text) => ({ p: text }))} />
              </div>
            </div>
            {/* Read by TikTok app review for « Khufu Studio » (todo cmxibei3). */}
            <div id={tiktokAnchor} className="scroll-mt-24">
              <h2 className="text-lg font-semibold">{tt.heading}</h2>
              <div className="mt-3">
                <PolicyBlocks blocks={tt.privacy.map((text) => ({ p: text }))} />
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
