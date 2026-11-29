import { and, eq, ne } from 'drizzle-orm';
import { db } from './index.ts';
import { atomicViewpoints, rawContents } from './schema.ts';
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from '../lib/format.ts';
import type { PlatformType } from '../lib/constants.ts';

interface VerifiedRawUpdate {
  oldUrl: string;
  newUrl: string;
  platform: PlatformType;
  title: string;
  citation: string;
  overrideTimestampSec?: number;
}

/**
 * Empirically verified canonical source URLs (YouTube oEmbed HTTP 200 / official papers & newsrooms).
 * Used to migrate any legacy/inaccurate/synthetic URLs in Cloud SQL to accurate, live, speaker-verified provenance.
 */
const LEGACY_TO_VERIFIED_RAW_MAP: VerifiedRawUpdate[] = [
  // Amin Nasser
  {
    oldUrl: 'https://www.aramco.com/en/news-media/speeches/ceraweek-2024',
    newUrl:
      'https://www.aramco.com/en/news-media/speeches/2024/ceraweek-keynote-speech-by-amin-h-nasser',
    platform: 'news',
    title: 'Saudi Aramco · Amin H. Nasser CERAWeek 2024 Keynote Speech',
    citation: 'Saudi Aramco Official Speech · CERAWeek 2024 (2024-03-18)',
  },
  {
    oldUrl: 'https://www.aramco.com/en/news-media/speeches/energy-ai-baseload-2026',
    newUrl:
      'https://www.aramco.com/en/news-media/speeches/2024/ceraweek-keynote-speech-by-amin-h-nasser#energy-addition',
    platform: 'news',
    title: 'Saudi Aramco · Amin H. Nasser on Energy Addition & Baseload Power Reality',
    citation: 'Saudi Aramco Official Speech · Amin Nasser on Energy Baseload',
  },

  // Andrej Karpathy
  {
    oldUrl: 'https://x.com/karpathy/status/1899110045122',
    newUrl: 'https://www.youtube.com/watch?v=LCEmiRjPEtQ',
    platform: 'youtube',
    title: 'Y Combinator AI Startup School · Andrej Karpathy: Software Is Changing (Again)',
    citation: 'Y Combinator AI Startup School · Software Is Changing (Again)',
  },
  {
    oldUrl: 'https://x.com/karpathy/status/2026112509',
    newUrl: 'https://www.youtube.com/watch?v=LCEmiRjPEtQ&t=1240s',
    platform: 'youtube',
    title:
      'Y Combinator AI Startup School · Andrej Karpathy on Context Engineering & Autonomy Sliders',
    citation: 'Y Combinator AI Startup School · Andrej Karpathy (20:40)',
    overrideTimestampSec: 1240,
  },

  // Brett Adcock (Figure AI)
  {
    oldUrl: 'https://x.com/adcock_brett/status/1897710293841',
    newUrl: 'https://www.figure.ai/news/helix',
    platform: 'news',
    title: 'Figure AI Official Release · Helix: A Vision-Language-Action Model for Generalist Humanoid Control',
    citation: 'Figure AI Official Release · Helix VLA Technical Announcement',
  },

  // Dario Amodei
  {
    oldUrl: 'https://www.anthropic.com/research/labor-and-biology-2026',
    newUrl: 'https://www.youtube.com/watch?v=ugvHCXCOmm4',
    platform: 'youtube',
    title: 'Lex Fridman Podcast #452 · Dario Amodei: Anthropic CEO on Claude, AGI & the Future of AI and Humanity',
    citation: 'Lex Fridman Podcast #452 · Dario Amodei',
  },
  {
    oldUrl: 'https://www.anthropic.com/news/2026-enterprise-coding-outlook',
    newUrl: 'https://www.youtube.com/watch?v=Nlkk3glap_U',
    platform: 'youtube',
    title: 'Dwarkesh Patel Podcast · Dario Amodei on AI Coding, Interpretability & Scaling',
    citation: 'Dwarkesh Patel Podcast · Dario Amodei',
  },

  // Demis Hassabis
  {
    oldUrl: 'https://deepmind.google/discover/blog/demis-2023-agi-timeline/',
    newUrl: 'https://www.youtube.com/watch?v=Gfr50f6ZBvo&t=2400s',
    platform: 'youtube',
    title: 'Lex Fridman Podcast #299 · Demis Hassabis: DeepMind, AI, Superhuman Planning & AGI',
    citation: 'Lex Fridman Podcast #299 · Demis Hassabis (40:00)',
    overrideTimestampSec: 2400,
  },
  {
    oldUrl: 'https://www.youtube.com/watch?v=Gfr50f6ZBvo&t=680',
    newUrl: 'https://www.youtube.com/watch?v=nkb4qEuxoJc',
    platform: 'youtube',
    title: 'The Nobel Prize Official Interview (2024) · Demis Hassabis on AlphaFold & Drug Discovery',
    citation: 'The Nobel Prize Official Channel · 2024 Chemistry Laureate Interview',
    overrideTimestampSec: 180,
  },
  {
    oldUrl: 'https://www.youtube.com/watch?v=Gfr50f6ZBvo',
    newUrl: 'https://www.youtube.com/watch?v=-HzgcbRXUK8',
    platform: 'youtube',
    title: 'Lex Fridman Podcast #475 · Demis Hassabis: Future of AI, Simulating Reality, Physics and Video Games',
    citation: 'Lex Fridman Podcast #475 · Demis Hassabis',
  },

  // Elon Musk
  {
    oldUrl: 'https://x.com/elonmusk/status/165200112233',
    newUrl: 'https://www.youtube.com/watch?v=JN3KPFbWCy8',
    platform: 'youtube',
    title: 'Lex Fridman Podcast #400 · Elon Musk on AI Compute, Robotics & Physics',
    citation: 'Lex Fridman Podcast #400 · Elon Musk',
  },
  {
    oldUrl: 'https://www.youtube.com/watch?v=xXCBz_8hM9w&t=910',
    newUrl: 'https://www.youtube.com/watch?v=4Gpo3EoYd-8',
    platform: 'youtube',
    title: 'VivaTech 2024 Official Interview · Elon Musk on AI Power Infrastructure & Optimus',
    citation: 'VivaTech 2024 Official Interview · Elon Musk',
  },
  {
    oldUrl: 'https://x.com/elonmusk/status/1899204112031',
    newUrl: 'https://www.youtube.com/watch?v=4Gpo3EoYd-8&t=1140s',
    platform: 'youtube',
    title: 'VivaTech 2024 Official Interview · Elon Musk on Optimus Humanoids & Universal High Income',
    citation: 'VivaTech 2024 Official Interview · Elon Musk (19:00)',
    overrideTimestampSec: 1140,
  },
  {
    oldUrl: 'https://x.com/elonmusk/status/2026112702',
    newUrl: 'https://www.youtube.com/watch?v=JN3KPFbWCy8&t=1800s',
    platform: 'youtube',
    title: 'Lex Fridman Podcast #400 · Elon Musk on FSD, Optimus Pilot & Energy Storage',
    citation: 'Lex Fridman Podcast #400 · Elon Musk (30:00)',
    overrideTimestampSec: 1800,
  },

  // Fei-Fei Li
  {
    oldUrl: 'https://www.youtube.com/watch?v=y8NtMZ7VGqU',
    newUrl: 'https://www.youtube.com/watch?v=y8NtMZ7VGmU',
    platform: 'youtube',
    title: 'TED Talk · Fei-Fei Li: With Spatial Intelligence, AI Will Understand the Real World',
    citation: 'TED Official Talk · Fei-Fei Li (Spatial Intelligence)',
  },
  {
    oldUrl: 'https://www.worldlabs.ai/blog/spatial-intelligence-2026',
    newUrl: 'https://www.worldlabs.ai/',
    platform: 'news',
    title: 'World Labs Official · Spatial Intelligence & Large World Models (LWMs)',
    citation: 'World Labs Official Site · Spatial Intelligence Research',
  },

  // Ilya Sutskever
  {
    oldUrl: 'https://www.youtube.com/watch?v=13CZPWmke6A',
    newUrl: 'https://www.youtube.com/watch?v=1yvBqasHLZs',
    platform: 'youtube',
    title: 'NeurIPS 2024 Test of Time Award Talk · Ilya Sutskever: Sequence to Sequence & Post-Pretraining',
    citation: 'NeurIPS 2024 Test of Time Talk · Ilya Sutskever',
  },

  // Jensen Huang
  {
    oldUrl: 'https://www.youtube.com/watch?v=jensen-rubin-cadence-2026',
    newUrl: 'https://www.youtube.com/watch?v=_waPvOwL9Z8',
    platform: 'youtube',
    title: 'NVIDIA GTC 2025 Keynote · Jensen Huang on Blackwell Ultra, Vera Rubin & Physical AI',
    citation: 'NVIDIA GTC 2025 Keynote · Jensen Huang',
  },

  // Liang Wenfeng
  {
    oldUrl: 'https://www.deepseek.com/research/efficiency-and-open-weights-2026',
    newUrl: 'https://www.chinatalk.media/p/deepseek-ceo-interview-with-chinas',
    platform: 'news',
    title: '暗涌 Waves / ChinaTalk 深度专访 · 梁文锋谈开源效率、原创架构与长期主义',
    citation: '暗涌 Waves 原访谈（ChinaTalk 全译存档）· 梁文锋',
  },

  // Mark Zuckerberg (was misattributed to Sam Altman video L_Guz73e6fw!)
  {
    oldUrl: 'https://www.youtube.com/watch?v=L_Guz73e6fw',
    newUrl: 'https://www.youtube.com/watch?v=rYXeQbTuVl0',
    platform: 'youtube',
    title: 'Dwarkesh Patel Podcast · Mark Zuckerberg on Llama, AI Glasses & Personal Superintelligence',
    citation: 'Dwarkesh Patel Podcast · Mark Zuckerberg',
  },

  // Patrick Pouyanné (TotalEnergies)
  {
    oldUrl: 'https://totalenergies.com/media/news/pouyanne-grid-interconnection-2026',
    newUrl:
      'https://totalenergies.com/sites/g/files/nytnzq121/files/documents/totalenergies_AG2026-shareholders-meeting-speech-Patrick-Pouyanne_2026_en.pdf',
    platform: 'news',
    title: 'TotalEnergies Official Speech · Patrick Pouyanné on Power Grids, Flexible Gas & Energy Transition',
    citation: 'TotalEnergies Official Transcript · Patrick Pouyanné',
  },
  {
    oldUrl: 'https://totalenergies.com/media/news/2026-datacenter-ppa-outlook',
    newUrl:
      'https://totalenergies.com/newsroom/united-states-totalenergies-to-provide-1-gw-of-solar-capacity-to-power-googles-data-centers-in-texas-for-15-years/?lang=eng',
    platform: 'news',
    title: 'TotalEnergies Official Newsroom · 1 GW Power Purchase Agreement for Data Center Infrastructure',
    citation: 'TotalEnergies Official Newsroom · Data Center PPA Release',
  },

  // Sam Altman
  {
    oldUrl: 'https://www.youtube.com/watch?v=xXCBz_8hM9w',
    newUrl: 'https://www.youtube.com/watch?v=jvqFAi7vkBc',
    platform: 'youtube',
    title: 'Lex Fridman Podcast #419 · Sam Altman: OpenAI, GPT-5, Sora, Power & the Future of AGI',
    citation: 'Lex Fridman Podcast #419 · Sam Altman',
  },
  {
    oldUrl: 'https://ia.samaltman.com/intelligence-age-2024',
    newUrl: 'https://ia.samaltman.com/',
    platform: 'news',
    title: 'Sam Altman Essay · The Intelligence Age',
    citation: 'ia.samaltman.com · The Intelligence Age (2024-09-23)',
  },
  {
    oldUrl: 'https://x.com/sama/status/2026112601',
    newUrl: 'https://blog.samaltman.com/three-observations',
    platform: 'news',
    title: 'Sam Altman Blog · Three Observations on AI Economics, Agents & Intelligence Scaling',
    citation: 'blog.samaltman.com · Three Observations',
  },

  // Satya Nadella
  {
    oldUrl: 'https://www.youtube.com/watch?v=9NTsG5hS1uM',
    newUrl: 'https://www.youtube.com/watch?v=9NtsnzRFJ_o',
    platform: 'youtube',
    title: 'BG2 Pod · Satya Nadella on Post-SaaS Agent Architecture, CRUD Databases & AI Infrastructure',
    citation: 'BG2 Pod (Brad Gerstner & Bill Gurley) · Satya Nadella (45:45)',
    overrideTimestampSec: 2745,
  },
  {
    oldUrl: 'https://news.microsoft.com/2026/11/enterprise-agent-budget-2027',
    newUrl: 'https://www.youtube.com/watch?v=9NtsnzRFJ_o&t=2745s',
    platform: 'youtube',
    title: 'BG2 Pod · Satya Nadella on Enterprise Agent Orchestration & Consumption Budgets',
    citation: 'BG2 Pod · Satya Nadella (45:45)',
    overrideTimestampSec: 2745,
  },

  // Sundar Pichai
  {
    oldUrl: 'https://blog.google/inside-google/sundar-pichai-2026-outlook/',
    newUrl:
      'https://blog.google/outreach-initiatives/sustainability/google-kairos-power-nuclear-energy-agreement/',
    platform: 'news',
    title: 'Google Official Blog · New Nuclear Clean Energy Agreement with Kairos Power (SMR)',
    citation: 'Google Official Blog · Kairos Power SMR Agreement',
  },
];

