import type { LeaderPortraitCredit } from '../types/research.ts';
import { leaderPortraitPhotos } from './leaderPortraitPhotos.ts';
import { FLAGSHIP_AVATAR_URLS } from './seedResearchAndHorizons.ts';

const directory = '/assets/portraits/';
const legacyIllustrations = new Map(Object.entries(FLAGSHIP_AVATAR_URLS));
const illustrations = new Map<string, [slug: string, referenceUrl?: string]>([
  ['Eddie Wu', ['eddie-wu', 'https://www.stcn.com/article/detail/897298.html']],
  ['John Ternus', ['john-ternus', 'https://www.apple.com/newsroom/2026/04/tim-cook-to-become-apple-executive-chairman-john-ternus-to-become-apple-ceo/']],
  ['Kaiming He', ['kaiming-he', 'https://people.csail.mit.edu/kaiming/']],
  ['Larry Page', ['larry-page']],
  ['Liang Wenfeng', ['liang-wenfeng', 'https://news.ifeng.com/c/8gUQh9XHO5q']],
  ['Mark Zuckerberg', ['mark-zuckerberg', 'https://img.idxchannel.com/images/idx/2025/04/30/mark_zuckerberg_meta_com.jpg']],
  ['Olivier Blum', ['olivier-blum', 'https://www.adipec.com/speaker-root-2026/strategic-speakers/olivier-blum/']],
  ['Robin Li', ['robin-li', 'https://finance.sina.com.cn/wm/2026-07-15/doc-inihwrre1244543.shtml']],
  ['Robin Zeng', ['robin-zeng', 'https://img.caixin.com/2024-04-19/171351499443217.jpg']],
  ['Scott Strazik', ['scott-strazik', 'https://www.gevernova.com/company/leadership/scott-strazik']],
  ['Tobias Meyer', ['tobias-meyer', 'https://www.ajot.com/images/uploads/article/DHL_Tobias-Meyer.jpg']],
  ['Wang Chuanfu', ['wang-chuanfu', 'https://www.forbeschina.com/leadership/64845']],
  ['Wang Xing', ['wang-xing', 'https://n.sinaimg.cn/front/213/w2048h1365/20190331/1UHp-huxwryw5650015.jpg']],
  ['Yoshua Bengio', ['yoshua-bengio', 'https://www.obvia.ca/communaute/yoshua-bengio']],
  ['Zhang Yiming', ['zhang-yiming']],
  ['Zhou Jian', ['zhou-jian', 'https://www.sz.gov.cn/en_szgov/news/infocus/szhighqualitydevelopment/toptalk/TK/content/post_11236468.html']],
]);
const illustration: LeaderPortraitCredit = { kind: 'illustration' };

export function resolveLeaderPortrait(name: string, storedUrl: string | null): {
  url: string | null;
  credit: LeaderPortraitCredit | null;
} {
  const url = storedUrl?.replace(/^\/src\/assets\/images\//, directory) ?? null;
  const legacy = legacyIllustrations.get(name);
  if (url === '') return { url: null, credit: null };
  if (url && url !== legacy) return { url, credit: null };

  const photo = leaderPortraitPhotos.get(name);
  if (photo) {
    const { file, author, license, url: sourceUrl } = photo;
    return { url: directory + file, credit: { kind: 'photo', author, license, url: sourceUrl } };
  }

  const recordedIllustration = illustrations.get(name);
  if (recordedIllustration) {
    const [slug, referenceUrl] = recordedIllustration;
    return { url: directory + slug + '-illustration.jpg', credit: { kind: 'illustration', referenceUrl } };
  }

  return legacy ? { url: legacy, credit: illustration } : { url: null, credit: null };
}
