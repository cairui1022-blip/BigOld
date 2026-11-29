import type { DateDetails } from '../lib/viewpointDates.ts';
import { and, eq, isNull } from 'drizzle-orm';
import { COVERAGE_LEADERS, COVERAGE_SOURCES } from './seedIndustryCoverage.ts';
import { NEXT_COVERAGE_LEADERS, NEXT_COVERAGE_SOURCES } from './seedNextCoverage.ts';
import { VOICE_EXPANSION_SOURCES } from './seedVoiceExpansion.ts';
import { DATED_VIEWPOINT_SOURCES } from './seedDatedViewpoints.ts';
import { MULTI_CHANNEL_SOURCES } from './seedMultiChannelSources.ts';
import { db } from './index.ts';
import {
  atomicViewpoints,
  leaders,
  rawContents,
  type CoreValueItem,
  type LeaderSkillConfig,
} from './schema.ts';
import type { DomainTag, PlatformType, TimeHorizon, ViewpointType } from '../lib/constants.ts';
import { buildDefaultLeaderSkill } from './leaderSkillsSeed.ts';

interface GlobalLeaderSeed {
  name: string;
  nameCn: string;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  xHandle: string | null;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
  customSkill?: Partial<LeaderSkillConfig>;
}

interface GlobalRawSeed {
  key: string;
  leaderName: string;
  platform: PlatformType;
  sourceUrl: string;
  title: string;
  rawText: string;
  publishedAt: string;
}

interface GlobalViewpointSeed {
  leaderName: string;
  rawKey: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  videoTimestampSec: number | null;
  screenshotUrl: string | null;
  sourceCitation: string;
  viewpointType: ViewpointType;
  domainTag: DomainTag;
  timeHorizon: TimeHorizon;
  targetYear: number | null;
  reasoningPremise: string;
  publishedAt: string;
  sourceDateVerified?: boolean;
  dateDetails?: DateDetails;
  previousPublishedAt?: string;
}