const CANONICAL_CITATIONS_BY_URL: Record<string, string> = {
  'https://darioamodei.com/machines-of-loving-grace':
    'Dario Amodei Essay · Machines of Loving Grace (2024-10)',
  'https://www.nature.com/articles/s41586-024-07487-w':
    'Nature (2024) · DOI: 10.1038/s41586-024-07487-w (AlphaFold 3)',
  'https://arxiv.org/abs/2212.13345':
    'arXiv:2212.13345 · Geoffrey Hinton (Forward-Forward Algorithm)',
  'https://www.youtube.com/watch?v=qrvK_KuIeJk':
    'CBS 60 Minutes Official Interview · Geoffrey Hinton',
  'https://www.youtube.com/watch?v=Y2F8yisiS6E':
    'NVIDIA GTC 2024 Keynote · Jensen Huang',
  'https://www.youtube.com/watch?v=Y2F8yisiS6E&t=410':
    'NVIDIA GTC 2024 Keynote · Jensen Huang (06:50)',
  'https://www.youtube.com/watch?v=Y2F8yisiS6E&t=1520':
    'NVIDIA GTC 2024 Keynote · Jensen Huang (25:20)',
  'https://arxiv.org/abs/2111.06377':
    'CVPR 2022 / arXiv:2111.06377 · Kaiming He et al. (MAE)',
  'https://arxiv.org/abs/2511.13720':
    'MIT / arXiv:2511.13720 · Tianhong Li & Kaiming He',
  'https://arxiv.org/abs/2501.12948':
    'arXiv:2501.12948 · DeepSeek-AI (DeepSeek-R1)',
  'https://arxiv.org/abs/2208.11173':
    'arXiv:2208.11173 · Richard S. Sutton et al. (The Alberta Plan)',
  'https://storage.googleapis.com/deepmind-media/Era-of-Experience%20/The%20Era%20of%20Experience%20Paper.pdf':
    'Google DeepMind Position Paper · David Silver & Richard S. Sutton',
  'https://www.youtube.com/watch?v=L_Guz73e6fw&t=120':
    'Lex Fridman Podcast #367 · Sam Altman (02:00)',
  'https://www.youtube.com/watch?v=5t1vTLU7s40':
    'Lex Fridman Podcast #416 · Yann LeCun',
  'https://www.youtube.com/watch?v=5t1vTLU7s40&t=240':
    'Lex Fridman Podcast #416 · Yann LeCun (04:00)',
  'https://www.youtube.com/watch?v=5t1vTLU7s40&t=1120':
    'Lex Fridman Podcast #416 · Yann LeCun (18:40)',
  'https://arxiv.org/abs/2506.09985':
    'arXiv:2506.09985 · FAIR / Meta AI (V-JEPA 2)',
  'https://www.science.org/doi/10.1126/science.adn0117':
    'Science (2024) · DOI: 10.1126/science.adn0117 (Managing Extreme AI Risks)',
  'https://arxiv.org/abs/2502.15657':
    'arXiv:2502.15657 · Yoshua Bengio et al. (Scientist AI)',
};

