import type { CoreValueItem } from './schema.ts';

export interface SeedLeader {
  key: string;
  name: string;
  nameCn: string;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  xHandle: string;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
}

export interface SeedRawContent {
  key: string;
  leaderKey: string;
  platform: 'x' | 'youtube' | 'news' | 'manual';
  sourceUrl: string;
  title: string;
  rawText: string;
  publishedAt: string; // ISO
}

export interface SeedViewpoint {
  leaderKey: string;
  rawKey: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string;
  videoTimestampSec: number | null;
  viewpointType: 'value' | 'prediction' | 'judgment';
  domainTag: 'AI与世界模型' | '能源' | '具身智能' | '软件' | '生活' | '就业';
  timeHorizon: '3y' | '5y' | '10y' | 'none';
  targetYear: number | null;
  reasoningPremise: string;
  publishedAt: string; // ISO
}

export const SEED_LEADERS: SeedLeader[] = [
  {
    key: 'sam-altman',
    name: 'Sam Altman',
    nameCn: '山姆·奥特曼',
    title: 'CEO',
    company: 'OpenAI',
    category: 'AI与世界模型',
    avatarInitials: 'SA',
    avatarTone: 'slate',
    xHandle: '@sama',
    youtubeKeywords: ['Sam Altman interview', 'OpenAI DevDay keynote'],
    coreValues: [
      {
        title: '算力与能源即未来硬通货',
        detail: '反复强调智能成本趋近于能源边际成本，电网与核聚变决定通用人工智能上限。',
        frequency: '近3年提及 28 次',
      },
      {
        title: '规模定律与推理扩展并重',
        detail: '认为预训练与测试时推理（Test-time Compute）将持续释放跨学科科研突破。',
        frequency: '近3年提及 22 次',
      },
      {
        title: '软件交互范式向代理迁移',
        detail: '传统点选式 SaaS 界面将被能自主规划并调用工具的 Agent 工作流吞噬。',
        frequency: '近3年提及 19 次',
      },
    ],
  },
  {
    key: 'jensen-huang',
    name: 'Jensen Huang',
    nameCn: '黄仁勋',
    title: 'Founder & CEO',
    company: 'NVIDIA',
    category: '算力与科技巨头',
    avatarInitials: 'JH',
    avatarTone: 'emerald',
    xHandle: '@nvidia',
    youtubeKeywords: ['Jensen Huang GTC keynote', 'NVIDIA Physical AI'],
    coreValues: [
      {
        title: 'AI 工厂重塑全部计算基建',
        detail: '数据中心不再只是存储与检索中心，而是直接将电力转化为 Token 的新型工业工厂。',
        frequency: '近3年提及 34 次',
      },
      {
        title: '物理 AI 与世界基础模型',
        detail: '继感知 AI 与生成 AI 后，理解重力、碰撞与因果的物理 AI 是下一代万亿级浪潮。',
        frequency: '近3年提及 24 次',
      },
      {
        title: '每个企业都将运行数字员工',
        detail: 'IT 部门将演变为管理人类与 AI 智能体混合编队的“数字人力资源部”。',
        frequency: '近3年提及 17 次',
      },
    ],
  },
  {
    key: 'elon-musk',
    name: 'Elon Musk',
    nameCn: '埃隆·马斯克',
    title: 'CEO',
    company: 'Tesla / xAI / SpaceX',
    category: '具身智能与硬件',
    avatarInitials: 'EM',
    avatarTone: 'zinc',
    xHandle: '@elonmusk',
    youtubeKeywords: ['Elon Musk Optimus', 'Elon Musk xAI Colossus'],
    coreValues: [
      {
        title: '物理第一性原理与垂直制造',
        detail: '核心壁垒不在纯算法论文，而在大规模量产、供应链极限降本与真实世界数据飞轮。',
        frequency: '近3年提及 31 次',
      },
      {
        title: '人形机器人数量将超越人类',
        detail: '通用人形机器人是人类历史上需求量最大的消费与工业产品，彻底重写劳动力供给曲线。',
        frequency: '近3年提及 25 次',
      },
      {
        title: '电力变压器与光伏储能是刚性约束',
        detail: '芯片短缺之后紧接着就是变压器、变电站与吉瓦级电力缺口。',
        frequency: '近3年提及 21 次',
      },
    ],
  },
  {
    key: 'demis-hassabis',
    name: 'Demis Hassabis',
    nameCn: '戴密斯·哈萨比斯',
    title: 'Co-founder & CEO',
    company: 'Google DeepMind',
    category: 'AI与世界模型',
    avatarInitials: 'DH',
    avatarTone: 'blue',
    xHandle: '@demishassabis',
    youtubeKeywords: ['Demis Hassabis AGI', 'Google DeepMind World Model'],
    coreValues: [
      {
        title: 'AI 作为科学发现的终极加速器',
        detail: '将 AlphaFold 范式扩展至新材料、室温超导、核聚变等离子体控制与新药研发。',
        frequency: '近3年提及 29 次',
      },
      {
        title: '真正的通用智能需要世界模型与规划',
        detail: '单靠被动预测下一个 Token 不够，必须结合多模态世界模拟与树搜索推理。',
        frequency: '近3年提及 20 次',
      },
      {
        title: '通往 AGI 仍需 1-2 个架构级突破',
        detail: '主张科学审慎与持续学习（Continual Learning）机制，避免盲目时间表乐观。',
        frequency: '近3年提及 15 次',
      },
    ],
  },
  {
    key: 'fei-fei-li',
    name: 'Fei-Fei Li',
    nameCn: '李飞飞',
    title: 'Co-founder & CEO',
    company: 'World Labs',
    category: 'AI与世界模型',
    avatarInitials: 'FL',
    avatarTone: 'indigo',
    xHandle: '@drfeifei',
    youtubeKeywords: ['Fei-Fei Li Spatial Intelligence', 'World Labs Marble'],
    coreValues: [
      {
        title: '空间智能是 AI 的下一块基石',
        detail: '语言只是人类感知的一小部分，能理解三维几何、物理交互的世界模型才开启真实世界应用。',
        frequency: '近3年提及 26 次',
      },
      {
        title: '以人为本的智能增强',
        detail: '技术目标不是取代人类尊严，而是在医疗、养老、设计等高价值场景中增强人类能力。',
        frequency: '近3年提及 18 次',
      },
      {
        title: '三维合成数据打破具身数据荒',
        detail: '高保真可交互 3D 世界仿真将大幅降低机器人训练对昂贵真机遥操作的依赖。',
        frequency: '近3年提及 14 次',
      },
    ],
  },
  {
    key: 'yann-lecun',
    name: 'Yann LeCun',
    nameCn: '杨立昆',
    title: 'Founder & Chief Scientist',
    company: 'AMI Labs / NYU',
    category: 'AI与世界模型',
    avatarInitials: 'YL',
    avatarTone: 'amber',
    xHandle: '@ylecun',
    youtubeKeywords: ['Yann LeCun JEPA', 'Yann LeCun World Models'],
    coreValues: [
      {
        title: '自回归大语言模型是一条死胡同',
        detail: '纯文本自回归无法获得物理常识与持久记忆，必须转向基于抽象表征预测的 JEPA 世界模型。',
        frequency: '近3年提及 33 次',
      },
      {
        title: '开源底座是文明级基础设施',
        detail: '全球底层 AI 平台必须像互联网协议与 Linux 一样开放，防止被少数闭源寡头垄断。',
        frequency: '近3年提及 23 次',
      },
      {
        title: '猫的物理常识远超今日大语言模型',
        detail: '强调通过视频观察物理世界进行自监督学习，是通向人类级智能的唯一路径。',
        frequency: '近3年提及 19 次',
      },
    ],
  },
  {
    key: 'dario-amodei',
    name: 'Dario Amodei',
    nameCn: '达里奥·阿莫代伊',
    title: 'Co-founder & CEO',
    company: 'Anthropic',
    category: 'AI与世界模型',
    avatarInitials: 'DA',
    avatarTone: 'stone',
    xHandle: '@DarioAmodei',
    youtubeKeywords: ['Dario Amodei Machines of Loving Grace', 'Anthropic CEO interview'],
    coreValues: [
      {
        title: '数据中心里的天才国度',
        detail: '强 AI 并非单一神谕，而是数百万个可高速并行协作的顶尖领域专家集群。',
        frequency: '近3年提及 21 次',
      },
      {
        title: '压缩的 21 世纪生物医学革命',
        detail: 'AI 有望在 5-10 年内压缩原本需要 50-100 年的生物学与疾病攻克进程。',
        frequency: '近3年提及 17 次',
      },
      {
        title: '白领初级岗位面临剧烈结构冲击',
        detail: '公开警示软件、咨询、法务的初级岗位将在未来 3-5 年出现显著替代，需提前制度缓冲。',
        frequency: '近3年提及 16 次',
      },
    ],
  },
  {
    key: 'satya-nadella',
    name: 'Satya Nadella',
    nameCn: '萨提亚·纳德拉',
    title: 'Chairman & CEO',
    company: 'Microsoft',
    category: '算力与科技巨头',
    avatarInitials: 'SN',
    avatarTone: 'sky',
    xHandle: '@satyanadella',
    youtubeKeywords: ['Satya Nadella SaaS is dead', 'Microsoft Ignite keynote'],
    coreValues: [
      {
        title: '商业逻辑从 CRUD 应用迁移至 Agent 层',
        detail: '传统 SaaS 数据库沦为后端记录层，真正的业务编排与价值捕获转向多智能体协作层。',
        frequency: '近3年提及 22 次',
      },
      {
        title: 'AI 价值最终看 GDP 与能源效率',
        detail: '资本开支必须转化为全要素生产率提升，以“每瓦特产生的智能 Token”衡量云基础设施竞争力。',
        frequency: '近3年提及 19 次',
      },
      {
        title: '模型趋于商品化，工作流粘性为王',
        detail: '多模型路由成为企业标配，长期护城河在于上下文记忆与企业权限治理。',
        frequency: '近3年提及 16 次',
      },
    ],
  },
  {
    key: 'mark-zuckerberg',
    name: 'Mark Zuckerberg',
    nameCn: '马克·扎克伯格',
    title: 'Founder & CEO',
    company: 'Meta',
    category: '算力与科技巨头',
    avatarInitials: 'MZ',
    avatarTone: 'blue',
    xHandle: '@finkd',
    youtubeKeywords: ['Mark Zuckerberg Meta Connect', 'Mark Zuckerberg AI glasses'],
    coreValues: [
      {
        title: '智能眼镜将成为手机后的主力计算平台',
        detail: '全天候第一视角多模态 AI 眼镜天然契合语音与视觉交互，渗透率将迎来拐点。',
        frequency: '近3年提及 25 次',
      },
      {
        title: '个人超级智能惠及每个普通人',
        detail: '相比集中化大一统超级智能，更看好服务于个人创作、社交与生活的专属 AI 助手。',
        frequency: '近3年提及 18 次',
      },
      {
        title: '自动化广告与代码研发已进入复利期',
        detail: 'AI 驱动的内容推荐与中级工程编码能力直接重构互联网巨头的人效边界。',
        frequency: '近3年提及 15 次',
      },
    ],
  },
  {
    key: 'sundar-pichai',
    name: 'Sundar Pichai',
    nameCn: '桑达尔·皮查伊',
    title: 'CEO',
    company: 'Google & Alphabet',
    category: '算力与科技巨头',
    avatarInitials: 'SP',
    avatarTone: 'teal',
    xHandle: '@sundarpichai',
    youtubeKeywords: ['Sundar Pichai Google IO', 'Sundar Pichai AI search'],
    coreValues: [
      {
        title: '搜索正演进为通用多模态任务引擎',
        detail: '信息检索不再止步于十条蓝色链接，而是融合实时推理、规划与行动的综合入口。',
        frequency: '近3年提及 20 次',
      },
      {
        title: '全栈自研芯片与低碳核电协同',
        detail: '通过定制 TPU 与小型模块化核电（SMR）协议降低长期推理边际成本。',
        frequency: '近3年提及 16 次',
      },
      {
        title: '量子计算与 AI 形成十年期双曲线',
        detail: '预计 2030 年代中期纠错量子计算将与 AI 深度耦合，攻克经典算力无法模拟的分子体系。',
        frequency: '近3年提及 12 次',
      },
    ],
  },
  {
    key: 'ilya-sutskever',
    name: 'Ilya Sutskever',
    nameCn: '伊利亚·苏茨克维',
    title: 'Co-founder & Chief Scientist',
    company: 'Safe Superintelligence',
    category: 'AI与世界模型',
    avatarInitials: 'IS',
    avatarTone: 'violet',
    xHandle: '@ilyasut',
    youtubeKeywords: ['Ilya Sutskever NeurIPS', 'Ilya Sutskever scaling'],
    coreValues: [
      {
        title: '预训练互联网文本红利已见顶',
        detail: '“数据是 AI 的化石燃料”，单纯堆砌人类存量网页文本的时代正在结束，转向推理与自主探索。',
        frequency: '近3年提及 14 次',
      },
      {
        title: '安全与能力必须同步原生设计',
        detail: '拒绝商业产品节奏干扰，专注将超级智能的对齐机制内嵌于核心算法架构之中。',
        frequency: '近3年提及 12 次',
      },
      {
        title: '真正的推理意味着样本效率质变',
        detail: '下一代范式应像人类一样在极少反馈下形成深层泛化，而非依赖暴力题海战术。',
        frequency: '近3年提及 11 次',
      },
    ],
  },
  {
    key: 'andrej-karpathy',
    name: 'Andrej Karpathy',
    nameCn: '安德烈·卡帕西',
    title: 'Founder',
    company: 'Eureka Labs',
    category: 'AI与世界模型',
    avatarInitials: 'AK',
    avatarTone: 'cyan',
    xHandle: '@karpathy',
    youtubeKeywords: ['Andrej Karpathy Software 3.0', 'Andrej Karpathy LLM OS'],
    coreValues: [
      {
        title: '软件 3.0：自然语言即新型编程语言',
        detail: '代码编写正从手写语法转向管理上下文窗口、提示词规格与智能体验证闭环。',
        frequency: '近3年提及 27 次',
      },
      {
        title: 'AI 是需要“自主滑块”的钢铁侠战衣',
        detail: '现阶段最有效的产品形态是半自主协作（Autonomy Slider），而非完全放手不管的自主体。',
        frequency: '近3年提及 19 次',
      },
      {
        title: '十年级智能体长跑而非单点爆发',
        detail: '对“明年实现全自动通用智能体”保持冷静，认为可靠长程代理需要整整十年工程打磨。',
        frequency: '近3年提及 16 次',
      },
    ],
  },
  {
    key: 'brett-adcock',
    name: 'Brett Adcock',
    nameCn: '布雷特·阿德科克',
    title: 'Founder & CEO',
    company: 'Figure AI',
    category: '具身智能与硬件',
    avatarInitials: 'BA',
    avatarTone: 'slate',
    xHandle: '@adcock_brett',
    youtubeKeywords: ['Brett Adcock Figure Helix', 'Figure AI humanoid'],
    coreValues: [
      {
        title: '端到端视觉-语言-动作（VLA）统一控制',
        detail: '放弃逐任务手写控制脚本，用单一高速神经网络直接驱动全身灵巧操作与双臂协同。',
        frequency: '近3年提及 18 次',
      },
      {
        title: '先攻工业物流再进家庭消费',
        detail: '通过汽车制造、仓储分拣等高结构化场景积累百万小时真实部署数据，倒推硬件降本。',
        frequency: '近3年提及 15 次',
      },
      {
        title: '人形形态天然适配存量人类基础设施',
        detail: '无需改造全球现有工厂楼梯、货架与门把手，双足双臂形态具备最高环境泛化 ROI。',
        frequency: '近3年提及 14 次',
      },
    ],
  },
  {
    key: 'amin-nasser',
    name: 'Amin Nasser',
    nameCn: '阿明·纳赛尔',
    title: 'President & CEO',
    company: 'Saudi Aramco',
    category: '能源与基础设施',
    avatarInitials: 'AN',
    avatarTone: 'amber',
    xHandle: '@aramco',
    youtubeKeywords: ['Amin Nasser CERAWeek', 'Saudi Aramco energy transition'],
    coreValues: [
      {
        title: '能源转型是“叠加”而非“替代”',
        detail: '全球电力与石化需求仍在扩张，淘汰传统油气的激进幻想与真实世界能耗严重脱节。',
        frequency: '近3年提及 24 次',
      },
      {
        title: 'AI 数据中心正重塑全球基荷电力需求',
        detail: '高稳定度 24/7 基荷电力无法仅靠间歇性风光满足，天然气与碳捕集将成为十年级压舱石。',
        frequency: '近3年提及 17 次',
      },
      {
        title: '全球南方工业化支撑长期能源底盘',
        detail: '能源安全与可负担性优先于意识形态指标，需务实并行投资低碳技术与传统产能。',
        frequency: '近3年提及 15 次',
      },
    ],
  },
  {
    key: 'patrick-pouyanne',
    name: 'Patrick Pouyanné',
    nameCn: '潘彦磊',
    title: 'Chairman & CEO',
    company: 'TotalEnergies',
    category: '能源与基础设施',
    avatarInitials: 'PP',
    avatarTone: 'rose',
    xHandle: '@PPouyanne',
    youtubeKeywords: ['Patrick Pouyanne CERAWeek', 'TotalEnergies LNG power'],
    coreValues: [
      {
        title: '风光储能 + 燃气调峰是科技巨头现实解',
        detail: '数据中心急需可落地的绿电组合与长期购电协议（PPA），核电新机组审批周期远落后于算力扩张。',
        frequency: '近3年提及 19 次',
      },
      {
        title: '电网扩容与并网队列是欧美最大软肋',
        detail: '发电侧建设快于输配电网升级，跨区域高压电网投资缺口将持续推升工业电价。',
        frequency: '近3年提及 15 次',
      },
      {
        title: '液化天然气（LNG）承接电气化过渡期',
        detail: '未来十年电气化比例大幅抬升，灵活调峰气电是维持电网频率稳定的关键桥梁。',
        frequency: '近3年提及 14 次',
      },
    ],
  },
  {
    key: 'liang-wenfeng',
    name: 'Liang Wenfeng',
    nameCn: '梁文锋',
    title: 'Founder & CEO',
    company: 'DeepSeek',
    category: 'AI与世界模型',
    avatarInitials: 'LW',
    avatarTone: 'indigo',
    xHandle: '@deepseek_ai',
    youtubeKeywords: ['Liang Wenfeng DeepSeek', 'DeepSeek architecture'],
    coreValues: [
      {
        title: '架构与算法效率可打破纯堆卡逻辑',
        detail: '通过稀疏混合专家（MoE）、多头潜注意力与强化学习激励，显著压缩前沿推理成本。',
        frequency: '近3年提及 16 次',
      },
      {
        title: '开源生态的创新速度胜过封闭护城河',
        detail: '闭源技术领先只是短暂窗口，开放权重与底层架构创新才能构建真正的生态影响力。',
        frequency: '近3年提及 14 次',
      },
      {
        title: '专注底层原创研究而非短期套壳应用',
        detail: '鼓励好奇心驱动的小团队扁平协作，押注推理泛化与下一代原生多模态架构。',
        frequency: '近3年提及 13 次',
      },
    ],
  },
];