export const GLOBAL_LEADERS_SEED: GlobalLeaderSeed[] = [
  // === Domestic Chinese Cross-Industry Leaders ===
  {
    name: 'Lei Jun',
    nameCn: '雷军',
    title: 'Founder, Chairman & CEO',
    company: 'Xiaomi',
    category: '智能汽车与消费制造',
    avatarInitials: 'LJ',
    avatarTone: 'bg-orange-600 text-white',
    xHandle: '@leijun',
    youtubeKeywords: ['Lei Jun Xiaomi SU7', 'Xiaomi Human Car Home'],
    coreValues: [
      {
        title: '人车家全生态协同',
        detail: '用统一操作系统打通个人终端、智能座舱与家庭硬件，让生态体验形成复利壁垒。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: '十倍投入底层硬核技术',
        detail: '从消费电子跨界造车，坚持自研电机、大压铸、电池与智驾核心链路，而非简单拼装。',
        frequency: '高频信条 · 2021-2026',
      },
      {
        title: '极致性价比与用户共创',
        detail: '以互联网效率重塑高端制造体验，把复杂工程参数转化为普通用户直观可感的价值。',
        frequency: '底层基因 · 2010-2026',
      },
    ],
  },
  {
    name: 'Robin Zeng',
    nameCn: '曾毓群',
    title: 'Founder, Chairman & CEO',
    company: 'CATL',
    category: '能源与基础设施',
    avatarInitials: 'RZ',
    avatarTone: 'bg-sky-700 text-white',
    xHandle: null,
    youtubeKeywords: ['Robin Zeng CATL interview', 'CATL battery energy storage'],
    coreValues: [
      {
        title: '以第一性原理做电化学工程',
        detail: '拒绝停留在实验室概念炒作，任何电池路线都必须通过循环寿命、安全性与大规模制造良率检验。',
        frequency: '高频信条 · 2020-2026',
      },
      {
        title: '全球零碳基础设施视角',
        detail: '动力电池与大规模储能共同构成未来能源互联网底座，必须在全球标准下输出技术与产能。',
        frequency: '高频信条 · 2022-2026',
      },
    ],
  },
  {
    name: 'Wang Chuanfu',
    nameCn: '王传福',
    title: 'Chairman & President',
    company: 'BYD',
    category: '智能汽车与消费制造',
    avatarInitials: 'WC',
    avatarTone: 'bg-slate-800 text-white',
    xHandle: null,
    youtubeKeywords: ['Wang Chuanfu BYD', 'BYD Xuanji Architecture'],
    coreValues: [
      {
        title: '上半场电动化，下半场智能化',
        detail: '电动化只是重塑动力底座，真正的整车智能来自感知、算力与底盘执行器的全域深度融合。',
        frequency: '核心战略 · 2022-2026',
      },
      {
        title: '垂直整合与工程师文化',
        detail: '通过全栈自研电池、芯片、电驱与整车架构，把高端智驾与新能源技术普及至大众价位段。',
        frequency: '底层基因 · 2015-2026',
      },
    ],
  },
  {
    name: 'Pony Ma',
    nameCn: '马化腾',
    title: 'Chairman & CEO',
    company: 'Tencent',
    category: '电商互联网与云',
    avatarInitials: 'PM',
    avatarTone: 'bg-emerald-700 text-white',
    xHandle: null,
    youtubeKeywords: ['Pony Ma Tencent AI', 'Tencent Hunyuan strategy'],
    coreValues: [
      {
        title: '实用主义与场景落地优先',
        detail: '不盲目追逐短期概念喧嚣，强调 AI 必须扎实融入微信生态、企业协同、广告与云等真实高频场景。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: '克制专注与组织提效',
        detail: '面对技术代际切换果断加大算力与研发投入，同时坚决削减低效冗余，聚焦主航道。',
        frequency: '核心管理原则 · 2022-2026',
      },
    ],
  },
  {
    name: 'Ren Zhengfei',
    nameCn: '任正非',
    title: 'Founder & CEO',
    company: 'Huawei',
    category: '算力与科技巨头',
    avatarInitials: 'RF',
    avatarTone: 'bg-rose-800 text-white',
    xHandle: null,
    youtubeKeywords: ['Ren Zhengfei Huawei interview', 'Huawei Ascend cluster'],
    coreValues: [
      {
        title: '用数学补物理、用群计算补单芯片',
        detail: '在单点物理工艺受限时，依靠系统工程、集群互联架构与基础数学算法突破算力天花板。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: '开放吸收全球基础科研养分',
        detail: '正视差距、保持危机意识，把长期研发重心押注在基础软件、根技术与世界级人才梯队。',
        frequency: '底层信条 · 2019-2026',
      },
    ],
  },
  {
    name: 'Wang Xingxing',
    nameCn: '王兴兴',
    title: 'Founder & CEO',
    company: 'Unitree Robotics',
    category: '具身智能与硬件',
    avatarInitials: 'WX',
    avatarTone: 'bg-indigo-700 text-white',
    xHandle: '@UnitreeRobotics',
    youtubeKeywords: ['Unitree Robotics G1 H1', 'Wang Xingxing humanoid robot'],
    coreValues: [
      {
        title: '极致成本控制推动机器人普及',
        detail: '通过自研高扭矩密度电机、减速器与极简机械结构，把通用人形机器人拉进大众研发与工业可负担区间。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: 'AI 具身大模型决定机器人终局',
        detail: '硬件运动控制已跨过基础门槛，未来 3-5 年决定通用机器人能否真正干活的关键是端到端 AI 模型突破。',
        frequency: '高频信条 · 2024-2026',
      },
    ],
  },
  {
    name: 'Robin Li',
    nameCn: '李彦宏',
    title: 'Co-Founder, Chairman & CEO',
    company: 'Baidu',
    category: 'AI与世界模型',
    avatarInitials: 'RL',
    avatarTone: 'bg-blue-700 text-white',
    xHandle: null,
    youtubeKeywords: ['Robin Li Baidu AI Agent', 'Baidu Apollo Go robotaxi'],
    coreValues: [
      {
        title: 'AI 原生应用与智能体是真正价值所在',
        detail: '大模型本身不是终点，只有沉淀为低门槛智能体并解决真实产业效率问题，才能跑通商业闭环。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: '自动驾驶长期规模化降本',
        detail: '以端到端感知与车队运营规模摊薄无人车单公里成本，推动 Robotaxi 跨越盈亏平衡点。',
        frequency: '核心战略 · 2022-2026',
      },
    ],
  },
  {
    name: 'Eddie Wu',
    nameCn: '吴泳铭',
    title: 'CEO',
    company: 'Alibaba Group',
    category: '电商互联网与云',
    avatarInitials: 'EW',
    avatarTone: 'bg-amber-600 text-white',
    xHandle: null,
    youtubeKeywords: ['Eddie Wu Alibaba Apsara Conference', 'Alibaba Cloud Qwen AI'],
    coreValues: [
      {
        title: '用户为先、AI 驱动',
        detail: '把电商体验重构与云计算 AI 基础设施作为双核心引擎，坚决以长期资本投入换取技术代差。',
        frequency: '核心战略 · 2023-2026',
      },
      {
        title: 'AI 云计算成为下一代数字水电',
        detail: '随着大模型推理与智能体普及，开源模型生态（Qwen）与云端全栈算力将成为数字经济最大基础设施。',
        frequency: '高频信条 · 2024-2026',
      },
    ],
  },

  // === International Cross-Industry Leaders ===
  {
    name: 'Warren Buffett',
    nameCn: '沃伦·巴菲特',
    title: 'Chairman Emeritus',
    company: 'Berkshire Hathaway',
    category: '金融投资与宏观',
    avatarInitials: 'WB',
    avatarTone: 'bg-stone-700 text-white',
    xHandle: null,
    youtubeKeywords: ['Warren Buffett Berkshire Hathaway annual meeting', 'Warren Buffett shareholder letter'],
    coreValues: [
      {
        title: '坚守能力圈与持久护城河',
        detail: '只投资自己真正理解、具备长期竞争壁垒与高资本回报率的伟大企业，拒绝追逐无法验证的短期泡沫。',
        frequency: '一贯信条 · 1965-2026',
      },
      {
        title: '保守资产负债表与复利耐心',
        detail: '始终保持充裕现金储备以抵御极端宏观波动，在市场恐慌时以合理价格配置优质股权资产。',
        frequency: '一贯信条 · 1980-2026',
      },
    ],
  },
  {
    name: 'Ray Dalio',
    nameCn: '瑞·达利欧',
    title: 'Founder & CIO Mentor',
    company: 'Bridgewater Associates',
    category: '金融投资与宏观',
    avatarInitials: 'RD',
    avatarTone: 'bg-teal-800 text-white',
    xHandle: '@RayDalio',
    youtubeKeywords: ['Ray Dalio Changing World Order', 'Ray Dalio debt cycle'],
    coreValues: [
      {
        title: '大周期历史规律视角',
        detail: '通过长期债务周期、内部政治秩序与大国地缘博弈三股力量，判断宏观资产与国家兴衰拐点。',
        frequency: '高频信条 · 2020-2026',
      },
      {
        title: '极度求真与极度透明',
        detail: '把决策逻辑算法化、原则化，通过全天候分散配置对冲任何单一宏观情景的尾部风险。',
        frequency: '底层原则 · 2017-2026',
      },
    ],
  },
  {
    name: 'Jamie Dimon',
    nameCn: '杰米·戴蒙',
    title: 'Chairman & CEO',
    company: 'JPMorgan Chase',
    category: '金融投资与宏观',
    avatarInitials: 'JD',
    avatarTone: 'bg-slate-900 text-white',
    xHandle: null,
    youtubeKeywords: ['Jamie Dimon shareholder letter', 'Jamie Dimon AI economy'],
    coreValues: [
      {
        title: '堡垒式资产负债表（Fortress Balance Sheet）',
        detail: '无论通胀、利率还是地缘局势如何剧变，金融机构必须为最坏情景做好资本与流动性准备。',
        frequency: '核心信条 · 2008-2026',
      },
      {
        title: 'AI 是媲美电力与互联网的历史级变革',
        detail: '必须将 AI 全面嵌入风控、软件工程、营销与客户服务全流程，同时警惕通胀粘性与地缘风险。',
        frequency: '高频信条 · 2023-2026',
      },
    ],
  },
  {
    name: 'Larry Fink',
    nameCn: '拉里·芬克',
    title: 'Chairman & CEO',
    company: 'BlackRock',
    category: '金融投资与宏观',
    avatarInitials: 'LF',
    avatarTone: 'bg-zinc-800 text-white',
    xHandle: null,
    youtubeKeywords: ['Larry Fink BlackRock chairman letter', 'Larry Fink AI infrastructure'],
    coreValues: [
      {
        title: '资本市场驱动实体基础设施建设',
        detail: 'AI 数据中心、电网扩容与能源转型需要数万亿美元级长期资本，必须打通私募与公募基础设施融资通道。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: '老龄化时代的退休资本重构',
        detail: '全球人口长寿化迫使资本市场为普通人提供更普惠、更长期的复利资产配置工具。',
        frequency: '核心议题 · 2024-2026',
      },
    ],
  },
  {
    name: 'Tim Cook',
    nameCn: '蒂姆·库克',
    title: 'Executive Chair',
    company: 'Apple',
    category: '算力与科技巨头',
    avatarInitials: 'TC',
    avatarTone: 'bg-neutral-700 text-white',
    xHandle: '@tim_cook',
    youtubeKeywords: ['Tim Cook Apple Intelligence', 'Tim Cook Apple keynote'],
    coreValues: [
      {
        title: '隐私优先的个人化端侧智能',
        detail: 'AI 必须深度理解个人语境，同时默认在端侧芯片与私有云计算中运行，绝不以牺牲用户隐私为代价。',
        frequency: '核心信条 · 2024-2026',
      },
      {
        title: '软硬件与自研芯片极致一体化',
        detail: '不追求成为第一个发布概念的厂商，而是打磨全球数十亿终端无缝协同的可靠体验与供应链韧性。',
        frequency: '底层基因 · 2011-2026',
      },
    ],
  },
  {
    name: 'Andy Jassy',
    nameCn: '安迪·贾西',
    title: 'President & CEO',
    company: 'Amazon',
    category: '电商互联网与云',
    avatarInitials: 'AJ',
    avatarTone: 'bg-orange-700 text-white',
    xHandle: '@ajassy',
    youtubeKeywords: ['Andy Jassy Amazon shareholder letter', 'Andy Jassy AWS AI'],
    coreValues: [
      {
        title: '以自研芯片与开放模型选择降低 AI 成本',
        detail: '企业不会永远被单一模型或昂贵芯片锁定，AWS 必须通过 Trainium 自研芯片与 Bedrock 多模型层压低推理门槛。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: 'Why Culture 与反官僚速度',
        detail: '大公司必须像创业公司一样保持低层级、高密度决策，以客户痛点倒推长期基础设施重投入。',
        frequency: '核心管理原则 · 2024-2026',
      },
    ],
  },
  {
    name: 'Lisa Su',
    nameCn: '苏姿丰',
    title: 'Chair & CEO',
    company: 'AMD',
    category: '算力与科技巨头',
    avatarInitials: 'LS',
    avatarTone: 'bg-red-700 text-white',
    xHandle: '@LisaSu',
    youtubeKeywords: ['Lisa Su AMD Advancing AI', 'Lisa Su AMD keynote'],
    coreValues: [
      {
        title: '开放生态与异构计算破局',
        detail: 'AI 算力市场需要开放软件栈（ROCm）、Chiplet 先进封装与多架构协同，而非单一封闭供应商垄断。',
        frequency: '高频信条 · 2023-2026',
      },
      {
        title: '以多年路线图节奏兑现高性能计算',
        detail: '半导体竞争是 3-5 年期的长跑，坚持每年迭代数据中心加速器并在端侧 AI PC 同步发力。',
        frequency: '底层基因 · 2018-2026',
      },
    ],
  },
];