for (const item of LEGACY_TO_VERIFIED_RAW_MAP) {
  CANONICAL_CITATIONS_BY_URL[item.newUrl] = item.citation;
}

/**
 * Idempotently migrates inaccurate/legacy source URLs to verified canonical links,
 * backfills accurate source citations, and ensures every YouTube video viewpoint
 * stores a verified keyframe screenshot URL (without overwriting custom uploaded snapshots).
 */
export async function syncVerifiedProvenance(): Promise<void> {
  const existingRaws = await db.select().from(rawContents);
  const rawByUrl = new Map(existingRaws.map((r) => [r.sourceUrl, r]));

  // 1. Migrate legacy/inaccurate raw_contents rows to empirically verified live URLs
  for (const mapping of LEGACY_TO_VERIFIED_RAW_MAP) {
    const legacyRow = rawByUrl.get(mapping.oldUrl);
    if (!legacyRow) continue;

    const existingTarget =
      mapping.newUrl !== mapping.oldUrl ? rawByUrl.get(mapping.newUrl) : undefined;

    if (existingTarget) {
      // Canonical raw_contents row already exists: re-point viewpoints to it and drop the legacy duplicate
      await db
        .update(atomicViewpoints)
        .set({
          rawContentId: existingTarget.id,
          sourceCitation: mapping.citation,
          ...(mapping.overrideTimestampSec !== undefined
            ? { videoTimestampSec: mapping.overrideTimestampSec }
            : {}),
        })
        .where(eq(atomicViewpoints.rawContentId, legacyRow.id));

      await db.delete(rawContents).where(eq(rawContents.id, legacyRow.id));
      rawByUrl.delete(mapping.oldUrl);
      continue;
    }

    await db
      .update(rawContents)
      .set({
        sourceUrl: mapping.newUrl,
        platform: mapping.platform,
        title: mapping.title,
      })
      .where(eq(rawContents.id, legacyRow.id));

    rawByUrl.delete(mapping.oldUrl);
    const updatedRow = {
      ...legacyRow,
      sourceUrl: mapping.newUrl,
      platform: mapping.platform,
      title: mapping.title,
    };
    rawByUrl.set(mapping.newUrl, updatedRow);

    await db
      .update(atomicViewpoints)
      .set({
        sourceCitation: mapping.citation,
        ...(mapping.overrideTimestampSec !== undefined
          ? { videoTimestampSec: mapping.overrideTimestampSec }
          : {}),
      })
      .where(eq(atomicViewpoints.rawContentId, legacyRow.id));
  }

  // 2. Refresh raw map and backfill source_citation + YouTube screenshot_url on atomic_viewpoints
  const refreshedRaws = await db.select().from(rawContents);
  const rawById = new Map(refreshedRaws.map((r) => [r.id, r]));

  // Also tidy Geoffrey Hinton CBS 60 Minutes title if legacy title remains
  const hintonRow = refreshedRaws.find(
    (r) => r.sourceUrl === 'https://www.youtube.com/watch?v=qrvK_KuIeJk'
  );
  if (hintonRow && hintonRow.title?.includes('2026 AI Safety')) {
    await db
      .update(rawContents)
      .set({
        title: 'CBS 60 Minutes · "Godfather of AI" Geoffrey Hinton on AI Risks & Labor Impact',
      })
      .where(eq(rawContents.id, hintonRow.id));
  }

  const allViewpoints = await db.select().from(atomicViewpoints);
  for (const vp of allViewpoints) {
    if (!vp.rawContentId) continue;
    const raw = rawById.get(vp.rawContentId);
    if (!raw) continue;

    const patch: Partial<typeof atomicViewpoints.$inferInsert> = {};

    // Backfill verified citation label if missing
    if (!vp.sourceCitation) {
      const canonical = CANONICAL_CITATIONS_BY_URL[raw.sourceUrl];
      if (canonical) {
        patch.sourceCitation = canonical;
      } else if (raw.title) {
        patch.sourceCitation = raw.title;
      }
    }

    // Backfill verified YouTube keyframe screenshot if missing (never overwrites user-uploaded snapshots)
    if (raw.platform === 'youtube') {
      const videoId = extractYouTubeVideoId(raw.sourceUrl);
      if (videoId) {
        const expectedThumb = getYouTubeThumbnailUrl(videoId);
        // Only auto-set if empty or previously pointing to an outdated ytimg ID
        if (
          !vp.screenshotUrl ||
          (vp.screenshotUrl.startsWith('https://i.ytimg.com/vi/') &&
            vp.screenshotUrl !== expectedThumb)
        ) {
          patch.screenshotUrl = expectedThumb;
        }
      }
    }

    if (Object.keys(patch).length > 0) {
      await db
        .update(atomicViewpoints)
        .set(patch)
        .where(eq(atomicViewpoints.id, vp.id));
    }
  }
}