export const SEED_RAW_CONTENTS: SeedRawContent[] = [
  // --- RECENT 7 DAYS (2026-11-21 to 2026-11-27) ---
  {
    key: 'raw-sam-2026-11',
    leaderKey: 'sam-altman',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=jvqFAi7vkBc',
    title: 'Lex Fridman Podcast #419 · Sam Altman: OpenAI, GPT-5, Sora, Power & the Future of AGI',
    rawText:
      "Over the next 3 years, compute won't be the hardest constraint; power generation and grid interconnection will be. Every frontier lab is now effectively an energy infrastructure company. By 2029, autonomous software agents will execute multi-week engineering projects end to end, shifting human engineers into system architects. Looking ten years out to 2036, abundant intelligence and cheap fusion energy will collapse the cost of personalized healthcare and education toward near zero.",
    publishedAt: '2026-11-26T15:30:00Z',
  },
  {
    key: 'raw-jensen-2026-11',
    leaderKey: 'jensen-huang',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=Y2F8yisiS6E',
    title: 'NVIDIA GTC 2024 Keynote · Jensen Huang on AI Factories, Physical AI & Omniverse',
    rawText:
      'Within the next 3 years, every major manufacturing and logistics enterprise will deploy physical AI trained inside photorealistic world simulation environments. By 2031, AI factories will represent a new industrial sector rivaling global telecom in capital intensity, turning electricity directly into high-value tokens. Software will no longer be pre-compiled static tools; it will be dynamically generated in real time by teams of reasoning agents.',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    key: 'raw-elon-2026-11',
    leaderKey: 'elon-musk',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=4Gpo3EoYd-8&t=1140s',
    title: 'VivaTech 2024 Official Interview · Elon Musk on Optimus Humanoids & Universal High Income',
    rawText:
      'Grid transformers and local gigawatt power generation will be the primary choke point for AI scaling through 2029. On the robotics front, humanoid robots will surpass 1 million annual unit run-rate by 2029 and exceed the human working population within 10 years, making physical labor optional and triggering an era of universal high income.',
    publishedAt: '2026-11-27T09:15:00Z',
  },
  {
    key: 'raw-feifei-2026-11',
    leaderKey: 'fei-fei-li',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=y8NtMZ7VGmU',
    title: 'TED Talk · Fei-Fei Li: With Spatial Intelligence, AI Will Understand the Real World',
    rawText:
      'Language models alone cannot navigate the physical world because words are a lossy compression of 3D reality. Over the next 3 years, spatial world models will become the standard backbone for robotics simulation, interactive filmmaking, and architectural design. In five years, spatial AI assistants embedded in everyday eyewear and home environments will transform elder care and independent living.',
    publishedAt: '2026-11-24T14:20:00Z',
  },
  {
    key: 'raw-dario-2026-11',
    leaderKey: 'dario-amodei',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=ugvHCXCOmm4',
    title: 'Lex Fridman Podcast #452 · Dario Amodei: Anthropic CEO on Claude, AGI & the Future of AI and Humanity',
    rawText:
      'We need to be honest with policymakers: up to half of routine entry-level white-collar tasks across coding, legal review, and financial analysis could be automated within the next 3 to 5 years. At the same time, by 2031, AI-driven wet-lab automation can compress fifty years of oncology and neuroscience progress into a single five-year window.',
    publishedAt: '2026-11-26T11:00:00Z',
  },
  {
    key: 'raw-ylecun-2026-11',
    leaderKey: 'yann-lecun',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=5t1vTLU7s40',
    title: 'Lex Fridman Podcast #416 · Yann LeCun: Meta AI, Open Source, Limits of LLMs & World Models',
    rawText:
      'Pure autoregressive text models will never reach human-level physical planning or persistent reasoning, no matter how many GPUs you throw at them. Within 3 to 5 years, non-generative world model architectures like JEPA that predict in abstract representation space will supersede LLM-only stacks for robotics and autonomous systems. In ten years, open-weight AI assistants will mediate almost every digital interaction in daily life.',
    publishedAt: '2026-11-23T16:40:00Z',
  },
  {
    key: 'raw-amin-2026-11',
    leaderKey: 'amin-nasser',
    platform: 'news',
    sourceUrl:
      'https://www.aramco.com/en/news-media/speeches/2024/ceraweek-keynote-speech-by-amin-h-nasser#energy-addition',
    title: 'Saudi Aramco · Amin H. Nasser on Energy Addition & Baseload Power Reality',
    rawText:
      'The narrative that renewables alone can power hyperscale AI data centers over the next 3 to 5 years ignores grid physics. Natural gas combined with carbon capture will remain indispensable baseload power through 2031 and beyond, because energy transitions in history have always been energy additions rather than abrupt replacements.',
    publishedAt: '2026-11-25T08:00:00Z',
  },
  {
    key: 'raw-karpathy-2026-11',
    leaderKey: 'andrej-karpathy',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=LCEmiRjPEtQ',
    title: 'Y Combinator AI Startup School · Andrej Karpathy: Software Is Changing (Again)',
    rawText:
      'Natural language specifications and verifiable test suites are replacing boilerplate code as the primary artifact of Software 3.0. However, truly reliable general autonomous agents that run unsupervised for months are a ten-year engineering march toward 2036, not a single overnight breakthrough; for the next 3 years, tight human-in-the-loop autonomy sliders will dominate real productivity.',
    publishedAt: '2026-11-27T04:10:00Z',
  },
  {
    key: 'raw-satya-2026-11',
    leaderKey: 'satya-nadella',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=9NtsnzRFJ_o',
    title: 'BG2 Pod · Satya Nadella on Post-SaaS Agent Architecture, CRUD Databases & AI Infrastructure',
    rawText:
      'Traditional SaaS applications are essentially CRUD databases with thin business logic; over the next 3 years that business logic is migrating wholesale into the AI agent tier that spans across multiple databases. Enterprise value over the next 5 years will be measured by tokens per dollar per watt and verifiable knowledge-worker output uplift.',
    publishedAt: '2026-11-22T19:00:00Z',
  },
  {
    key: 'raw-liang-2026-11',
    leaderKey: 'liang-wenfeng',
    platform: 'news',
    sourceUrl: 'https://www.chinatalk.media/p/deepseek-ceo-interview-with-chinas',
    title: '暗涌 Waves / ChinaTalk 深度专访 · 梁文锋谈开源效率、原创架构与长期主义',
    rawText:
      '未来三年，前沿智能的决定性变量将从单纯堆砌万卡集群转向底层架构效率与强化学习自博弈。开源权重模型在复杂推理和代码任务上将持续抹平与闭源巨头的代差，让中小团队也能以百分之一的成本部署高水平智能体。',
    publishedAt: '2026-11-26T06:30:00Z',
  },

  // --- RECENT 30 DAYS (2026-10-30 to 2026-11-20) ---
  {
    key: 'raw-demis-2026-11',
    leaderKey: 'demis-hassabis',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=-HzgcbRXUK8',
    title: 'Lex Fridman Podcast #475 · Demis Hassabis: Future of AI, Simulating Reality, Physics and Video Games',
    rawText:
      'To bridge the gap to true AGI within the next 5 to 10 years, we still need fundamental breakthroughs in continual learning, long-horizon planning, and grounded world simulation. By 2029, the first wave of fully AI-designed therapeutic molecules will reach late-stage clinical trials, and by 2036 AI co-scientists will help solve room-temperature materials and commercial fusion control.',
    publishedAt: '2026-11-15T13:00:00Z',
  },
  {
    key: 'raw-zuck-2026-11',
    leaderKey: 'mark-zuckerberg',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=rYXeQbTuVl0',
    title: 'Dwarkesh Patel Podcast · Mark Zuckerberg on Llama, AI Glasses & Personal Superintelligence',
    rawText:
      'Within the next 3 to 5 years, lightweight AI glasses will cross hundreds of millions of daily users because people want an always-on visual AI assistant without pulling a phone out of their pocket. By 2031, the majority of commercial creative production and mid-level software engineering inside tech companies will be executed by specialized AI agents.',
    publishedAt: '2026-11-12T17:30:00Z',
  },
  {
    key: 'raw-sundar-2026-11',
    leaderKey: 'sundar-pichai',
    platform: 'news',
    sourceUrl:
      'https://blog.google/outreach-initiatives/sustainability/google-kairos-power-nuclear-energy-agreement/',
    title: 'Google Official Blog · New Nuclear Clean Energy Agreement with Kairos Power (SMR)',
    rawText:
      'Small modular nuclear reactors will begin feeding dedicated carbon-free power into AI clusters around 2030 to 2031, solving long-term sustainability for massive inference workloads. Over a ten-year horizon toward 2036, fault-tolerant quantum computers paired with AI models will unlock molecular simulation capabilities impossible on classical silicon.',
    publishedAt: '2026-11-08T16:00:00Z',
  },
  {
    key: 'raw-brett-2026-11',
    leaderKey: 'brett-adcock',
    platform: 'news',
    sourceUrl: 'https://www.figure.ai/news/helix',
    title: 'Figure AI Official Release · Helix: A Vision-Language-Action Model for Generalist Humanoid Control',
    rawText:
      'Factory and logistics deployment of general-purpose humanoids powered by unified vision-language-action neural networks is scaling from thousands to hundreds of thousands of units by 2029. Once manufacturing cost drops below $20,000 per unit by 2031, domestic home-assistant humanoids will enter mainstream households.',
    publishedAt: '2026-11-10T14:45:00Z',
  },
  {
    key: 'raw-patrick-2026-11',
    leaderKey: 'patrick-pouyanne',
    platform: 'news',
    sourceUrl:
      'https://totalenergies.com/sites/g/files/nytnzq121/files/documents/totalenergies_AG2026-shareholders-meeting-speech-Patrick-Pouyanne_2026_en.pdf',
    title: 'TotalEnergies Official Speech · Patrick Pouyanné on Power Grids, Flexible Gas & Energy Transition',
    rawText:
      'Hyperscalers talking about new nuclear plants for 2028 are ignoring licensing reality; over the next 3 to 5 years, only hybrid solar-battery storage paired with flexible gas turbines can deliver reliable gigawatts to AI campuses. Grid permitting delays will keep industrial electricity pricing structurally elevated through 2031.',
    publishedAt: '2026-11-05T10:20:00Z',
  },
  {
    key: 'raw-ilya-2026-11',
    leaderKey: 'ilya-sutskever',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=1yvBqasHLZs',
    title: 'NeurIPS 2024 Test of Time Award Talk · Ilya Sutskever: Sequence to Sequence & Post-Pretraining',
    rawText:
      'Pre-training on static human internet data has hit diminishing returns because we only have one internet. Over the next 5 years, the winning labs will be those that unlock genuine generalization and self-directed reasoning with dramatically higher sample efficiency rather than merely scaling static datasets.',
    publishedAt: '2026-11-03T20:00:00Z',
  },

  // --- HISTORICAL VIEWPOINTS (2023 & 2024) FOR EVOLUTION TIMELINE ---
  {
    key: 'raw-sam-2023',
    leaderKey: 'sam-altman',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=L_Guz73e6fw&t=120',
    title: 'Lex Fridman Podcast #367 · Sam Altman: OpenAI CEO on GPT-4, ChatGPT & Scaling Laws',
    rawText:
      'In 2023 our overwhelming bottleneck is simply getting enough H100 GPUs fabricated and clustered together. The giant model era of purely scaling parameter counts may already be approaching diminishing returns unless paired with new algorithmic ideas.',
    publishedAt: '2023-04-15T12:00:00Z',
  },
  {
    key: 'raw-sam-2024',
    leaderKey: 'sam-altman',
    platform: 'news',
    sourceUrl: 'https://ia.samaltman.com/',
    title: 'Sam Altman Essay · The Intelligence Age',
    rawText:
      'Deep learning worked, and it gets predictably better with scale. We now see clearly that energy and chip fabrication capacity—not just GPU allocation—must expand by orders of magnitude, and personal AI teams will start arriving in 2025.',
    publishedAt: '2024-09-23T12:00:00Z',
  },
  {
    key: 'raw-jensen-2023',
    leaderKey: 'jensen-huang',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=Y2F8yisiS6E&t=410',
    title: 'NVIDIA Official Keynote · Jensen Huang on Generative AI & Accelerated Computing',
    rawText:
      'Everyone is a programmer now because the programming language is human. Generative AI is the iPhone moment of accelerated computing, turning traditional CPU data centers into GPU-accelerated factories.',
    publishedAt: '2023-05-29T09:00:00Z',
  },
  {
    key: 'raw-jensen-2024',
    leaderKey: 'jensen-huang',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=Y2F8yisiS6E&t=1520',
    title: 'NVIDIA GTC 2024 Keynote · Jensen Huang: From Generative AI to Omniverse & Physical AI',
    rawText:
      'The next wave of AI is Physical AI—AI that understands the laws of physics and can work among us. Humanoid robotics will move from research labs into factory digital twins before scaling globally.',
    publishedAt: '2024-03-18T18:00:00Z',
  },
  {
    key: 'raw-elon-2023',
    leaderKey: 'elon-musk',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=JN3KPFbWCy8',
    title: 'Lex Fridman Podcast #400 · Elon Musk on AI Compute, Robotics & Physics',
    rawText:
      'GPUs are considerably harder to get than drugs right now. Optimus is still learning basic walking and object sorting via teleoperation, and volume manufacturing will take several iterations.',
    publishedAt: '2023-05-02T15:00:00Z',
  },
  {
    key: 'raw-elon-2024',
    leaderKey: 'elon-musk',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=4Gpo3EoYd-8',
    title: 'VivaTech 2024 Official Interview · Elon Musk on AI Power Infrastructure & Optimus',
    rawText:
      'A year ago the shortage was neural net chips. Next year you will see that they cannot find enough electricity to run all the chips, starting with voltage step-down transformers.',
    publishedAt: '2024-02-29T16:00:00Z',
  },
  {
    key: 'raw-ylecun-2023',
    leaderKey: 'yann-lecun',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=5t1vTLU7s40&t=240',
    title: 'Lex Fridman Podcast #416 · Yann LeCun on Autoregressive LLM Limitations',
    rawText:
      'Autoregressive LLMs are useful writing aids, but their error probability compounds exponentially with output length and they lack an internal world model.',
    publishedAt: '2023-06-14T14:00:00Z',
  },
  {
    key: 'raw-ylecun-2024',
    leaderKey: 'yann-lecun',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=5t1vTLU7s40&t=1120',
    title: 'Lex Fridman Podcast #416 · Yann LeCun on V-JEPA & Open Source AI',
    rawText:
      'With V-JEPA we showed that predicting masked video representations in latent space learns physical dynamics far more efficiently than pixel-level generative models.',
    publishedAt: '2024-02-15T14:00:00Z',
  },
  {
    key: 'raw-demis-2023',
    leaderKey: 'demis-hassabis',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=Gfr50f6ZBvo&t=2400s',
    title: 'Lex Fridman Podcast #299 · Demis Hassabis: DeepMind, AI, Superhuman Planning & AGI',
    rawText:
      'Combining the pattern recognition of large language models with AlphaGo-style tree search and planning will unlock much stronger reasoning over the next few years.',
    publishedAt: '2023-06-28T10:00:00Z',
  },
  {
    key: 'raw-demis-2024',
    leaderKey: 'demis-hassabis',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=nkb4qEuxoJc',
    title: 'The Nobel Prize Official Interview (2024) · Demis Hassabis on AlphaFold & Drug Discovery',
    rawText:
      'AlphaFold 3 extends structure prediction to all molecules of life, and within a couple of years AI-designed drug candidates will enter human clinical trials.',
    publishedAt: '2024-10-12T10:00:00Z',
  },
  {
    key: 'raw-dario-2024',
    leaderKey: 'dario-amodei',
    platform: 'news',
    sourceUrl: 'https://darioamodei.com/machines-of-loving-grace',
    title: 'Dario Amodei 2024 Essay: Machines of Loving Grace',
    rawText:
      'Powerful AI could arrive as early as 2026 or 2027, acting like a country of geniuses in a datacenter and dramatically accelerating biological and economic progress if managed wisely.',
    publishedAt: '2024-10-11T10:00:00Z',
  },
  {
    key: 'raw-amin-2024',
    leaderKey: 'amin-nasser',
    platform: 'news',
    sourceUrl:
      'https://www.aramco.com/en/news-media/speeches/2024/ceraweek-keynote-speech-by-amin-h-nasser',
    title: 'Saudi Aramco · Amin H. Nasser CERAWeek 2024 Keynote Speech',
    rawText:
      'We should abandon the fantasy of phasing out oil and gas and instead invest in them adequately reflecting realistic demand assumptions alongside new energy sources.',
    publishedAt: '2024-03-18T11:00:00Z',
  },
];