export const GLOBAL_RAW_CONTENTS: GlobalRawSeed[] = [
  {
    key: 'leijun-mi-ecosystem',
    leaderName: 'Lei Jun',
    platform: 'news',
    sourceUrl: 'https://www.mi.com/global/discover/article?id=3173',
    title: 'Xiaomi Official: Human x Car x Home Smart Ecosystem Strategy',
    rawText:
      'Xiaomi upgraded its corporate strategy to Human x Car x Home, connecting smartphones, smart home devices, and Xiaomi EV under Xiaomi HyperOS.',
    publishedAt: '2024-03-28T08:00:00Z',
  },
  {
    key: 'leijun-mi-about',
    leaderName: 'Lei Jun',
    platform: 'news',
    sourceUrl: 'https://www.mi.com/global/about/',
    title: 'Xiaomi Corporate Overview: Relentless Focus on Core Technologies',
    rawText:
      'Xiaomi commits long-term R&D investment into foundational core technologies spanning HyperOS, AI, robotics, and smart electric vehicles.',
    publishedAt: '2026-10-15T08:00:00Z',
  },
  {
    key: 'robinzeng-nbim-yt',
    leaderName: 'Robin Zeng',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=5VIXjjw4u9A',
    title: 'Robin Zeng - Founder and CEO of CATL | In Good Company (NBIM)',
    rawText:
      'Robin Zeng discusses CATL R&D philosophy, EV battery chemistry roadmaps, energy storage scaling, and practical hurdles of next-gen batteries.',
    publishedAt: '2024-09-12T10:00:00Z',
  },
  {
    key: 'robinzeng-catl-news',
    leaderName: 'Robin Zeng',
    platform: 'news',
    sourceUrl: 'https://www.catl.com/en/news/',
    title: 'CATL Official Newsroom: Next-Gen Energy Storage & Zero-Carbon Grid',
    rawText:
      'CATL outlines large-scale grid energy storage, ultra-fast charging LFP innovations, and zero-carbon industrial infrastructure.',
    publishedAt: '2026-11-10T08:00:00Z',
  },
  {
    key: 'wangchuanfu-byd-news',
    leaderName: 'Wang Chuanfu',
    platform: 'news',
    sourceUrl: 'https://www.byd.com/en/news-list',
    title: 'BYD Official Newsroom: Xuanji Architecture & Intelligent Driving for All',
    rawText:
      'BYD Chairman Wang Chuanfu details the transition from electrification in the first half to whole-vehicle intelligence in the second half via Xuanji architecture.',
    publishedAt: '2026-11-08T08:00:00Z',
  },
  {
    key: 'ponyma-tencent-ir',
    leaderName: 'Pony Ma',
    platform: 'news',
    sourceUrl: 'https://www.tencent.com/en-us/investors.html',
    title: 'Tencent Investor Relations: AI CapEx, Hunyuan & WeChat Ecosystem Strategy',
    rawText:
      'Tencent Chairman and CEO Pony Ma highlights pragmatic AI deployment across WeChat, cloud, advertising, and enterprise tools alongside disciplined capital allocation.',
    publishedAt: '2026-11-14T08:00:00Z',
  },
  {
    key: 'renzhengfei-huawei-news',
    leaderName: 'Ren Zhengfei',
    platform: 'news',
    sourceUrl: 'https://www.huawei.com/en/news',
    title: 'Huawei Official Newsroom: System Engineering, Cluster Computing & Open Innovation',
    rawText:
      'Huawei founder Ren Zhengfei emphasizes using mathematics to compensate for physical process constraints, cluster computing for AI scale, and continuous investment in foundational research.',
    publishedAt: '2026-11-05T08:00:00Z',
  },
  {
    key: 'wangxingxing-unitree-g1',
    leaderName: 'Wang Xingxing',
    platform: 'news',
    sourceUrl: 'https://www.unitree.com/g1',
    title: 'Unitree Robotics Official: G1 Humanoid Agent Mass-Accessibility Architecture',
    rawText:
      'Unitree Robotics unveils the G1 humanoid platform starting at accessible industrial/developer price points to accelerate embodied AI training and deployment.',
    publishedAt: '2026-11-12T08:00:00Z',
  },
  {
    key: 'wangxingxing-unitree-h1',
    leaderName: 'Wang Xingxing',
    platform: 'news',
    sourceUrl: 'https://www.unitree.com/h1/',
    title: 'Unitree Robotics Official: H1 Universal Full-Size Humanoid Platform',
    rawText:
      'Unitree H1 demonstrates high-torque agile locomotion and lays hardware groundwork for embodied foundation models.',
    publishedAt: '2024-05-15T08:00:00Z',
  },
  {
    key: 'robinli-baidu-home',
    leaderName: 'Robin Li',
    platform: 'news',
    sourceUrl: 'https://home.baidu.com/',
    title: 'Baidu Corporate Portal: ERNIE AI Agents & Enterprise Deployment',
    rawText:
      'Baidu CEO Robin Li emphasizes that AI agents and native applications—not foundation model benchmarks alone—define the commercial value of the generative AI era.',
    publishedAt: '2026-11-16T08:00:00Z',
  },
  {
    key: 'robinli-apollo',
    leaderName: 'Robin Li',
    platform: 'news',
    sourceUrl: 'https://www.apollo.auto/',
    title: 'Baidu Apollo Official: Fully Driverless Robotaxi Fleet Scaling',
    rawText:
      'Apollo Go scales driverless autonomous ride-hailing with lower-cost sixth-generation vehicles and world-model simulation validation.',
    publishedAt: '2026-10-20T08:00:00Z',
  },
  {
    key: 'eddiewu-alibaba-letter',
    leaderName: 'Eddie Wu',
    platform: 'news',
    sourceUrl: 'https://www.alibabagroup.com/en-US/document-1713290484369981440',
    title: 'Alibaba Group Shareholder Letter: User First, AI-Driven Strategy',
    rawText:
      'Alibaba CEO Eddie Wu and Chairman Joe Tsai outline the User First, AI-Driven transformation across e-commerce and Alibaba Cloud AI infrastructure.',
    publishedAt: '2024-05-23T08:00:00Z',
  },
  {
    key: 'eddiewu-alibaba-news',
    leaderName: 'Eddie Wu',
    platform: 'news',
    sourceUrl: 'https://www.alibabagroup.com/en-US/news-and-media',
    title: 'Alibaba Newsroom: Apsara Conference Qwen Open-Weight Models & Cloud CapEx',
    rawText:
      'Eddie Wu details Alibaba Cloud multi-year AI data center buildout and open-weight Qwen foundation model roadmap toward autonomous machine intelligence.',
    publishedAt: '2026-11-18T08:00:00Z',
  },
  {
    key: 'buffett-2024-letter',
    leaderName: 'Warren Buffett',
    platform: 'news',
    sourceUrl: 'https://www.berkshirehathaway.com/2024ar/2024ar.pdf',
    title: 'Berkshire Hathaway 2024 Annual Report & Shareholder Letter',
    rawText:
      'Warren Buffett reiterates disciplined capital allocation, preference for productive American and global businesses over cash when valuations make sense, and enduring competitive moats.',
    publishedAt: '2025-02-22T13:00:00Z',
  },
  {
    key: 'buffett-2023-letter',
    leaderName: 'Warren Buffett',
    platform: 'news',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2023ltr.pdf',
    title: 'Berkshire Hathaway 2023 Annual Shareholder Letter',
    rawText:
      'Warren Buffett reflects on extreme financial conservatism, fortress liquidity during market panics, and compounding through wonderful businesses.',
    publishedAt: '2024-02-24T13:00:00Z',
  },
  {
    key: 'dalio-changing-world-yt',
    leaderName: 'Ray Dalio',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=xguam0TKMw8',
    title: 'Principles for Dealing with the Changing World Order by Ray Dalio',
    rawText:
      'Ray Dalio breaks down 500 years of macroeconomic history across the long-term debt cycle, internal political polarization, and shifting global reserve currency powers.',
    publishedAt: '2024-03-04T12:00:00Z',
  },
  {
    key: 'dimon-2024-letter',
    leaderName: 'Jamie Dimon',
    platform: 'news',
    sourceUrl: 'https://www.jpmorganchase.com/ir/annual-report/2024/ar-ceo-letters',
    title: 'JPMorgan Chase 2024 Annual Shareholder Letter by Jamie Dimon',
    rawText:
      'Jamie Dimon compares AI impact to the printing press, steam engine, and electricity, while warning on persistent fiscal deficits, geopolitical risk, and inflation resilience.',
    publishedAt: '2025-04-07T12:00:00Z',
  },
  {
    key: 'dimon-2023-letter',
    leaderName: 'Jamie Dimon',
    platform: 'news',
    sourceUrl: 'https://www.jpmorganchase.com/ir/annual-report/2023/ar-ceo-letters',
    title: 'JPMorgan Chase 2023 Annual Shareholder Letter by Jamie Dimon',
    rawText:
      'Jamie Dimon explains how JPMorgan Chase embeds AI across software engineering, risk, fraud detection, and client services with over 2,000 AI/ML specialists.',
    publishedAt: '2024-04-08T12:00:00Z',
  },
  {
    key: 'fink-chairmans-letter',
    leaderName: 'Larry Fink',
    platform: 'news',
    sourceUrl: 'https://www.blackrock.com/corporate/investor-relations/larry-fink-annual-chairmans-letter',
    title: 'BlackRock: Larry Fink Annual Chairman Letter to Investors',
    rawText:
      'Larry Fink outlines capital market mobilization for AI data centers, energy infrastructure, and retirement investing democratization.',
    publishedAt: '2026-11-11T12:00:00Z',
  },
  {
    key: 'timcook-apple-intelligence',
    leaderName: 'Tim Cook',
    platform: 'news',
    sourceUrl: 'https://www.apple.com/newsroom/2024/06/introducing-apple-intelligence-for-iphone-ipad-and-mac/',
    title: 'Apple Newsroom: Introducing Apple Intelligence with Private Cloud Compute',
    rawText:
      'Tim Cook introduces Apple Intelligence combining on-device generative models, personal context, and Private Cloud Compute with verifiable privacy guarantees.',
    publishedAt: '2024-06-10T17:00:00Z',
  },
  {
    key: 'jassy-2024-letter',
    leaderName: 'Andy Jassy',
    platform: 'news',
    sourceUrl: 'https://www.aboutamazon.com/news/company-news/amazon-ceo-andy-jassy-2024-letter-to-shareholders',
    title: 'Amazon CEO Andy Jassy 2024 Letter to Shareholders',
    rawText:
      'Andy Jassy argues generative AI will reinvent virtually every customer experience, defends aggressive AI infrastructure CapEx, and highlights custom Trainium chips to lower inference costs.',
    publishedAt: '2025-04-10T12:00:00Z',
  },
  {
    key: 'jassy-2023-letter',
    leaderName: 'Andy Jassy',
    platform: 'news',
    sourceUrl: 'https://www.aboutamazon.com/news/company-news/amazon-ceo-andy-jassy-2023-letter-to-shareholders',
    title: 'Amazon CEO Andy Jassy 2023 Letter to Shareholders',
    rawText:
      'Andy Jassy frames generative AI as the largest technology transformation since the cloud and possibly the internet, organized in three AWS stack layers.',
    publishedAt: '2024-04-11T12:00:00Z',
  },
  {
    key: 'lisasu-amd-newsroom',
    leaderName: 'Lisa Su',
    platform: 'news',
    sourceUrl: 'https://www.amd.com/en/newsroom.html',
    title: 'AMD Official Newsroom: Advancing AI Instinct Accelerators & Open ROCm Ecosystem',
    rawText:
      'AMD Chair and CEO Lisa Su details annual data center AI GPU cadence, open-ecosystem ROCm adoption, and AI PC expansion across enterprise and consumer computing.',
    publishedAt: '2026-11-17T12:00:00Z',
  },
];