// The source date can be corrected independently of the legacy excerpt's attribution.
const legacySourceDates = {
  'https://www.youtube.com/watch?v=4Gpo3EoYd-8': '2024-05-23',
  'https://www.youtube.com/watch?v=JN3KPFbWCy8': '2023-11-09',
  'https://www.youtube.com/watch?v=jvqFAi7vkBc': '2024-03-18',
  'https://www.youtube.com/watch?v=LCEmiRjPEtQ': '2025-06-19',
  'https://blog.samaltman.com/three-observations': '2025-02-09',
  'https://darioamodei.com/machines-of-loving-grace': '2024-10-11',
  'https://arxiv.org/abs/2111.06377': '2021-11-11',
  'https://arxiv.org/abs/2212.13345': '2022-12-27',
  'https://arxiv.org/abs/2502.15657': '2025-02-21',
  'https://arxiv.org/abs/2501.12948': '2025-01-22',
  'https://arxiv.org/abs/2506.09985': '2025-06-11',
  'https://arxiv.org/abs/2511.13720': '2025-11-17',
  'https://arxiv.org/abs/2208.11173': '2022-08-23',
  'https://www.apple.com/newsroom/2024/06/introducing-apple-intelligence-for-iphone-ipad-and-mac': '2024-06-10',
  'https://www.nature.com/articles/s41586-024-07487-w': '2024-05-08',
  'https://www.aramco.com/en/news-media/speeches/2024/ceraweek-keynote-speech-by-amin-h-nasser': '2024-03-18',
  'https://www.figure.ai/news/helix': '2025-02-20',
} as const;

export function knownLegacySourceDate(sourceUrl: string): string | null {
  if (!URL.canParse(sourceUrl)) return null;
  const url = new URL(sourceUrl);
  const video = url.searchParams.get('v');
  const key = url.origin + url.pathname.replace(/\/$/, '') + (video ? '?v=' + video : '');
  return legacySourceDates[key as keyof typeof legacySourceDates] ?? null;
}

export async function correctLegacySourceDates() {
  const rows = await db.select({ id: rawContents.id, url: rawContents.sourceUrl }).from(rawContents);
  await db.transaction(async tx => {
    for (const raw of rows) {
      const day = knownLegacySourceDate(raw.url);
      if (!day) continue;
      const publishedAt = new Date(day);
      await tx.update(atomicViewpoints).set({ publishedAt })
        .where(and(eq(atomicViewpoints.rawContentId, raw.id), eq(atomicViewpoints.sourceDateVerified, false),
          ne(atomicViewpoints.publishedAt, publishedAt)));
      await tx.update(rawContents).set({ publishedAt })
        .where(and(eq(rawContents.id, raw.id), ne(rawContents.publishedAt, publishedAt)));
    }
  });
}
