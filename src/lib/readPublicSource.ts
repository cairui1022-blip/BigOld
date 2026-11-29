import { Resolver } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';
import { load } from 'cheerio';
import { z } from 'zod';
import { MAX_SOURCE_TEXT } from './manualSourceTypes.ts';
import { manualPublicSourceUrl } from './sourceEvidence.ts';

const resolver = new Resolver({ timeout: 2500, tries: 1 });
const blocked = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(network, prefix);

type ReadResult = { redirect: string } | { body: string; mime: string };
const maxBytes = 3 * 1024 * 1024;

async function resolvePublicAddresses(host: string, signal: AbortSignal) {
  const local = await resolver.resolve4(host).catch(() => []);
  if (local.length && !local.some(address => blocked.check(address))) return local;

  // Some networks return synthetic private DNS answers for public websites. Pin a public answer from DoH instead.
  const query = new URL('https://dns.google/resolve');
  query.searchParams.set('name', host);
  query.searchParams.set('type', 'A');
  const reply = await fetch(query, { signal, redirect: 'error' });
  if (!reply.ok) throw new Error('Public DNS unavailable');
  const parsed = z.object({
    Answer: z.array(z.object({ type: z.number(), data: z.string() })).optional(),
  }).parse(await reply.json());
  const addresses = parsed.Answer?.filter(record => record.type === 1 && isIP(record.data) === 4)
    .map(record => record.data) ?? [];
  if (!addresses.length || addresses.some(address => blocked.check(address))) throw new Error('Unsupported public address');
  return addresses;
}

function readAt(url: URL, address: string, signal: AbortSignal): Promise<ReadResult> {
  const transport = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = transport.get(url, {
      family: 4, signal, agent: false, lookup: (_host, _options, callback) => callback(null, address, 4),
      headers: { 'User-Agent': 'BigOld/1.0 (manual source preview)', Accept: 'text/html,text/plain,text/vtt,application/json' },
    }, response => {
      response.once('error', reject);
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.destroy();
        resolve({ redirect: location });
        return;
      }
      const mime = String(response.headers['content-type'] ?? '').toLowerCase();
      if (status !== 200 || !/^(text\/|application\/(json|xhtml\+xml|x-subrip))/.test(mime)
          || Number(response.headers['content-length']) > maxBytes) {
        response.destroy();
        reject(new Error(`Source text unavailable (${status})`));
        return;
      }
      let bytes = 0;
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > maxBytes) {
          response.destroy(new Error('Source text too large'));
          return;
        }
        chunks.push(chunk);
      });
      response.once('end', () => {
        const encoding = mime.match(/charset\s*=\s*["']?([\w-]+)/)?.[1] ?? 'utf-8';
        const data = Buffer.concat(chunks);
        let body: string;
        try {
          body = new TextDecoder(encoding).decode(data);
        } catch {
          body = data.toString('utf8');
        }
        resolve({ body, mime });
      });
    });
    request.once('error', reject);
  });
}

async function getPublicText(input: URL, signal: AbortSignal): Promise<{ body: string; mime: string }> {
  let url = input;
  for (let redirects = 0; redirects < 4; redirects++) {
    if (!manualPublicSourceUrl(url.href)) throw new Error('Unsupported public source');
    const addresses = await resolvePublicAddresses(url.hostname.replace(/\.$/, ''), signal);

    // Pin each validated address so DNS changes cannot move a request onto a private network.
    let result: ReadResult | undefined;
    let lastError: unknown;
    for (const address of addresses.slice(0, 3)) {
      if (signal.aborted) break;
      try {
        result = await readAt(url, address, AbortSignal.any([signal, AbortSignal.timeout(4800)]));
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!result) throw lastError ?? new Error('Source text unavailable');
    if ('body' in result) return result;
    url = new URL(result.redirect, url);
  }
  throw new Error('Too many redirects');
}

export function youtubeVideoId(url: URL) {
  const host = url.hostname.toLowerCase();
  let id: string | null = null;
  if (host === 'youtu.be') id = url.pathname.split('/')[1];
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
    if (url.pathname === '/watch') id = url.searchParams.get('v');
    else id = url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)$/)?.[1] ?? null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

function clock(seconds: number) {
  return new Date(seconds * 1000).toISOString().slice(11, 19);
}