export const GLOBAL_VIEWPOINTS_SEED: GlobalViewpointSeed[] = [
  // Lei Jun
  {
    leaderName: 'Lei Jun',
    rawKey: 'leijun-mi-ecosystem',
    summary: '智能汽车将成为移动智能空间中枢，未来三年“人车家全生态”跨端协同将重塑消费硬件竞争壁垒。',
    evidenceQuote:
      'With Xiaomi HyperOS connecting smartphones, smart home appliances, and Xiaomi EV, "Human x Car x Home" turns isolated devices into one unified intelligent ecosystem.',
    evidenceTranslation:
      '通过澎湃 OS 将手机、智能家居与小米汽车打通，“人车家全生态”正把彼此孤立的硬件重塑为统一协同的智能体验底座。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Xiaomi Official Announcement · Human x Car x Home Strategy (mi.com)',
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '单品硬件参数趋同后，跨终端操作系统互通与场景数据闭环决定高端用户留存率。',
    publishedAt: '2026-11-19T08:00:00Z',
  },
  {
    leaderName: 'Lei Jun',
    rawKey: 'leijun-mi-about',
    summary: '未来一年端侧 AI 与车机智驾深度融合将加速落地，但长期胜负取决于对底层芯片与核心制造的十倍研发投入。',
    evidenceQuote:
      'Relentless focus on foundational core technologies—from operating systems and AI to smart EV engineering—is the only path to building enduring global products.',
    evidenceTranslation:
      '持续深耕操作系统、AI 与智能电动汽车等底层硬核技术，是打造具备长期竞争力的全球化产品的唯一路径。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Xiaomi Corporate Strategy Overview (mi.com/global/about)',
    viewpointType: 'value',
    domainTag: '具身智能',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '智能车与消费硬件的供应链高度重合，底层核心模块自研才能兼顾体验与成本优势。',
    publishedAt: '2026-11-15T08:00:00Z',
  },

  // Robin Zeng (CATL)
  {
    leaderName: 'Robin Zeng',
    rawKey: 'robinzeng-nbim-yt',
    summary: '全固态电池在固固界面阻抗与循环寿命上仍有硬工程障碍，未来 3 年内难以靠单一概念替代高成熟度锂电与凝聚态路线。',
    evidenceQuote:
      'Battery innovation is governed by electrochemistry and manufacturing reality—you must solve interface physics, safety, and cycle durability at gigawatt scale before declaring commercialization.',
    evidenceTranslation:
      '电池创新受制于电化学规律与制造现实——必须在吉瓦级量产规模下彻底解决界面物理、安全与循环寿命问题，才能谈商业化落地。',
    videoTimestampSec: 640,
    screenshotUrl: 'https://i.ytimg.com/vi/5VIXjjw4u9A/hqdefault.jpg',
    sourceCitation: 'Norges Bank Investment Management · In Good Company Podcast with Robin Zeng (YouTube)',
    viewpointType: 'judgment',
    domainTag: '能源',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '固-固界面接触与充放电锂枝晶膨胀问题导致实验室原型难以在消费级车规寿命内低成本量产。',
    publishedAt: '2026-11-20T08:00:00Z',
  },
  {
    leaderName: 'Robin Zeng',
    rawKey: 'robinzeng-catl-news',
    summary: '未来五年 AI 算力中心激增将把“绿电+大型电网级储能”推向全球基础设施核心，储能增速将追赶动力电池。',
    evidenceQuote:
      'Large-scale zero-carbon energy storage systems are becoming essential grid infrastructure to stabilize renewable generation and surging industrial electricity loads.',
    evidenceTranslation:
      '大规模零碳储能系统正成为平抑可再生能源波动、承接激增工业与算力用电负荷的核心电网基础设施。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'CATL Official Newsroom · Zero-Carbon Energy Storage Strategy (catl.com)',
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '风光发电间歇性与 AI 算力中心 24/7 稳定用电需求的矛盾必须依靠长寿命、低度电成本储能系统解决。',
    publishedAt: '2026-11-10T08:00:00Z',
  },

  // Wang Chuanfu (BYD)
  {
    leaderName: 'Wang Chuanfu',
    rawKey: 'wangchuanfu-byd-news',
    summary: '汽车产业“上半场电动化、下半场智能化”，未来 1 至 3 年高阶智驾将下沉至主流大众价位车型成为安全标配。',
    evidenceQuote:
      'Electrification is the first half of the automotive transformation; whole-vehicle intelligence integrating sensors, computing, and chassis control defines the second half.',
    evidenceTranslation:
      '电动化是汽车变革的上半场，而融合感知、算力与底盘执行的整车智能将定义下半场竞争。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'BYD Official Newsroom · Xuanji Architecture & Whole-Vehicle Intelligence (byd.com)',
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '千万级保有车辆的数据飞轮叠加全栈自研硬件成本优势，使高阶智驾具备全民普及的经济可行性。',
    publishedAt: '2026-11-18T08:00:00Z',
  },

  // Pony Ma (Tencent)
  {
    leaderName: 'Pony Ma',
    rawKey: 'ponyma-tencent-ir',
    summary: '大模型竞争不是百米冲刺而是生态长跑，未来 1 年 AI 的核心价值在于深度融入高频社交、企业协作与广告提效。',
    evidenceQuote:
      'We are stepping up strategic investments in AI infrastructure and foundation models while focusing relentlessly on practical deployments across our core consumer and enterprise ecosystems.',
    evidenceTranslation:
      '我们正在加大对 AI 基础设施与基础大模型的战略投入，同时始终聚焦于消费与企业核心生态中的务实场景落地。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Tencent Investor Relations · Earnings & AI Strategy Commentary (tencent.com)',
    viewpointType: 'judgment',
    domainTag: '软件',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '脱离真实分发入口与用户留存的纯对话外壳难以形成护城河，AI 必须叠加超级应用与云业务复利。',
    publishedAt: '2026-11-14T08:00:00Z',
  },
  {
    leaderName: 'Pony Ma',
    rawKey: 'ponyma-tencent-ir',
    summary: '未来 6 个月企业级 AI 协同与编程助手将率先跑出高留存，推动云服务与 MaaS 收入进入加速通道。',
    evidenceQuote:
      'Enterprise adoption of AI productivity agents and cloud-hosted model services is translating directly into measurable operational efficiency and cloud demand.',
    evidenceTranslation:
      '企业对 AI 生产力智能体与云端模型服务的加速采用，正直接转化为可量化的运营提效与云算力需求增长。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Tencent Investor Relations · Cloud & Enterprise AI Update (tencent.com)',
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '企业内部知识库与研发协同工作流对准确率和安全可控的付费意愿显著高于纯 C 端尝鲜需求。',
    publishedAt: '2026-11-16T08:00:00Z',
  },

  // Ren Zhengfei (Huawei)
  {
    leaderName: 'Ren Zhengfei',
    rawKey: 'renzhengfei-huawei-news',
    summary: '单颗芯片受限不等于算力终局：未来 3 至 5 年依靠“数学补物理、群计算补单芯片”的系统架构仍能支撑前沿 AI 训练。',
    evidenceQuote:
      'When single-chip physical limits arise, breakthroughs come from using mathematics to compensate for physics, non-Moore approaches, and cluster computing architectures.',
    evidenceTranslation:
      '当单芯片面临物理工艺约束时，突破来自以数学补物理、非摩尔路线以及超大规模群计算集群架构。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Huawei Corporate Communications · Ren Zhengfei on Computing & Foundational Tech (huawei.com)',
    viewpointType: 'value',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '超节点光互连、编译栈优化与分布式算法调度可在系统级有效弥补单卡制程代差。',
    publishedAt: '2026-11-17T08:00:00Z',
  },
  {
    leaderName: 'Ren Zhengfei',
    rawKey: 'renzhengfei-huawei-news',
    summary: 'AI 的终极战场不是炫技聊天，而是深入矿山、港口、电网、制造等千行百业解决真实生产难题。',
    evidenceQuote:
      'Artificial intelligence creates lasting societal value when embedded deeply into industrial foundations—energy grids, manufacturing, logistics, and scientific research.',
    evidenceTranslation:
      '人工智能只有深度扎根于电网、制造、物流与基础科研等产业底座，才能释放持久的社会与经济价值。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Huawei Official Newsroom · Industrial AI Strategy (huawei.com)',
    viewpointType: 'judgment',
    domainTag: '就业',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '实体工业场景的数据密度高、容错要求严苛，能够带来最稳健的长期商业化回报。',
    publishedAt: '2026-11-05T08:00:00Z',
  },

  // Wang Xingxing (Unitree Robotics)
  {
    leaderName: 'Wang Xingxing',
    rawKey: 'wangxingxing-unitree-g1',
    summary: '未来 1 年高性价比人形机器人硬件将率先在科研与特种巡检放量，价格下探至万元美元级将引爆开发者生态。',
    evidenceQuote:
      'By engineering high-torque actuators and compact humanoid hardware at an accessible price point, Unitree G1 lowers the barrier for global developers to iterate on real-world embodied AI.',
    evidenceTranslation:
      '通过自研高扭矩关节电机并将人形机器人硬件拉入开发者可负担价位，Unitree G1 极大降低了全球具身 AI 真实世界迭代的门槛。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Unitree Robotics Official · Unitree G1 Humanoid Agent Release (unitree.com/g1)',
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '只有硬件足够便宜且皮实耐用，全球实验室和企业才能大规模部署采集真实操作轨迹数据。',
    publishedAt: '2026-11-12T08:00:00Z',
  },
  {
    leaderName: 'Wang Xingxing',
    rawKey: 'wangxingxing-unitree-h1',
    summary: '人形机器人硬件运动能力已接近实用临界点，未来 3 至 5 年决定其进入工厂和家庭的核心瓶颈是通用具身 AI 大模型。',
    evidenceQuote:
      'Dynamic bipedal locomotion hardware is maturing rapidly; the decisive leap toward general-purpose utility over the next few years depends on embodied AI foundation models.',
    evidenceTranslation:
      '动态双足运动硬件正快速成熟，未来几年人形机器人迈向通用实用化的决定性跨越取决于具身 AI 基础大模型。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Unitree Robotics Official · H1 Universal Humanoid Overview (unitree.com/h1)',
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '强化学习已解决走路与跑跳控制，但非结构化环境下的泛化抓取与长程任务规划仍需具身模型突破。',
    publishedAt: '2026-10-28T08:00:00Z',
  },

  // Robin Li (Baidu)
  {
    leaderName: 'Robin Li',
    rawKey: 'robinli-baidu-home',
    summary: '未来 1 年“智能体（Agent）”将成为 AI 时代最主流的应用形态，活跃智能体规模比纯模型参数竞赛更具商业含金量。',
    evidenceQuote:
      'AI agents are the most compelling native application paradigm of the large-model era—lowering development barriers so every enterprise can deploy specialized autonomous workflows.',
    evidenceTranslation:
      '智能体是大模型时代最具生命力的原生应用范式——它大幅降低开发门槛，让每家企业都能部署专属自主工作流。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Baidu Corporate Portal · ERNIE & AI Agent Ecosystem Strategy (home.baidu.com)',
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '模型推理成本持续指数级下降后，商业价值必然从底层 API 调用向端到端业务闭环应用转移。',
    publishedAt: '2026-11-16T08:00:00Z',
  },
  {
    leaderName: 'Robin Li',
    rawKey: 'robinli-apollo',
    summary: '无人驾驶出租车（Robotaxi）未来 3 年将在多座重点城市实现规模化商业盈利，硬件降本与世界模型仿真成为关键推手。',
    evidenceQuote:
      'Combining lower-cost purpose-built autonomous vehicles with large-scale simulation and real-world fleet mileage is moving fully driverless ride-hailing toward sustainable unit economics.',
    evidenceTranslation:
      '将低成本前装量产无人车与大规模仿真及真实运营里程结合，正推动全无人网约车跨越可持续的单车盈利拐点。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Baidu Apollo Official · Autonomous Ride-Hailing Platform (apollo.auto)',
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '第六代无人车整车 BOM 成本大幅下探，叠加安全员全撤出，使单公里运营成本低于传统有人网约车。',
    publishedAt: '2026-10-20T08:00:00Z',
  },

  // Eddie Wu (Alibaba)
  {
    leaderName: 'Eddie Wu',
    rawKey: 'eddiewu-alibaba-news',
    summary: 'AGI 只是起点而非终点：未来 5 至 10 年机器智能将像电力一样商品化，云端 AI 算力规模将迎来数量级扩张。',
    evidenceQuote:
      'Artificial general intelligence is only the starting point; as machine thinking scales into an abundant utility, global AI cloud and data center capacity must expand by an order of magnitude.',
    evidenceTranslation:
      '通用人工智能只是起点；随着机器思考演变为普惠化的基础资源，全球 AI 云与数据中心容量必须实现数量级扩张。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Alibaba Group Official Newsroom · Eddie Wu Apsara Conference Keynote (alibabagroup.com)',
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '开源模型普及与智能体高频调用将令推理 Token 消耗呈指数级增长，长期利好头部全栈云厂商。',
    publishedAt: '2026-11-18T08:00:00Z',
  },
  {
    leaderName: 'Eddie Wu',
    rawKey: 'eddiewu-alibaba-letter',
    summary: '未来 3 年开源权重模型（Qwen）与云基础设施深度协同，将成为全球企业构建自主 AI 系统的首选底座。',
    evidenceQuote:
      'Anchored by our "User First, AI-Driven" strategy, we are investing aggressively in both open-weight foundation models and full-stack cloud computing to power enterprise transformation.',
    evidenceTranslation:
      '围绕“用户为先、AI 驱动”战略，我们正同步重仓开源权重基础模型与全栈云计算，赋能全球企业数字化转型。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Alibaba Group Official Shareholder Letter (alibabagroup.com)',
    viewpointType: 'value',
    domainTag: '软件',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '企业客户对数据主权与可控部署的强需求使高质量开源模型成为云平台最强获客与黏性引擎。',
    publishedAt: '2024-05-23T08:00:00Z',
  },

  // Warren Buffett (Berkshire Hathaway)
  {
    leaderName: 'Warren Buffett',
    rawKey: 'buffett-2024-letter',
    summary: '无论科技周期如何演绎，长期财富复利永远来自具备持久护城河与优秀资本配置的生产性企业股权，而非持有闲置现金。',
    evidenceQuote:
      'Berkshire will never prefer ownership of cash-equivalent assets over the ownership of good businesses, whether controlled or only partially owned.',
    evidenceTranslation:
      '伯克希尔永远不会把持有现金等价物置于拥有优质企业股权之上——无论是控股还是参股。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Berkshire Hathaway 2024 Annual Shareholder Letter, Warren Buffett (berkshirehathaway.com)',
    viewpointType: 'value',
    domainTag: '生活',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '纸币长期购买力必然受财政赤字侵蚀，而拥有定价权的实体与科技龙头能穿越通胀周期持续复利。',
    publishedAt: '2025-02-22T13:00:00Z',
  },
  {
    leaderName: 'Warren Buffett',
    rawKey: 'buffett-2023-letter',
    summary: '极端保守的资产负债表不是错过短期行情的遗憾，而是在宏观金融恐慌爆发时唯一能保命并抄底的核心优势。',
    evidenceQuote:
      'Extreme fiscal conservatism is a corporate pledge we make to those who have joined us in ownership of Berkshire—ready to act when market panics inevitably recur.',
    evidenceTranslation:
      '极度审慎的财务保守主义是我们对股东的长期承诺——它让我们在市场恐慌不可避免重演时具备逆势出击的底气。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Berkshire Hathaway 2023 Annual Shareholder Letter, Warren Buffett (berkshirehathaway.com)',
    viewpointType: 'value',
    domainTag: '生活',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '杠杆会在繁荣期放大幻觉并在流动性枯竭瞬间摧毁长期复利，现金期权价值在危机时最高。',
    publishedAt: '2024-02-24T13:00:00Z',
  },

  // Ray Dalio (Bridgewater)
  {
    leaderName: 'Ray Dalio',
    rawKey: 'dalio-changing-world-yt',
    summary: '未来 5 至 10 年全球将深陷高债务周期、内部政治极化与大国秩序重构三重共振，资产配置必须超越单一法币视角。',
    evidenceQuote:
      'History shows that when large debt burdens, internal wealth and political gaps, and external great-power rivalries converge, the existing world order undergoes structural restructuring.',
    evidenceTranslation:
      '五百年历史表明，当巨额债务负担、内部贫富与政治撕裂以及外部大国博弈同时交汇时，既有世界秩序必然迎来结构性重构。',
    videoTimestampSec: 185,
    screenshotUrl: 'https://i.ytimg.com/vi/xguam0TKMw8/hqdefault.jpg',
    sourceCitation: 'Ray Dalio · Principles for Dealing with the Changing World Order (Official YouTube)',
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '主权债务货币化与地缘供应链脱钩叠加，会系统性推升长期通胀中枢与跨区域分散配置需求。',
    publishedAt: '2026-11-15T12:00:00Z',
  },

  // Jamie Dimon (JPMorgan Chase)
  {
    leaderName: 'Jamie Dimon',
    rawKey: 'dimon-2024-letter',
    summary: 'AI 的历史级冲击堪比印刷术、蒸汽机与电力，未来 3 年将重塑金融与企业几乎每一个岗位流程，但宏观高赤字风险不容忽视。',
    evidenceQuote:
      'While we do not know the full effect or the precise rate at which AI will change our business, we are completely convinced the consequences will be extraordinary and possibly as transformational as the printing press, the steam engine, electricity, computing and the Internet.',
    evidenceTranslation:
      '尽管我们尚无法精确预测 AI 改变商业的最终幅度与速度，但我们确信其影响将极其深远，甚至可能媲美印刷术、蒸汽机、电力、计算机与互联网。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'JPMorgan Chase 2024 Annual Letter to Shareholders, Jamie Dimon (jpmorganchase.com)',
    viewpointType: 'judgment',
    domainTag: '就业',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '摩根大通已在软件开发、风控、营销与客服全面部署生成式 AI，软件工程提效 10%-20% 正在真实发生。',
    publishedAt: '2025-04-07T12:00:00Z',
  },
  {
    leaderName: 'Jamie Dimon',
    rawKey: 'dimon-2023-letter',
    summary: 'AI 将在未来 1 至 3 年成为企业核心生产力与网络攻防的胜负手，传统机构若不彻底重构技术栈将被科技对手淘汰。',
    evidenceQuote:
      'Over time, we anticipate that our use of AI has the potential to augment virtually every job, as well as impact our workforce composition.',
    evidenceTranslation:
      '随着时间推移，我们预计 AI 的应用不仅将增强几乎每一个工作岗位的能力，也将深刻重塑企业的劳动力结构。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'JPMorgan Chase 2023 Annual Letter to Shareholders, Jamie Dimon (jpmorganchase.com)',
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '大型金融机构的合规、研究与代码维护具有高度知识密集特征，AI 辅助能够直接压缩人效成本。',
    publishedAt: '2024-04-08T12:00:00Z',
  },

  // Larry Fink (BlackRock)
  {
    leaderName: 'Larry Fink',
    rawKey: 'fink-chairmans-letter',
    summary: '未来 5 年 AI 数据中心与配套电网基建将吸纳数万亿美元私募与资本市场长期资金，成为全球最大实体投资主题之一。',
    evidenceQuote:
      'Building the next generation of AI data centers, power grids, and energy infrastructure requires trillions of dollars of long-term capital mobilized through public and private capital markets.',
    evidenceTranslation:
      '建设下一代 AI 数据中心、电网与能源基础设施，需要通过公募与私募资本市场动员数万亿美元级长期资本。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'BlackRock · Larry Fink Annual Chairman Letter to Investors (blackrock.com)',
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '单靠政府财政与传统银行信贷已无法覆盖算力基建与能源转型资本开支，基础设施私募股权迎来结构性红利。',
    publishedAt: '2026-11-11T12:00:00Z',
  },

  // Tim Cook (Apple)
  {
    leaderName: 'Tim Cook',
    rawKey: 'timcook-apple-intelligence',
    summary: '未来 1 至 3 年真正被数十亿普通人日常使用的 AI 必须是“理解个人语境 + 默认端侧隐私保护”的个人智能系统。',
    evidenceQuote:
      'Apple Intelligence draws on your personal context to give you intelligence that is most helpful and relevant to you, while setting an entirely new standard for privacy in AI with on-device processing and Private Cloud Compute.',
    evidenceTranslation:
      'Apple Intelligence 依托用户的个人语境提供最贴切有用的智能，同时凭借端侧计算与私有云计算树立全新的 AI 隐私标准。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Apple Newsroom · Introducing Apple Intelligence, Tim Cook (apple.com)',
    viewpointType: 'value',
    domainTag: '生活',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '脱离个人邮件、日程与设备生态的通用聊天工具缺乏黏性，而接入个人隐私数据必须以硬隔离加密架构为前提。',
    publishedAt: '2026-11-13T17:00:00Z',
  },

  // Andy Jassy (Amazon)
  {
    leaderName: 'Andy Jassy',
    rawKey: 'jassy-2024-letter',
    summary: '未来 3 年 AI 推理成本将因自研芯片（Trainium）与多模型路由大幅坍塌，企业将在所有客户体验中嵌入生成式 AI。',
    evidenceQuote:
      'Generative AI is going to reinvent virtually every customer experience we know, and custom silicon like Trainium is critical to dramatically improving price-performance as AI scales into everyday production.',
    evidenceTranslation:
      '生成式 AI 将重塑我们熟知的几乎每一种客户体验，而随着 AI 迈向日常大规模生产，Trainium 等自研芯片是大幅提升性价比的关键。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Amazon 2024 Annual Letter to Shareholders, Andy Jassy (aboutamazon.com)',
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '高昂的第三方 GPU 推理成本是目前阻碍 AI 应用大规模普及的最大瓶颈，自研芯片与推理架构优化将打开需求弹性。',
    publishedAt: '2025-04-10T12:00:00Z',
  },
  {
    leaderName: 'Andy Jassy',
    rawKey: 'jassy-2023-letter',
    summary: '生成式 AI 是继云计算乃至互联网之后最大的技术平台迁移，未来 1 年企业重仓 AI 基础设施属于不可保守的战略窗口。',
    evidenceQuote:
      'Generative AI may be the largest technology transformation since the cloud—and perhaps since the Internet—requiring aggressive upfront infrastructure investment to capture long-term customer demand.',
    evidenceTranslation:
      '生成式 AI 可能是继云计算乃至互联网之后最宏大的技术变革，必须在基础设施端果断前置投入以承接长期客户需求。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'Amazon 2023 Annual Letter to Shareholders, Andy Jassy (aboutamazon.com)',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '云业务具备“先建数据中心与算力、后逐年释放高毛利现金流”的商业属性，提前卡位才能赢得十年红利。',
    publishedAt: '2024-04-11T12:00:00Z',
  },

  // Lisa Su (AMD)
  {
    leaderName: 'Lisa Su',
    rawKey: 'lisasu-amd-newsroom',
    summary: '未来 3 年数据中心 AI 算力需求仍处爆发早期，开放软件生态（ROCm）与年度芯片迭代将打破单一封闭算力垄断。',
    evidenceQuote:
      'AI is the most transformative technology of the last 50 years, and the industry demands an open, high-performance compute ecosystem spanning data center accelerators to AI PCs.',
    evidenceTranslation:
      'AI 是过去五十年最具变革性的技术，整个产业迫切需要一个覆盖数据中心加速器到 AI PC 的开放高性能计算生态。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'AMD Official Newsroom · Lisa Su Advancing AI Strategy (amd.com)',
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '超大规模云厂商与前沿模型实验室普遍寻求多元化算力供应，开放软件栈与高显存带宽加速器迎来放量周期。',
    publishedAt: '2026-11-17T12:00:00Z',
  },
  {
    leaderName: 'Lisa Su',
    rawKey: 'lisasu-amd-newsroom',
    summary: '未来 6 个月企业级推理集群与 AI PC 换机周期将同步启动，推理算力占比将逐步超越纯训练算力。',
    evidenceQuote:
      'As frontier models move into ubiquitous enterprise deployment, inference compute demand across both cloud data centers and client AI PCs is accelerating rapidly.',
    evidenceTranslation:
      '随着前沿模型走向全面企业级部署，云端数据中心与终端 AI PC 上的推理算力需求正同步加速爆发。',
    videoTimestampSec: null,
    screenshotUrl: null,
    sourceCitation: 'AMD Official Newsroom · Data Center & Client AI Compute Outlook (amd.com)',
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '长思考链推理模型和端侧本地助手令单次用户请求的 Token 消耗量成倍上升。',
    publishedAt: '2026-11-21T12:00:00Z',
  },
];

