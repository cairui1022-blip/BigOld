"""Collect public feed metadata for review against the local BigOld catalogue."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from email.utils import parsedate_to_datetime
import html
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit, urlunsplit
from urllib.request import urlopen
from xml.etree import ElementTree
from zoneinfo import ZoneInfo

# name, feed URL, BigOld platform, person associated with a dedicated feed
FEEDS = [
    ('OpenAI News', 'https://openai.com/news/rss.xml', 'news', None),
    ('Apple Newsroom', 'https://www.apple.com/newsroom/rss-feed.rss', 'news', None),
    ('NVIDIA Blog', 'https://blogs.nvidia.com/feed/', 'news', None),
    ('Google The Keyword', 'https://blog.google/rss/', 'news', None),
    ('Microsoft Blog', 'https://blogs.microsoft.com/feed/', 'news', None),
    ('Meta Newsroom', 'https://about.fb.com/news/feed/', 'news', None),
    ('Lex Fridman Podcast', 'https://lexfridman.com/feed/podcast/', 'podcast', None),
    ('Dwarkesh Podcast', 'https://www.dwarkesh.com/feed', 'podcast', None),
    ('No Priors', 'https://feeds.megaphone.fm/nopriors', 'podcast', None),
    ('Fei-Fei Li', 'https://drfeifei.substack.com/feed', 'news', 'Fei-Fei Li'),
    ('Principled Perspectives', 'https://raydalio.substack.com/feed', 'news', 'Ray Dalio'),
    ('Sam Altman', 'https://blog.samaltman.com/posts.atom', 'news', 'Sam Altman'),
    ('Federal Reserve Speeches', 'https://www.federalreserve.gov/feeds/speeches.xml', 'news', None),
    ('ECB Press', 'https://www.ecb.europa.eu/rss/press.html', 'news', None),
    ('SEC EDGAR · Eli Lilly 8-K', 'https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=59478&type=8-K&owner=exclude&count=20&output=atom', 'filing', 'David Ricks'),
    ('SEC EDGAR · Micron 8-K', 'https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=723125&type=8-K&owner=exclude&count=20&output=atom', 'filing', 'Sanjay Mehrotra'),
    ('Micron Investor Relations', 'https://investors.micron.com/rss/pressrelease.aspx', 'news', 'Sanjay Mehrotra'),
    ('Stanford GSB · View From The Top', 'https://rss.art19.com/stanford-gsb', 'podcast', None),
    ('WEF · Agenda Dialogues', 'https://rss.libsyn.com/shows/490847/destinations/4190921.xml', 'podcast', None),
    ('WEF · Meet The Leader', 'https://feeds.libsyn.com/494933/rss', 'podcast', None),
    ('Oaktree · The Memo by Howard Marks', 'https://rss.art19.com/the-memo-by-howard-marks', 'podcast', 'Howard Marks'),
    (
        'arXiv authors',
        'https://export.arxiv.org/api/query?' + urlencode({
            'search_query': ' OR '.join(f'au:"{name}"' for name in (
                'Kaiming He', 'Fei-Fei Li', 'Wenfeng Liang', 'Ilya Sutskever',
                'Yann LeCun', 'Yoshua Bengio', 'Richard Sutton', 'Geoffrey Hinton', 'Demis Hassabis',
            )),
            'sortBy': 'submittedDate', 'sortOrder': 'descending', 'max_results': 75,
        }),
        'paper',
        None,
    ),
]

# These official portals publish useful source lists without a feed used here.
REVIEW_PORTALS = [
    ('港交所披露易', 'https://www1.hkexnews.hk/search/titlesearch.xhtml?lang=zh', 'filing', '用 03690 查美团，09880 查优必选。'),
    ('巨潮资讯', 'https://www.cninfo.com.cn/new/index', 'filing', '用 300750 查宁德时代，查阅正式公告与投资者关系活动记录。'),
    ('美团投资者关系', 'https://www.meituan.com/investor-relations', 'filing', '打开业绩会录音与公告。'),
    ('礼来投资者关系', 'https://investor.lilly.com/financial-information/quarterly-results', 'filing', '打开各季度管理层引语和电话会。'),
    ('美光投资者关系', 'https://investors.micron.com/financials/quarterly-results/default.aspx', 'filing', '打开业绩、准备稿和监管披露。'),
    ('央视财经 · 云顶对话', 'https://finance.cctv.com/2022/06/27/ARTIq0oHHLh6ebiEVxqTCLRX220626.shtml', 'interview', '从节目索引查公开访谈及官网视频。'),
    ('橡树资本备忘录', 'https://www.oaktreecapital.com/insights/', 'news', '备忘录原文优先，音频作为同场附链。'),
    ('达沃斯官方 YouTube 频道', 'https://www.youtube.com/@wef', 'youtube', '通过主办方完整录像核对发言时间点。'),
    ('央视新闻哔哩哔哩账号', 'https://space.bilibili.com/456664753', 'interview', '核对发布机构、完整版和发言人。'),
    ('X 本人公开账号', 'https://x.com/search', 'x', '按已核对的用户名查原帖。原帖页面受限时可核对公开嵌入内容。'),
    ('LinkedIn 公开文章', 'https://www.linkedin.com/pulse/', 'social', '核对署名及发布日期，评论和转发内容须另验发言人。'),
    ('微博 · 雷军', 'https://weibo.com/leijun', 'social', '优先保存本人原帖。媒体刊载截图时标明截图来源和发帖日期。'),
    ('UCSB 美国总统档案', 'https://www.presidency.ucsb.edu/', 'social', '检索 Truth Social 按日归档的原帖文本和发布时间。'),
]


def canonical_url(value):
    try:
        url = urlsplit(value.strip())
    except ValueError:
        return None
    scheme = 'https' if url.scheme == 'http' and url.hostname == 'arxiv.org' else url.scheme
    if scheme != 'https' or not url.hostname:
        return None
    query = urlencode(sorted((key, val) for key, val in parse_qsl(url.query)
                             if not key.startswith('utm_') and key not in {'fbclid', 'gclid', 'ref_src'}))
    return urlunsplit((scheme, url.netloc.lower(), url.path.rstrip('/') or '/', query, ''))


def source_key(url):
    if not url:
        return None
    parts = urlsplit(url)
    hostname = parts.hostname
    if hostname in {'youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'}:
        video = (dict(parse_qsl(parts.query)).get('v') if parts.path == '/watch'
                 else parts.path.split('/')[-1])
        if video and re.fullmatch(r'[\w-]{11}', video):
            return 'youtube:' + video
    if hostname in {'bilibili.com', 'www.bilibili.com', 'm.bilibili.com'}:
        video = re.search(r'/video/(BV[\w]+|av\d+)', parts.path)
        if video:
            return 'bilibili:' + video[1] + ':' + dict(parse_qsl(parts.query)).get('p', '1')
    if hostname == 'lexfridman.com':
        return url.removesuffix('-transcript')
    if hostname == 'arxiv.org':
        return re.sub(r'v[0-9]+$', '', url)
    if hostname in {'oaktreecapital.com', 'www.oaktreecapital.com'}:
        path = unquote(parts.path).lower().replace('/memo-podcast/', '/memo/')
        return 'oaktree:' + re.sub(r'-?\s*\(audio\)$', '', path)
    return url


def publication_day(raw_date):
    if not raw_date:
        return None
    try:
        return datetime.fromisoformat(raw_date.replace('Z', '+00:00')).date()
    except ValueError:
        try:
            return parsedate_to_datetime(raw_date).date()
        except (ValueError, TypeError, OverflowError):
            return None


def read_feed(spec):
    publisher, endpoint, platform, associated_person = spec
    try:
        response = subprocess.run([
            'curl', '--fail', '--silent', '--show-error', '--location', '--max-redirs', '3',
            '--proto', '=https', '--proto-redir', '=https', '--max-time', '20',
            '--max-filesize', '5000000', '--user-agent',
            'BigOld feed reader (https://github.com/cairui1022-blip/BigOld)', endpoint,
        ], check=True, capture_output=True)
        root = ElementTree.fromstring(response.stdout)
        if root.tag.rsplit('}', 1)[-1] not in {'rss', 'feed', 'RDF'}:
            raise ValueError('Response is not an RSS or Atom feed.')
        entries = root.findall('.//{*}item') + root.findall('{*}entry')
    except (subprocess.CalledProcessError, ElementTree.ParseError, OSError, ValueError) as error:
        message = error.stderr.decode(errors='replace').strip() if isinstance(error, subprocess.CalledProcessError) else str(error)
        return {'publisher': publisher, 'status': 'error', 'detail': message}, []

    candidates = []
    for entry in entries:
        title = entry.findtext('{*}title', '').strip()
        description = entry.findtext('{*}description', '')
        summary = entry.findtext('{*}summary', '')
        media = next((node for node in entry.findall('{*}enclosure') + entry.findall('{*}link')
                      if node.get('type', '').startswith(('audio/', 'video/'))), None)
        media_url = (media.get('url') or media.get('href') or '') if media is not None else ''
        raw_date = entry.findtext('{*}pubDate') or entry.findtext('{*}published')
        if not raw_date and publisher.startswith('SEC EDGAR'):
            filing_date = re.search(r'Filed:\s*(?:</[^>]+>\s*)?(\d{4}-\d{2}-\d{2})', html.unescape(summary))
            raw_date = entry.findtext('.//{*}filing-date') or (filing_date[1] if filing_date else None)
        published = publication_day(raw_date)
        link = entry.findtext('{*}link', '').strip()
        if not link:
            link = next((node.get('href', '') for node in entry.findall('{*}link')
                         if node.get('rel', 'alternate') == 'alternate'), '')
        if publisher.startswith('Oaktree'):
            memo = re.search(r'https://(?:www\.)?oaktreecapital\.com/insights/memo(?:-podcast)?/[\w%()-]+',
                             html.unescape(description))
            if memo:
                link = memo[0]
        source_url = canonical_url(link) or canonical_url(media_url)
        if not title or not published or not source_url:
            continue
        metadata = ' '.join([
            title, description, summary,
            entry.findtext('{*}creator', ''), *(node.text or '' for node in entry.findall('{*}author/{*}name')),
        ])
        searchable = re.sub(r'<[^>]+>', ' ', html.unescape(metadata))
        candidate = {
            'title': title, 'sourceUrl': source_url, 'publishedAt': published.isoformat(),
            'platform': platform, 'publisher': publisher, 'sourceDateVerified': False,
        }
        if canonical_url(media_url):
            candidate.update(mediaUrl=media_url, mediaType=media.get('type'))
        candidates.append((searchable, associated_person, candidate))
    return {'publisher': publisher, 'status': 'ok', 'entries': len(entries)}, candidates


def api(base_url, path):
    with urlopen(base_url.rstrip('/') + path, timeout=15) as response:
        return json.load(response)


def run(args):
    leaders = api(args.api, '/api/leaders')['leaders']
    if args.leader:
        requested = args.leader.casefold()
        leaders = [leader for leader in leaders if requested in
                   {str(leader.get('nameCn') or '').casefold(), leader['name'].casefold()}]
        if not leaders:
            raise SystemExit(f'Unknown leader: {args.leader}')

    matchers = {}
    for leader in leaders:
        aliases = [leader['name'], leader['nameCn']]
        if leader['name'] == 'Liang Wenfeng':
            aliases.append('Wenfeng Liang')
        names = []
        for name in filter(None, aliases):
            for variant in {name, name.replace('·', '').replace('-', ' ')}:
                # 王兴 is a full name and also a prefix of 王兴兴.
                names.append(re.escape(variant) + (r'(?!兴)' if variant == '王兴' else ''))
        matchers[leader['name']] = re.compile(r'(?<![A-Za-z])(?:' + '|'.join(names) + r')(?![A-Za-z])', re.I)

    known = {
        (viewpoint['leader']['name'], source_key(canonical_url(viewpoint['source']['sourceUrl'])))
        for viewpoint in api(args.api, '/api/viewpoints')['viewpoints']
        if viewpoint.get('sourceDateVerified') and viewpoint.get('source')
    }
    today = datetime.now(ZoneInfo('Asia/Shanghai')).date()
    start = today - timedelta(days=args.days - 1)
    candidates = {}
    channels = []
    with ThreadPoolExecutor(max_workers=4) as workers:
        for channel, items in workers.map(read_feed, FEEDS):
            channels.append(channel)
            for metadata, associated_person, candidate in items:
                if not start.isoformat() <= candidate['publishedAt'] <= today.isoformat():
                    continue
                for name, pattern in matchers.items():
                    key = name, source_key(candidate['sourceUrl'])
                    if candidate['publisher'].startswith('Oaktree'):
                        title = candidate['title'].lower().replace("'", '').replace('’', '')
                        slug = re.sub(r'[^a-z0-9]+', '-', title).strip('-')
                        if (name, 'oaktree:/insights/memo/' + slug) in known:
                            continue
                    named = bool(pattern.search(metadata))
                    if key not in known and (associated_person == name or named):
                        candidates.setdefault(key, {
                            'leaderName': name,
                            'reviewReason': 'name_mentioned' if named else 'associated_channel',
                            **candidate,
                        })

    result = {
        'status': 'needs_review',
        'asOf': today.isoformat(),
        'windowStart': start.isoformat(),
        'channels': channels,
        'reviewPortals': [{'publisher': name, 'sourceUrl': url, 'platform': platform, 'instructions': note}
                          for name, url, platform, note in REVIEW_PORTALS],
        'coverage': {'trackedPeople': len(leaders), 'peopleWithCandidates': len({name for name, _ in candidates})},
        'candidates': sorted(candidates.values(), key=lambda row: row['publishedAt'], reverse=True),
    }
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    counts = sum(channel['status'] == 'ok' for channel in channels)
    print(f'{len(candidates)} candidates, {result["coverage"]["peopleWithCandidates"]}/{len(leaders)} people, '
          f'{counts}/{len(channels)} feeds available.')
    if not counts:
        raise SystemExit('All feeds failed. See the output for channel errors.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--api', default='http://127.0.0.1:4387', help='BigOld instance URL')
    parser.add_argument('--out', required=True, type=Path, help='Path for a JSON review file')
    parser.add_argument('--days', type=int, default=730, help='Lookback in calendar days')
    parser.add_argument('--leader', help='Optional exact Chinese or English name')
    arguments = parser.parse_args()
    if arguments.days < 1:
        parser.error('--days must be at least 1')
    run(arguments)