async function youtubeCaptions(html: string, signal: AbortSignal) {
  const match = html.match(/"captionTracks"\s*:\s*(\[.*?\])\s*[,}]/s);
  if (!match) return '';
  try {
    const tracks = JSON.parse(match[1]) as Array<{ baseUrl?: string; languageCode?: string; kind?: string }>;
    const track = tracks.find(item => item.kind !== 'asr') ?? tracks[0];
    if (!track?.baseUrl) return '';
    const captions = new URL(track.baseUrl);
    if (captions.protocol !== 'https:' || captions.hostname !== 'www.youtube.com' || captions.pathname !== '/api/timedtext') return '';
    captions.searchParams.set('fmt', 'json3');
    const { body } = await getPublicText(captions, signal);
    const parsed = z.object({
      events: z.array(z.object({
        tStartMs: z.number().int().nonnegative().max(86_400_000),
        segs: z.array(z.object({ utf8: z.string() })).optional(),
      })),
    }).safeParse(JSON.parse(body));
    return parsed.success ? parsed.data.events.flatMap(event => {
      const text = event.segs?.map(segment => segment.utf8).join('').replace(/\s+/g, ' ').trim();
      return text ? [`[${clock(event.tStartMs / 1000)}] ${text}`] : [];
    }).join('\n') : '';
  } catch {
    return '';
  }
}

export async function readPublicSource(url: URL) {
  const signal = AbortSignal.timeout(12_000);
  const videoId = youtubeVideoId(url);
  const pageUrl = videoId ? new URL(`https://www.youtube.com/watch?v=${videoId}`) : url;
  const { body, mime } = await getPublicText(pageUrl, signal);
  if (!/html/.test(mime)) {
    return { sourceTitle: '', publishedAt: '', author: '', rawText: body.trim().slice(0, MAX_SOURCE_TEXT) };
  }
  const $ = load(body);
  const meta = (key: string) => $(`meta[property="${key}"], meta[name="${key}"], meta[itemprop="${key}"]`).first().attr('content')?.trim() ?? '';
  const sourceTitle = meta('og:title') || $('h1').first().text().trim() || $('title').first().text().trim();
  const dateText = meta('article:published_time') || meta('datePublished') || meta('uploadDate') || meta('date')
    || $('time[datetime][itemprop=datePublished]').first().attr('datetime') || '';
  const publishedAt = z.iso.date().safeParse(dateText.slice(0, 10)).data ?? '';
  const author = meta('author') || $('[rel=author]').first().text().trim();

  if (videoId) {
    return { sourceTitle, publishedAt, author: '', rawText: (await youtubeCaptions(body, signal)).slice(0, MAX_SOURCE_TEXT) };
  }

  const trackSrc = $('track[kind=captions][src], track[kind=subtitles][src]').first().attr('src');
  if (trackSrc) {
    try {
      const captions = await getPublicText(new URL(trackSrc, pageUrl), signal);
      if (/^\s*WEBVTT\b|\d\d:\d\d:\d\d[,.]\d{3}\s+-->/.test(captions.body)) {
        return { sourceTitle, publishedAt, author: '', rawText: captions.body.trim().slice(0, MAX_SOURCE_TEXT) };
      }
    } catch {
      // A page can still provide a readable transcript when the caption track is unavailable.
    }
  }

  $('script, style, noscript, nav, header, footer, aside, form, svg').remove();
  const containers = $('article, [itemprop=articleBody], main, [role=main]').toArray();
  const container = containers.sort((a, b) => $(b).text().length - $(a).text().length)[0];
  const root = container ? $(container) : $('body');
  root.find('br, p, li, blockquote, h2, h3').after('\n');
  const rawText = root.text().split(/\r?\n/).map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  const headerLines = rawText.split('\n', 45);
  const displayedDate = headerLines.find(line =>
    /^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}, \d{4}$/i.test(line));
  const headerDate = displayedDate ? new Date(`${displayedDate} 12:00:00 UTC`) : null;
  const date = publishedAt || (headerDate && !Number.isNaN(headerDate.getTime()) ? headerDate.toISOString().slice(0, 10) : '');
  return { sourceTitle, publishedAt: date, author, rawText: rawText.slice(0, MAX_SOURCE_TEXT) };
}