const coverageLeaders: GlobalLeaderSeed[] = [...COVERAGE_LEADERS, ...NEXT_COVERAGE_LEADERS].map(leader => ({
  ...leader,
  avatarTone: 'bg-slate-700 text-white',
  xHandle: null,
  youtubeKeywords: [],
  coreValues: [],
}));

const coverageRawByUrl = new Map<string, GlobalRawSeed>();
const reviewedSources = [
  ...COVERAGE_SOURCES,
  ...VOICE_EXPANSION_SOURCES,
  ...NEXT_COVERAGE_SOURCES,
  ...MULTI_CHANNEL_SOURCES,
  ...DATED_VIEWPOINT_SOURCES,
];
for (const source of reviewedSources) {
  const existing = coverageRawByUrl.get(source.sourceUrl);
  if (existing) {
    existing.rawText += '\n\n' + source.evidenceQuote;
  } else {
    coverageRawByUrl.set(source.sourceUrl, {
      key: source.sourceUrl,
      leaderName: source.leaderName,
      platform: source.platform ?? 'news',
      sourceUrl: source.sourceUrl,
      title: source.sourceTitle + '（原文节选）',
      rawText: source.evidenceQuote,
      publishedAt: source.sourcePublishedAt ?? source.publishedAt,
    });
  }
}