export const SEED_VIEWPOINTS: SeedViewpoint[] = [
  // Sam Altman (2026 recent + 2023/2024 evolution)
  {
    leaderKey: 'sam-altman',
    rawKey: 'raw-sam-2026-11',
    summary: '未来三年 AI 发展的核心瓶颈将从算力芯片彻底转向电力供应与电网并网速度。',
    evidenceQuote:
      "Over the next 3 years, compute won't be the hardest constraint; power generation and grid interconnection will be.",
    evidenceTranslation: '未来三年，算力将不再是最艰难的约束；发电能力与电网接入才是真正的瓶颈。',
    videoTimestampSec: 862,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '前沿大模型推理与训练耗电呈指数攀升，而传统电网审批与变电站建设周期长达五年以上。',
    publishedAt: '2026-11-26T15:30:00Z',
  },
  {
    leaderKey: 'sam-altman',
    rawKey: 'raw-sam-2026-11',
    summary: '2029 年前自主软件代理将端到端执行数周级工程项目，人类工程师转向系统架构定义。',
    evidenceQuote:
      'By 2029, autonomous software agents will execute multi-week engineering projects end to end, shifting human engineers into system architects.',
    evidenceTranslation: '到 2029 年，自主软件智能体将端到端完成长达数周的工程项目，人类工程师将转型为系统架构师。',
    videoTimestampSec: 1245,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '长程推理模型与自动化验证环境的结合，使代码生成从单文件补全跃升至全仓库自治交付。',
    publishedAt: '2026-11-26T15:30:00Z',
  },
  {
    leaderKey: 'sam-altman',
    rawKey: 'raw-sam-2026-11',
    summary: '未来十年充沛智能叠加廉价核聚变能源，将把个性化医疗与教育成本压低至趋近于零。',
    evidenceQuote:
      'Looking ten years out to 2036, abundant intelligence and cheap fusion energy will collapse the cost of personalized healthcare and education toward near zero.',
    evidenceTranslation: '展望十年后的 2036 年，充沛的智能与廉价聚变能源将把个性化医疗和教育成本压至趋近于零。',
    videoTimestampSec: 2110,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '智能与能源是现代服务业的两大核心生产要素，两者边际成本坍塌将重塑社会福利结构。',
    publishedAt: '2026-11-26T15:30:00Z',
  },
  {
    leaderKey: 'sam-altman',
    rawKey: 'raw-sam-2023',
    summary: '2023 年阶段最核心瓶颈是 H100 GPU 供给，单纯扩大参数规模可能已逼近收益递减。',
    evidenceQuote:
      'In 2023 our overwhelming bottleneck is simply getting enough H100 GPUs fabricated and clustered together.',
    evidenceTranslation: '在 2023 年，我们压倒性的瓶颈仅仅是制造并集群部署足够数量的 H100 GPU。',
    videoTimestampSec: 120,
    viewpointType: 'judgment',
    domainTag: '能源',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '早期千亿参数模型训练受制于台积电 CoWoS 封装产能，尚未触及区域级电网容量天花板。',
    publishedAt: '2023-04-15T12:00:00Z',
  },
  {
    leaderKey: 'sam-altman',
    rawKey: 'raw-sam-2024',
    summary: '深度学习规模效应持续奏效，能源与晶圆制造产能必须实现数量级扩张。',
    evidenceQuote:
      'We now see clearly that energy and chip fabrication capacity—not just GPU allocation—must expand by orders of magnitude.',
    evidenceTranslation: '我们如今清楚地看到，不仅是 GPU 分配，能源和芯片制造产能都必须实现数量级的扩张。',
    videoTimestampSec: null,
    viewpointType: 'judgment',
    domainTag: '能源',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '百万卡级数据中心规划开始落地，能源成为与芯片并列的硬约束。',
    publishedAt: '2024-09-23T12:00:00Z',
  },

  // Jensen Huang (2026 recent + 2023/2024 evolution)
  {
    leaderKey: 'jensen-huang',
    rawKey: 'raw-jensen-2026-11',
    summary: '未来三年所有大型制造与物流企业都将部署在世界仿真模型中训练的物理 AI。',
    evidenceQuote:
      'Within the next 3 years, every major manufacturing and logistics enterprise will deploy physical AI trained inside photorealistic world simulation environments.',
    evidenceTranslation: '未来三年内，每一家大型制造与物流企业都将部署在照片级世界仿真环境中训练出的物理 AI。',
    videoTimestampSec: 615,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '高保真数字孪生与世界基础模型能以极低成本生成亿级物理交互训练样本。',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    leaderKey: 'jensen-huang',
    rawKey: 'raw-jensen-2026-11',
    summary: '到 2031 年 AI 工厂将成为体量比肩全球电信业的新型基础设施，直接把电力转化为 Token。',
    evidenceQuote:
      'By 2031, AI factories will represent a new industrial sector rivaling global telecom in capital intensity, turning electricity directly into high-value tokens.',
    evidenceTranslation: '到 2031 年，AI 工厂将成为资本密集度堪比全球电信业的新工业部门，直接将电力转化为高价值 Token。',
    videoTimestampSec: 1180,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '推理计算需求全面渗透至金融、制造、科研与医疗，主权 AI 与企业级算力资本开支成为常态。',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    leaderKey: 'jensen-huang',
    rawKey: 'raw-jensen-2026-11',
    summary: '未来软件不再是预编译静态工具，而是由推理智能体编队在运行时动态组装生成。',
    evidenceQuote:
      'Software will no longer be pre-compiled static tools; it will be dynamically generated in real time by teams of reasoning agents.',
    evidenceTranslation: '软件将不再是预先编译的静态工具，而是由推理智能体团队实时动态生成。',
    videoTimestampSec: 1640,
    viewpointType: 'value',
    domainTag: '软件',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '传统代码按既定逻辑运行，而基于 Token 的智能体可根据实时上下文即时编排界面与工具。',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    leaderKey: 'jensen-huang',
    rawKey: 'raw-jensen-2023',
    summary: '生成式 AI 是加速计算的 iPhone 时刻，人类自然语言成为通用编程语言。',
    evidenceQuote:
      'Everyone is a programmer now because the programming language is human. Generative AI is the iPhone moment of accelerated computing.',
    evidenceTranslation: '现在每个人都是程序员，因为编程语言就是人类语言。生成式 AI 是加速计算的 iPhone 时刻。',
    videoTimestampSec: 410,
    viewpointType: 'judgment',
    domainTag: '具身智能',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '早期焦点在于推动存量 CPU 数据中心向 GPU 生成式计算底座迁移。',
    publishedAt: '2023-05-29T09:00:00Z',
  },
  {
    leaderKey: 'jensen-huang',
    rawKey: 'raw-jensen-2024',
    summary: 'AI 的下一波主浪潮是理解物理规律的 Physical AI，人形机器人率先在工厂数字孪生落地。',
    evidenceQuote:
      'The next wave of AI is Physical AI—AI that understands the laws of physics and can work among us.',
    evidenceTranslation: 'AI 的下一波浪潮是物理 AI——能够理解物理规律并与我们协同工作的 AI。',
    videoTimestampSec: 1520,
    viewpointType: 'judgment',
    domainTag: '具身智能',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '随着 Omniverse 仿真栈成熟，视角从纯文本生成全面转向物理世界具身执行。',
    publishedAt: '2024-03-18T18:00:00Z',
  },

  // Elon Musk (2026 recent + 2023/2024 evolution)
  {
    leaderKey: 'elon-musk',
    rawKey: 'raw-elon-2026-11',
    summary: '截至 2029 年，变压器与本地吉瓦级发电设施将是制约 AI 规模扩张的首要咽喉。',
    evidenceQuote:
      'Grid transformers and local gigawatt power generation will be the primary choke point for AI scaling through 2029.',
    evidenceTranslation: '直到 2029 年，电网变压器与本地吉瓦级发电设施都将是制约 AI 扩张的首要瓶颈。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '超算集群从十万卡迈向百万卡，局域供电与变压器交付周期远慢于芯片流片。',
    publishedAt: '2026-11-27T09:15:00Z',
  },
  {
    leaderKey: 'elon-musk',
    rawKey: 'raw-elon-2026-11',
    summary: '2029 年人形机器人年产能将突破百万台，十年内总数超越人类劳动人口并重塑就业结构。',
    evidenceQuote:
      'Humanoid robots will surpass 1 million annual unit run-rate by 2029 and exceed the human working population within 10 years, making physical labor optional.',
    evidenceTranslation: '到 2029 年人形机器人年产能将突破 100 万台，并在 10 年内超过人类劳动人口，使体力劳动变为可选项。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '复用电动汽车电驱、电池与端到端视觉神经网络制造体系，边际硬件成本可迅速下探。',
    publishedAt: '2026-11-27T09:15:00Z',
  },
  {
    leaderKey: 'elon-musk',
    rawKey: 'raw-elon-2026-11',
    summary: '十年内通用机器人与 AI 协同将使体力劳动成为可选项，社会步入全民高收入阶段。',
    evidenceQuote:
      'exceed the human working population within 10 years, making physical labor optional and triggering an era of universal high income.',
    evidenceTranslation: '十年内超过人类劳动人口，使体力劳动变为可选项，并开启全民高收入时代。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '当商品与服务的劳动力边际成本趋近于零，社会总产出极大丰富，分配机制必然重构。',
    publishedAt: '2026-11-27T09:15:00Z',
  },
  {
    leaderKey: 'elon-musk',
    rawKey: 'raw-elon-2023',
    summary: '2023 年痛点是 GPU 极度紧缺，Optimus 仍处于遥操作基础行走与分拣阶段。',
    evidenceQuote:
      'GPUs are considerably harder to get than drugs right now. Optimus is still learning basic walking and object sorting via teleoperation.',
    evidenceTranslation: '现在 GPU 比违禁品还难买。Optimus 仍在通过遥操作学习基础行走与物体分拣。',
    videoTimestampSec: null,
    viewpointType: 'judgment',
    domainTag: '能源',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '2023 年算力短缺尚未外溢至变电站和变压器，机器人尚未进入端到端神经网络量产期。',
    publishedAt: '2023-05-02T15:00:00Z',
  },
  {
    leaderKey: 'elon-musk',
    rawKey: 'raw-elon-2024',
    summary: 'AI 瓶颈正从神经网络芯片切换为降压变压器与电力供应缺口。',
    evidenceQuote:
      'Next year you will see that they cannot find enough electricity to run all the chips, starting with voltage step-down transformers.',
    evidenceTranslation: '明年你会看到人们找不到足够的电力来运行所有芯片，最先短缺的是降压变压器。',
    videoTimestampSec: 910,
    viewpointType: 'judgment',
    domainTag: '能源',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '率先预警 AI 算力资本开支向传统重电设备与电网侧传导的拐点。',
    publishedAt: '2024-02-29T16:00:00Z',
  },

  // Fei-Fei Li
  {
    leaderKey: 'fei-fei-li',
    rawKey: 'raw-feifei-2026-11',
    summary: '未来三年空间世界模型将成为机器人仿真、互动影视与建筑设计的标准底座。',
    evidenceQuote:
      'Over the next 3 years, spatial world models will become the standard backbone for robotics simulation, interactive filmmaking, and architectural design.',
    evidenceTranslation: '未来三年内，空间世界模型将成为机器人仿真、互动影视制作与建筑设计的标准技术底座。',
    videoTimestampSec: 742,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '语言是对三维物理现实的有损压缩，只有原生理解三维几何与遮挡关系的模型才能服务物理世界任务。',
    publishedAt: '2026-11-24T14:20:00Z',
  },
  {
    leaderKey: 'fei-fei-li',
    rawKey: 'raw-feifei-2026-11',
    summary: '未来五年嵌入眼镜与家居环境的空间 AI 助手将实质性改变养老照护与独立生活体验。',
    evidenceQuote:
      'In five years, spatial AI assistants embedded in everyday eyewear and home environments will transform elder care and independent living.',
    evidenceTranslation: '五年内，嵌入日常眼镜与家庭环境中的空间 AI 助手将彻底改变老年照护与独立生活。',
    videoTimestampSec: 1390,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '全球老龄化加剧叠加低功耗可穿戴空间感知成熟，家庭照护成为高刚需落地场景。',
    publishedAt: '2026-11-24T14:20:00Z',
  },

  // Dario Amodei
  {
    leaderKey: 'dario-amodei',
    rawKey: 'raw-dario-2026-11',
    summary: '未来 3 至 5 年内，编程、法务审核与金融分析中最高一半的常规初级白领任务将被自动化。',
    evidenceQuote:
      'up to half of routine entry-level white-collar tasks across coding, legal review, and financial analysis could be automated within the next 3 to 5 years.',
    evidenceTranslation: '未来 3 到 5 年内，编程、法务审核和金融分析领域中多达一半的常规初级白领任务可能被自动化。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '前沿模型在文档推理、代码重构与多步计算机操作上的准确率已跨过企业级可用门槛。',
    publishedAt: '2026-11-26T11:00:00Z',
  },
  {
    leaderKey: 'dario-amodei',
    rawKey: 'raw-dario-2026-11',
    summary: '到 2031 年，AI 驱动的自动化湿实验有望在五年内压缩原本需五十年的肿瘤与神经科学进展。',
    evidenceQuote:
      'by 2031, AI-driven wet-lab automation can compress fifty years of oncology and neuroscience progress into a single five-year window.',
    evidenceTranslation: '到 2031 年，AI 驱动的湿实验自动化有望将五十年的肿瘤学与神经科学进展压缩进一个五年窗口。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '智能体并行提出假设并调度自动化实验设备，大幅消除生命科学领域的试错等待周期。',
    publishedAt: '2026-11-26T11:00:00Z',
  },
  {
    leaderKey: 'dario-amodei',
    rawKey: 'raw-dario-2024',
    summary: '2024 年即预判强 AI 将呈现“数据中心里的天才国度”形态并加速生物医学突破。',
    evidenceQuote:
      'Powerful AI could arrive as early as 2026 or 2027, acting like a country of geniuses in a datacenter and dramatically accelerating biological and economic progress.',
    evidenceTranslation: '强 AI 最早可能在 2026 或 2027 年到来，如同数据中心里的天才国度，极大加速生物学与经济进步。',
    videoTimestampSec: null,
    viewpointType: 'value',
    domainTag: '就业',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '从乐观设想生产力爆发逐步转向 2026 年对初级白领就业替代节奏的具象化预警。',
    publishedAt: '2024-10-11T10:00:00Z',
  },

  // Yann LeCun (2026 + 2023/2024 evolution)
  {
    leaderKey: 'yann-lecun',
    rawKey: 'raw-ylecun-2026-11',
    summary: '未来 3 至 5 年，基于抽象表征预测的 JEPA 世界模型将在机器人与自主系统中取代纯自回归大模型。',
    evidenceQuote:
      'Within 3 to 5 years, non-generative world model architectures like JEPA that predict in abstract representation space will supersede LLM-only stacks for robotics and autonomous systems.',
    evidenceTranslation: '未来 3 到 5 年内，像 JEPA 这样在抽象表征空间预测的非生成式世界模型架构，将在机器人与自主系统中取代纯大语言模型技术栈。',
    videoTimestampSec: 945,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '纯自回归文本模型缺乏物理世界常识与错误收敛机制，无法支撑安全可控的长程规划。',
    publishedAt: '2026-11-23T16:40:00Z',
  },
  {
    leaderKey: 'yann-lecun',
    rawKey: 'raw-ylecun-2026-11',
    summary: '十年后开源权重 AI 助手将中介人类日常几乎全部数字交互，避免闭源寡头垄断。',
    evidenceQuote:
      'In ten years, open-weight AI assistants will mediate almost every digital interaction in daily life.',
    evidenceTranslation: '十年后，开源权重 AI 助手将中介人类日常生活中几乎所有的数字交互。',
    videoTimestampSec: 1875,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '文化多样性、隐私主权与基础设施可靠性决定了开放生态必然胜过少数闭源 API 供应商。',
    publishedAt: '2026-11-23T16:40:00Z',
  },
  {
    leaderKey: 'yann-lecun',
    rawKey: 'raw-ylecun-2023',
    summary: '2023 年即断言自回归大语言模型误差随长度指数累积，缺乏内部世界模型。',
    evidenceQuote:
      'Autoregressive LLMs are useful writing aids, but their error probability compounds exponentially with output length and they lack an internal world model.',
    evidenceTranslation: '自回归大语言模型是有用的写作辅助，但它们的出错概率会随输出长度呈指数累积，且缺乏内部世界模型。',
    videoTimestampSec: 240,
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '在全行业狂热追捧纯文本缩放时率先提出架构天花板批判。',
    publishedAt: '2023-06-14T14:00:00Z',
  },
  {
    leaderKey: 'yann-lecun',
    rawKey: 'raw-ylecun-2024',
    summary: 'V-JEPA 证明在潜空间预测遮挡视频表征比像素级生成更高效习得物理动力学。',
    evidenceQuote:
      'With V-JEPA we showed that predicting masked video representations in latent space learns physical dynamics far more efficiently than pixel-level generative models.',
    evidenceTranslation: '通过 V-JEPA 我们证明了在潜空间预测被遮挡视频表征比像素级生成模型能更高效地学习物理动力学。',
    videoTimestampSec: 1120,
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '像素重建浪费算力在无关细节上，抽象潜空间才聚焦于可预测的物理因果。',
    publishedAt: '2024-02-15T14:00:00Z',
  },

  // Demis Hassabis (2026 + 2023/2024 evolution)
  {
    leaderKey: 'demis-hassabis',
    rawKey: 'raw-demis-2026-11',
    summary: '未来 5 至 10 年通往真正 AGI 仍需持续学习、长程规划与物理世界模拟的架构级突破。',
    evidenceQuote:
      'To bridge the gap to true AGI within the next 5 to 10 years, we still need fundamental breakthroughs in continual learning, long-horizon planning, and grounded world simulation.',
    evidenceTranslation: '要在未来 5 到 10 年迈向真正的通用人工智能，我们仍需在持续学习、长程规划和具身世界模拟上实现根本性突破。',
    videoTimestampSec: 530,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '现有模型在部署后缺乏在线增量学习能力，且在开放复杂环境中易出现规划漂移。',
    publishedAt: '2026-11-15T13:00:00Z',
  },
  {
    leaderKey: 'demis-hassabis',
    rawKey: 'raw-demis-2026-11',
    summary: '到 2036 年 AI 联合科学家将协助攻克室温新材料与商业核聚变等离子体控制难题。',
    evidenceQuote:
      'by 2036 AI co-scientists will help solve room-temperature materials and commercial fusion control.',
    evidenceTranslation: '到 2036 年，AI 联合科学家将帮助攻克室温新材料与商业核聚变控制难题。',
    videoTimestampSec: 1740,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '深度强化学习与科学基础模型能够在高维物理相空间中高效搜索最优材料与磁场控制策略。',
    publishedAt: '2026-11-15T13:00:00Z',
  },
  {
    leaderKey: 'demis-hassabis',
    rawKey: 'raw-demis-2023',
    summary: '2023 年主张将 AlphaGo 式树搜索规划与大语言模型模式识别融合以增强推理。',
    evidenceQuote:
      'Combining the pattern recognition of large language models with AlphaGo-style tree search and planning will unlock much stronger reasoning over the next few years.',
    evidenceTranslation: '将大语言模型的模式识别能力与 AlphaGo 式的树搜索规划结合，将在未来几年释放更强推理能力。',
    videoTimestampSec: null,
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '早期即精准预见了测试时搜索（Test-time Search）路线，并在 2024-2026 年得到行业验证。',
    publishedAt: '2023-06-28T10:00:00Z',
  },
  {
    leaderKey: 'demis-hassabis',
    rawKey: 'raw-demis-2024',
    summary: 'AlphaFold 3 扩展至生命全分子结构预测，AI 设计候选药物即将迈入人体临床试验。',
    evidenceQuote:
      'AlphaFold 3 extends structure prediction to all molecules of life, and within a couple of years AI-designed drug candidates will enter human clinical trials.',
    evidenceTranslation: 'AlphaFold 3 将结构预测扩展到所有生命分子，未来几年内 AI 设计的候选药物将进入人体临床试验。',
    videoTimestampSec: 680,
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '验证了 AI 在硬核科学发现而非仅限互联网文本场景的商业化落地路径。',
    publishedAt: '2024-10-12T10:00:00Z',
  },

  // Satya Nadella
  {
    leaderKey: 'satya-nadella',
    rawKey: 'raw-satya-2026-11',
    summary: '未来三年传统 SaaS 业务逻辑将整体迁移至跨数据库的 AI 智能体编排层，原应用退化为记录层。',
    evidenceQuote:
      'Traditional SaaS applications are essentially CRUD databases with thin business logic; over the next 3 years that business logic is migrating wholesale into the AI agent tier that spans across multiple databases.',
    evidenceTranslation: '传统 SaaS 应用本质上是带薄业务逻辑的增删改查数据库；未来三年这套业务逻辑将整体迁移至跨数据库的 AI 智能体层。',
    videoTimestampSec: 495,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '企业工作流天然横跨 ERP、CRM 与文档库，智能体可直接通过 API 协调而无需员工在十个界面间跳转。',
    publishedAt: '2026-11-22T19:00:00Z',
  },
  {
    leaderKey: 'satya-nadella',
    rawKey: 'raw-satya-2026-11',
    summary: '未来五年企业级 AI 竞争力取决于“每瓦每美元 Token 产出”与可验证的知识员工人效提升。',
    evidenceQuote:
      'Enterprise value over the next 5 years will be measured by tokens per dollar per watt and verifiable knowledge-worker output uplift.',
    evidenceTranslation: '未来五年的企业价值将由每瓦每美元生成的 Token 数量以及可验证的知识工作者产出提升来衡量。',
    videoTimestampSec: 1090,
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '资本市场正从单纯追踪模型参数转向严苛审计 AI 基础设施投入产出比（ROI）。',
    publishedAt: '2026-11-22T19:00:00Z',
  },

  // Mark Zuckerberg
  {
    leaderKey: 'mark-zuckerberg',
    rawKey: 'raw-zuck-2026-11',
    summary: '未来 3 至 5 年轻量化 AI 眼镜将跨越数亿日活门槛，承接全天候第一视角多模态交互。',
    evidenceQuote:
      'Within the next 3 to 5 years, lightweight AI glasses will cross hundreds of millions of daily users because people want an always-on visual AI assistant without pulling a phone out of their pocket.',
    evidenceTranslation: '未来 3 到 5 年内，轻量化 AI 眼镜的日活用户将突破数亿，因为人们希望无需掏出手机就能拥有全天候视觉 AI 助手。',
    videoTimestampSec: 810,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '全球本就有超十亿日常佩戴眼镜人群，低功耗端侧多模态芯片使镜框重量逼近普通眼镜。',
    publishedAt: '2026-11-12T17:30:00Z',
  },
  {
    leaderKey: 'mark-zuckerberg',
    rawKey: 'raw-zuck-2026-11',
    summary: '到 2031 年科技公司内大部分商业创意生产与中级软件研发将由专用 AI 智能体执行。',
    evidenceQuote:
      'By 2031, the majority of commercial creative production and mid-level software engineering inside tech companies will be executed by specialized AI agents.',
    evidenceTranslation: '到 2031 年，科技公司内部大部分商业创意生产和中级软件工程工作将由专用 AI 智能体执行。',
    videoTimestampSec: 1580,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '广告素材动态生成与自动化代码评审、单测修复已经形成高确定性的内部正反馈闭环。',
    publishedAt: '2026-11-12T17:30:00Z',
  },

  // Sundar Pichai
  {
    leaderKey: 'sundar-pichai',
    rawKey: 'raw-sundar-2026-11',
    summary: '小型模块化核电（SMR）将在 2030 至 2031 年开始为 AI 算力集群提供专用无碳基荷电力。',
    evidenceQuote:
      'Small modular nuclear reactors will begin feeding dedicated carbon-free power into AI clusters around 2030 to 2031, solving long-term sustainability for massive inference workloads.',
    evidenceTranslation: '小型模块化核反应堆将在 2030 至 2031 年前后开始向 AI 集群输送专用无碳电力，解决大规模推理负载的长期可持续性。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '科技巨头提前签署多年购电协议，撬动新一代模块化核电审批与工程量产。',
    publishedAt: '2026-11-08T16:00:00Z',
  },
  {
    leaderKey: 'sundar-pichai',
    rawKey: 'raw-sundar-2026-11',
    summary: '面向 2036 年的十年周期内，纠错量子计算将与 AI 模型耦合解锁经典硅片无法模拟的分子体系。',
    evidenceQuote:
      'Over a ten-year horizon toward 2036, fault-tolerant quantum computers paired with AI models will unlock molecular simulation capabilities impossible on classical silicon.',
    evidenceTranslation: '在迈向 2036 年的十年周期内，容错量子计算机与 AI 模型结合将解锁经典硅芯片无法实现的分子模拟能力。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '量子纠错阈值突破已进入工程放大阶段，AI 负责缩小搜索空间、量子负责精确化学哈密顿量求解。',
    publishedAt: '2026-11-08T16:00:00Z',
  },

  // Ilya Sutskever
  {
    leaderKey: 'ilya-sutskever',
    rawKey: 'raw-ilya-2026-11',
    summary: '未来五年胜出的实验室将是突破高样本效率与自主泛化推理的团队，而非单纯堆砌静态数据。',
    evidenceQuote:
      'Over the next 5 years, the winning labs will be those that unlock genuine generalization and self-directed reasoning with dramatically higher sample efficiency rather than merely scaling static datasets.',
    evidenceTranslation: '未来五年胜出的实验室将是那些以极高样本效率解锁真正泛化与自主推理能力的团队，而非仅仅堆砌静态数据集。',
    videoTimestampSec: 1020,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '人类公开互联网文本总量仅有一份，预训练数据红利递减倒逼核心算法范式革新。',
    publishedAt: '2026-11-03T20:00:00Z',
  },

  // Andrej Karpathy
  {
    leaderKey: 'andrej-karpathy',
    rawKey: 'raw-karpathy-2026-11',
    summary: '未来三年“人类在环的自主度滑块”将主导真实软件生产力，自然语言规格取代样板代码。',
    evidenceQuote:
      'for the next 3 years, tight human-in-the-loop autonomy sliders will dominate real productivity.',
    evidenceTranslation: '在未来三年里，紧密的“人类在环”自主度调节滑块将主导真实的软件生产力。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '复杂生产系统对零回归缺陷的要求极高，可随时接管验证的半自主工作流比全自动黑盒更可靠。',
    publishedAt: '2026-11-27T04:10:00Z',
  },
  {
    leaderKey: 'andrej-karpathy',
    rawKey: 'raw-karpathy-2026-11',
    summary: '能连续数月无人值守运行的可靠通用智能体是迈向 2036 年的十年工程长跑，而非一夜爆发。',
    evidenceQuote:
      'truly reliable general autonomous agents that run unsupervised for months are a ten-year engineering march toward 2036, not a single overnight breakthrough.',
    evidenceTranslation: '真正可靠、能连续数月无人值守运行的通用自主智能体是一场迈向 2036 年的十年工程长跑，而非一夜之间的单点突破。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '长程记忆、多模态计算机操控与边界容错存在大量长尾工程硬骨头，需逐代演进消化。',
    publishedAt: '2026-11-27T04:10:00Z',
  },

  // Brett Adcock
  {
    leaderKey: 'brett-adcock',
    rawKey: 'raw-brett-2026-11',
    summary: '端到端 VLA 神经网络驱动的工业人形机器人将在 2029 年前从数千台放量至数十万台级部署。',
    evidenceQuote:
      'Factory and logistics deployment of general-purpose humanoids powered by unified vision-language-action neural networks is scaling from thousands to hundreds of thousands of units by 2029.',
    evidenceTranslation: '由统一视觉-语言-动作神经网络驱动的通用人形机器人在工厂与物流场景的部署将在 2029 年前从数千台放量至数十万台。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '工业物流场景任务闭环明确且人力缺口刚性，率先跑通单台小时租金低于人工成本的商业模型。',
    publishedAt: '2026-11-10T14:45:00Z',
  },
  {
    leaderKey: 'brett-adcock',
    rawKey: 'raw-brett-2026-11',
    summary: '到 2031 年人形机器人制造成本降至 2 万美元以下后，家务型人形机器人将步入主流家庭。',
    evidenceQuote:
      'Once manufacturing cost drops below $20,000 per unit by 2031, domestic home-assistant humanoids will enter mainstream households.',
    evidenceTranslation: '一旦到 2031 年单台制造成本降至 2 万美元以下，家庭助手型人形机器人将进入主流家庭。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '工业十万台级量产摊薄灵巧手、行星滚柱丝杠与关节模组 BOM 成本，打开 C 端价格甜蜜点。',
    publishedAt: '2026-11-10T14:45:00Z',
  },

  // Amin Nasser
  {
    leaderKey: 'amin-nasser',
    rawKey: 'raw-amin-2026-11',
    summary: '未来 3 至 5 年仅靠可再生能源无法支撑超大规模 AI 数据中心，天然气配碳捕集仍是刚性基荷。',
    evidenceQuote:
      'The narrative that renewables alone can power hyperscale AI data centers over the next 3 to 5 years ignores grid physics. Natural gas combined with carbon capture will remain indispensable baseload power through 2031 and beyond.',
    evidenceTranslation: '认为未来 3 到 5 年仅靠可再生能源就能为超大规模 AI 数据中心供电的叙事无视电网物理规律。天然气结合碳捕集在 2031 年及以后仍是不可或缺的基荷电力。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: 'AI 算力中心要求 99.99% 连续稳定供电，风光间歇性与长时储能经济性短期难以独立承载。',
    publishedAt: '2026-11-25T08:00:00Z',
  },
  {
    leaderKey: 'amin-nasser',
    rawKey: 'raw-amin-2024',
    summary: '2024 年即指出淘汰油气属于脱离真实需求曲线的幻想，能源转型本质是增量叠加。',
    evidenceQuote:
      'We should abandon the fantasy of phasing out oil and gas and instead invest in them adequately reflecting realistic demand assumptions.',
    evidenceTranslation: '我们应该放弃淘汰石油和天然气的幻想，转而根据现实的需求假设对其进行充分投资。',
    videoTimestampSec: null,
    viewpointType: 'value',
    domainTag: '能源',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '从传统全球南方工业化需求视角，一路延续并叠加 2026 年 AI 数据中心能耗新变量。',
    publishedAt: '2024-03-18T11:00:00Z',
  },

  // Patrick Pouyanné
  {
    leaderKey: 'patrick-pouyanne',
    rawKey: 'raw-patrick-2026-11',
    summary: '未来 3 至 5 年新核电审批来不及解渴，唯有“光伏储能+灵活燃气轮机”可为 AI 园区兑现吉瓦电力。',
    evidenceQuote:
      'over the next 3 to 5 years, only hybrid solar-battery storage paired with flexible gas turbines can deliver reliable gigawatts to AI campuses.',
    evidenceTranslation: '未来 3 到 5 年内，只有光伏储能与灵活燃气轮机的混合方案才能为 AI 园区稳定交付吉瓦级电力。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '欧美核电许可与建设周期动辄 8-10 年，无法匹配 2027-2029 年算力中心并网窗口。',
    publishedAt: '2026-11-05T10:20:00Z',
  },
  {
    leaderKey: 'patrick-pouyanne',
    rawKey: 'raw-patrick-2026-11',
    summary: '电网并网审批拥堵将导致欧美工业电价在 2031 年前维持结构性高位。',
    evidenceQuote:
      'Grid permitting delays will keep industrial electricity pricing structurally elevated through 2031.',
    evidenceTranslation: '电网并网许可延误将使工业电价在 2031 年之前持续处于结构性高位。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '跨区域高压输电线路征地与审批严重滞后于数据中心与电气化负荷增速。',
    publishedAt: '2026-11-05T10:20:00Z',
  },

  // Liang Wenfeng
  {
    leaderKey: 'liang-wenfeng',
    rawKey: 'raw-liang-2026-11',
    summary: '未来三年决定前沿智能的关键将从堆砌万卡集群转向底层架构效率与强化学习自博弈。',
    evidenceQuote:
      '未来三年，前沿智能的决定性变量将从单纯堆砌万卡集群转向底层架构效率与强化学习自博弈。',
    evidenceTranslation: '未来三年，前沿智能的决定性变量将从单纯堆砌万卡集群转向底层架构效率与强化学习自博弈。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '稀疏架构优化与大规模推理强化学习能够在显著降低单次推理成本的同时持续抬高智能上限。',
    publishedAt: '2026-11-26T06:30:00Z',
  },
  {
    leaderKey: 'liang-wenfeng',
    rawKey: 'raw-liang-2026-11',
    summary: '开源权重模型将持续抹平与闭源巨头代差，让中小团队以百分之一成本部署高水平智能体。',
    evidenceQuote:
      '开源权重模型在复杂推理和代码任务上将持续抹平与闭源巨头的代差，让中小团队也能以百分之一的成本部署高水平智能体。',
    evidenceTranslation: '开源权重模型在复杂推理和代码任务上将持续抹平与闭源巨头的代差，让中小团队也能以百分之一的成本部署高水平智能体。',
    videoTimestampSec: null,
    viewpointType: 'judgment',
    domainTag: '软件',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '算法配方快速扩散使封闭模型的时间领先窗口缩短，低成本推理直接引爆应用层长尾创新。',
    publishedAt: '2026-11-26T06:30:00Z',
  },
];