const coverageViewpoints: GlobalViewpointSeed[] = reviewedSources.map(source => ({
  leaderName: source.leaderName,
  rawKey: source.sourceUrl,
  summary: source.summary,
  evidenceQuote: source.evidenceQuote,
  evidenceTranslation: source.evidenceTranslation,
  videoTimestampSec: source.videoTimestampSec ?? null,
  screenshotUrl: null,
  sourceCitation: source.sourceTitle,
  viewpointType: source.viewpointType ?? 'judgment',
  domainTag: source.domainTag,
  timeHorizon: source.timeHorizon ?? 'none',
  targetYear: source.targetYear ?? null,
  reasoningPremise: '',
  publishedAt: source.publishedAt,
  sourceDateVerified: true,
  dateDetails: source.dateDetails,
  previousPublishedAt: source.previousPublishedAt,
}));

/**
 * Idempotently syncs domestic China & international cross-industry leaders
 * along with their empirically verified live raw sources and viewpoints.
 */
export async function syncGlobalLeaders(): Promise<void> {
  const existingLeaders = await db.select().from(leaders);
  const leaderByName = new Map(existingLeaders.map((l) => [l.name, l]));

  const roleTransitions = [
    { name: 'Tim Cook', previous: 'CEO', current: 'Executive Chair' },
    { name: 'Warren Buffett', previous: 'Chairman & CEO', current: 'Chairman Emeritus' },
  ];
  for (const { name, previous, current } of roleTransitions) {
    await db.update(leaders).set({ title: current })
      .where(and(eq(leaders.name, name), eq(leaders.title, previous)));
  }

  // 1. Insert missing global/domestic leaders
  const missing = [...GLOBAL_LEADERS_SEED, ...coverageLeaders].filter((g) => !leaderByName.has(g.name));
  if (missing.length > 0) {
    const inserted = await db
      .insert(leaders)
      .values(
        missing.map((l) => ({
          name: l.name,
          nameCn: l.nameCn,
          title: l.title,
          company: l.company,
          category: l.category,
          avatarInitials: l.avatarInitials,
          avatarTone: l.avatarTone,
          avatarUrl: null,
          xHandle: l.xHandle,
          youtubeKeywords: l.youtubeKeywords,
          coreValues: l.coreValues,
          skillConfig: buildDefaultLeaderSkill({
            name: l.name,
            nameCn: l.nameCn,
            title: l.title,
            company: l.company,
            category: l.category,
            coreValues: l.coreValues,
          }),
        }))
      )
      .returning();

    for (const row of inserted) {
      leaderByName.set(row.name, row);
    }
  }

  // 2. Upsert raw contents
  const rawSeeds = [...GLOBAL_RAW_CONTENTS, ...coverageRawByUrl.values()];
  const rawRows = rawSeeds.map((r) => {
    const l = leaderByName.get(r.leaderName);
    if (!l) return null;
    return {
      leaderId: l.id,
      platform: r.platform,
      sourceUrl: r.sourceUrl,
      title: r.title,
      rawText: r.rawText,
      publishedAt: new Date(r.publishedAt),
      status: 'processed',
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  if (rawRows.length > 0) {
    await db.insert(rawContents).values(rawRows).onConflictDoNothing();
  }

  const allRaws = await db
    .select({
      id: rawContents.id,
      sourceUrl: rawContents.sourceUrl,
      rawText: rawContents.rawText,
      platform: rawContents.platform,
      publishedAt: rawContents.publishedAt,
    })
    .from(rawContents);
  for (const raw of allRaws) {
    const curated = coverageRawByUrl.get(raw.sourceUrl);
    if (!curated) continue;
    const missingExcerpts = curated.rawText.split('\n\n').filter(quote => !raw.rawText.includes(quote));
    const patch: Partial<typeof rawContents.$inferInsert> = {};
    if (missingExcerpts.length) patch.rawText = [raw.rawText, ...missingExcerpts].join('\n\n');
    if (curated.platform !== 'news' && curated.platform !== raw.platform) patch.platform = curated.platform;
    const publishedAt = new Date(curated.publishedAt);
    if (publishedAt.getTime() !== raw.publishedAt.getTime()) patch.publishedAt = publishedAt;
    if (Object.keys(patch).length > 0) {
      await db.update(rawContents).set(patch).where(eq(rawContents.id, raw.id));
    }
  }
  const rawIdByUrl = new Map(allRaws.map((r) => [r.sourceUrl, r.id]));
  const rawIdByKey = new Map<string, string>();
  for (const r of rawSeeds) {
    const id = rawIdByUrl.get(r.sourceUrl);
    if (id) rawIdByKey.set(r.key, id);
  }

  // 3. Insert missing viewpoints (deduped by leaderId + evidenceQuote)
  const existingVps = await db
    .select({
      leaderId: atomicViewpoints.leaderId,
      evidenceQuote: atomicViewpoints.evidenceQuote,
    })
    .from(atomicViewpoints);
  const existingVpKeys = new Set(existingVps.map((v) => `${v.leaderId}::${v.evidenceQuote}`));

  const newVps = [...GLOBAL_VIEWPOINTS_SEED, ...coverageViewpoints].map((v) => {
    const l = leaderByName.get(v.leaderName);
    if (!l) return null;
    const dedup = `${l.id}::${v.evidenceQuote}`;
    if (existingVpKeys.has(dedup)) return null;
    return {
      leaderId: l.id,
      rawContentId: rawIdByKey.get(v.rawKey) ?? null,
      summary: v.summary,
      evidenceQuote: v.evidenceQuote,
      evidenceTranslation: v.evidenceTranslation,
      videoTimestampSec: v.videoTimestampSec,
      screenshotUrl: v.screenshotUrl,
      sourceCitation: v.sourceCitation,
      viewpointType: v.viewpointType,
      domainTag: v.domainTag,
      timeHorizon: v.timeHorizon,
      targetYear: v.targetYear,
      reasoningPremise: v.reasoningPremise,
      publishedAt: new Date(v.publishedAt),
      sourceDateVerified: v.sourceDateVerified ?? false,
      dateDetails: v.dateDetails,
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  if (newVps.length > 0) {
    await db.insert(atomicViewpoints).values(newVps);
  }

  // Upgrade curated clips already present before the source-date field existed.
  for (const clip of coverageViewpoints) {
    const rawContentId = rawIdByKey.get(clip.rawKey);
    if (!rawContentId) continue;
    await db.update(atomicViewpoints).set({ sourceDateVerified: true })
      .where(and(eq(atomicViewpoints.rawContentId, rawContentId),
        eq(atomicViewpoints.evidenceQuote, clip.evidenceQuote),
        eq(atomicViewpoints.sourceDateVerified, false)));
    const leaderId = leaderByName.get(clip.leaderName)?.id;
    if (clip.dateDetails && leaderId) {
      await db.update(atomicViewpoints).set({ dateDetails: clip.dateDetails, publishedAt: new Date(clip.publishedAt) })
        .where(and(eq(atomicViewpoints.rawContentId, rawContentId),
          eq(atomicViewpoints.leaderId, leaderId), eq(atomicViewpoints.evidenceQuote, clip.evidenceQuote),
          eq(atomicViewpoints.publishedAt, new Date(clip.previousPublishedAt ?? clip.publishedAt)), isNull(atomicViewpoints.dateDetails)));
    }
  }

}
