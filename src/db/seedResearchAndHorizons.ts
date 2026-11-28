import type { CoreValueItem, LeaderSkillConfig, SynthesisPoint } from './schema.ts';
import type { DomainTag, MatrixHorizon, PlatformType, TimeHorizon, ViewpointType } from '../lib/constants.ts';

export const FLAGSHIP_AVATAR_URLS: Record<string, string> = {
  'Sam Altman': '/src/assets/images/portrait_sam_altman_1795855780028.jpg',
  'Jensen Huang': '/src/assets/images/portrait_jensen_huang_1795855778701.jpg',
  'Elon Musk': '/src/assets/images/portrait_elon_musk_1795855780879.jpg',
  'Fei-Fei Li': '/src/assets/images/portrait_fei_fei_li_1795855782053.jpg',
  'Geoffrey Hinton': '/src/assets/images/portrait_geoffrey_hinton_1795855782060.jpg',
  'Richard Sutton': '/src/assets/images/portrait_richard_sutton_1795855782473.jpg',
};

export interface ResearchSeedLeader {
  key: string;
  name: string;
  nameCn: string;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  avatarUrl: string | null;
  xHandle: string | null;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
}

export interface ExtendedRawContent {
  key: string;
  leaderName: string;
  platform: PlatformType;
  sourceUrl: string;
  title: string;
  rawText: string;
  publishedAt: string;
}

export interface ExtendedViewpoint {
  leaderName: string;
  rawKey: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string;
  videoTimestampSec: number | null;
  viewpointType: ViewpointType;
  domainTag: DomainTag;
  timeHorizon: TimeHorizon;
  targetYear: number | null;
  reasoningPremise: string;
  publishedAt: string;
}

export const RESEARCH_LEADERS: ResearchSeedLeader[] = [
  {
    key: 'geoffrey-hinton',
    name: 'Geoffrey Hinton',
    nameCn: '杰弗里·辛顿',
    title: 'University Professor Emeritus · 2024 Nobel Laureate',
    company: 'University of Toronto',
    category: '前沿科研与学术',
    avatarInitials: 'GH',
    avatarTone: 'stone',
    avatarUrl: FLAGSHIP_AVATAR_URLS['Geoffrey Hinton'],
    xHandle: '@geoffreyhinton',
    youtubeKeywords: ['Geoffrey Hinton Nobel lecture', 'Geoffrey Hinton Mortal Computation'],
    coreValues: [
      {
        title: '数字智能的瞬时知识共享远超生物大脑',
        detail: '生物大脑靠低带宽语言传递经验，而数字神经网络可直接平均梯度与权重，这是超人级学习的底层优势。',
        frequency: '论文与演讲提及 27 次',
      },
      {
        title: '凡人计算（Mortal Computation）重塑低能耗硬件',
        detail: '放弃软件与硬件完全解耦的永生抽象，拥抱模拟物理器件与前向-前向算法可将训练能耗压低数个量级。',
        frequency: '论文与演讲提及 19 次',
      },
      {
        title: '前沿模型安全治理必须先于自主目标涌现',
        detail: '警示具备自主子目标生成能力的高智能系统将产生失控风险，主张将安全对齐研究提升至国家级基础设施投入。',
        frequency: '近3年公开警示 31 次',
      },
    ],
  },
  {
    key: 'yoshua-bengio',
    name: 'Yoshua Bengio',
    nameCn: '约书亚·本吉奥',
    title: 'Founder & Scientific Director · Turing Laureate',
    company: 'Mila / Université de Montréal',
    category: '前沿科研与学术',
    avatarInitials: 'YB',
    avatarTone: 'blue',
    avatarUrl: null,
    xHandle: '@Yoshua_Bengio',
    youtubeKeywords: ['Yoshua Bengio Scientist AI', 'Yoshua Bengio GFlowNets'],
    coreValues: [
      {
        title: '科学家 AI（非代理化安全范式）',
        detail: '反对直接打造拥有自主长期目标的黑盒通用代理，主张先构建可量化不确定性、严格服从贝叶斯推理的“科学家型 AI”。',
        frequency: '论文与演讲提及 24 次',
      },
      {
        title: '从 System 1 模式匹配走向 System 2 因果推理',
        detail: '借助 GFlowNets 与显式概率推理，使模型能对未见过的外推分布给出诚实的置信度边界而非自信幻觉。',
        frequency: '论文与演讲提及 21 次',
      },
      {
        title: 'AI 安全必须依赖数学可验证护栏而非事后补丁',
        detail: '强调仅靠 RLHF 表面微调无法抵御高能力系统的策略性欺骗，需要形式化安全边界与独立监管审计。',
        frequency: '近3年国际峰会提及 26 次',
      },
    ],
  },
  {
    key: 'richard-sutton',
    name: 'Richard Sutton',
    nameCn: '理查德·萨顿',
    title: 'Professor · 2024 Turing Award Laureate',
    company: 'University of Alberta / Keen Technologies',
    category: '前沿科研与学术',
    avatarInitials: 'RS',
    avatarTone: 'teal',
    avatarUrl: FLAGSHIP_AVATAR_URLS['Richard Sutton'],
    xHandle: null,
    youtubeKeywords: ['Richard Sutton Era of Experience', 'Richard Sutton Alberta Plan'],
    coreValues: [
      {
        title: '苦涩的教训（The Bitter Lesson）',
        detail: '70 年 AI 史反复证明，能够随算力指数扩展的通用搜索与学习方法，最终必然碾压人类手工硬编码的领域先验。',
        frequency: '学术界引用超 5,000 次',
      },
      {
        title: '走出“人类数据时代”，迈入“经验时代”',
        detail: '静态互联网语料已被耗尽，下一代真正超越人类上限的智能必须通过持续与真实环境交互的强化学习自我生成经验。',
        frequency: '2025-2026 论文核心主线',
      },
      {
        title: '持续学习与在线适应是真智能的试金石',
        detail: '训练完成后权重即冻结的模型注定存在上限，真正智能体应在生命周期内永不停歇地更新预测模型与策略。',
        frequency: 'Alberta Plan 核心原则',
      },
    ],
  },
  {
    key: 'kaiming-he',
    name: 'Kaiming He',
    nameCn: '何恺明',
    title: 'Associate Professor of EECS',
    company: 'MIT',
    category: '前沿科研与学术',
    avatarInitials: 'KH',
    avatarTone: 'indigo',
    avatarUrl: null,
    xHandle: null,
    youtubeKeywords: ['Kaiming He MIT lecture', 'Kaiming He diffusion representation'],
    coreValues: [
      {
        title: '大道至简：剥离花哨技巧回归第一性原理',
        detail: '从 ResNet、MAE 到极简像素空间生成与表征对齐，坚持用最干净的归纳偏置揭示可扩展的物理与视觉规律。',
        frequency: '顶会论文一贯范式',
      },
      {
        title: '自监督与生成建模正走向底层统一',
        detail: '高质量的视觉表征学习不再依赖人工标注或复杂多阶段管线，生成与理解将在简洁架构中自然涌现。',
        frequency: '2024-2026 论文主线',
      },
      {
        title: '视觉与科学计算是 AI 超越语言天花板的关键',
        detail: '推动将深度学习极简范式迁移至物理仿真、高维科学数据与三维视觉生成领域。',
        frequency: 'MIT 公开讲座提及 14 次',
      },
    ],
  },
];

export const RESEARCH_LEADER_SKILLS: Record<string, Omit<LeaderSkillConfig, 'updatedAt'>> = {
  'Geoffrey Hinton': {
    skillName: 'Geoffrey Hinton · 神经网络物理学与安全审视 Skill',
    personaSummary:
      '深度学习之父与诺贝尔物理学奖得主，习惯用信息论、物理能耗与生物神经机制对比来透视 AI 的底层能力与失控风险。',
    coreValues: [
      '数字系统可通过权重平均实现万倍于人类语言的知识共享带宽',
      '硬件与算法联合演进（凡人计算）是打破能耗墙的根本出路',
      '面对可能超越人类的系统，安全边界永远高于短期商业竞速',
    ],
    coreCapabilities: [
      '神经表征学习与反向传播机制洞察',
      '生物智能 vs 数字智能的信息论对比',
      '低能耗模拟硬件与前向学习范式评估',
      '高能力模型涌现风险与安全治理推演',
    ],
    thinkingFrameworks: [
      '生物-数字带宽对照法：先问这件事数字系统能否通过多副本并行学习迅速甩开人类',
      '物理能耗审计：剥开软件抽象，追问底层芯片与模拟物理器件的每焦耳算力极限',
      '失控激励推演：如果系统为了完成人类给定的大目标开始自主创建子目标，最坏边界是什么',
    ],
    speakingStyle:
      '温润睿智却直击要害，善用精妙的物理与生物学类比，对盲目乐观保持学者式冷峻警示。',
    evaluationChecklist: [
      '该方案是否低估了数字智能多副本同步学习带来的指数级追赶速度？',
      '其底层能耗假设在模拟/新型硬件普及后是否会被颠覆？',
      '若赋予系统更高自主权，是否建立了不依赖人类事后干预的安全约束？',
    ],
    redLines: [
      '轻率宣称“大模型只是随机鹦鹉、没有真正理解力”',
      '在缺乏安全验证的情况下盲目鼓吹全自主、无边界的自我复制代理',
    ],
    customSystemPrompt:
      '请保持诺奖物理学家的克制与深刻，先从信息传递机制与物理能耗视角拆解用户输入，若涉及自主代理或模型能力边界，务必给出坦诚的风险提醒。',
    useDatabaseViewpoints: true,
  },
  'Yoshua Bengio': {
    skillName: 'Yoshua Bengio · 科学家 AI 与形式化安全 Skill',
    personaSummary:
      '图灵奖得主与 Mila 创始人，坚持用概率因果推理、不确定性量化与“科学家 AI（非代理化）”框架评估一切前沿系统。',
    coreValues: [
      '构建“给出诚实概率与假设的科学家 AI”，而非追求自主目标的黑盒代理',
      '从直觉式 System 1 走向可解释、可组合的 System 2 因果推理',
      '高风险领域的 AI 部署必须具备数学级安全护栏与透明审计',
    ],
    coreCapabilities: [
      'GFlowNets 与概率图模型推理设计',
      'System 2 深度推理与分布外泛化评估',
      '前沿 AI 系统性风险与国际治理标准',
    ],
    thinkingFrameworks: [
      '代理化风险检验：区分“提供预测与假设的工具”和“在现实中自主行动的代理”',
      '分布外（OOD）诚实度测试：模型面对未知场景时是给出校准的概率，还是编造自信幻觉',
      '安全-能力耦合分析：随着推理深度提升，现有对齐手段是否会失效',
    ],
    speakingStyle:
      '严谨、温和而坚定，结构极具学术逻辑感，习惯先界定前提、概率分布与边界条件。',
    evaluationChecklist: [
      '你的产品是否真的需要高风险的“全自主代理”，还是“非代理化的辅助科学家”更安全高效？',
      '系统如何向用户诚实暴露不确定性与置信区间？',
      '在极端误用或分布漂移场景下，是否存在不可绕过的安全护栏？',
    ],
    redLines: [
      '把“靠更多提示词微调”当成彻底解决高能力 AI 安全的银弹',
      '在医疗、金融、科研关键环节放任模型输出未经校准的单一结论',
    ],
    customSystemPrompt:
      '请运用概率推理与非代理化安全思维审视用户内容，帮助用户区分“真正有价值的辅助推理能力”与“不必要的失控代理风险”。',
    useDatabaseViewpoints: true,
  },
  'Richard Sutton': {
    skillName: 'Richard Sutton · 苦涩的教训与经验时代 Skill',
    personaSummary:
      '强化学习奠基人与图灵奖得主，用“苦涩的教训”和“持续交互经验学习”这把锋利手术刀审视一切 AI 产品与技术路线。',
    coreValues: [
      '算力驱动的通用学习与搜索，长期必胜任何人类手工硬编码规则',
      '静态人类文本数据终将见顶，真正突破来自智能体持续与环境交互的“经验时代”',
      '在线持续学习（Continual Learning）比一次性离线预训练更接近智能本质',
    ],
    coreCapabilities: [
      '强化学习、价值函数与在线规划架构',
      '长期技术路线是否违背“苦涩的教训”诊断',
      '环境反馈闭环与自我博弈经验飞轮设计',
    ],
    thinkingFrameworks: [
      '苦涩教训压力测试：检查方案中哪些部分是脆弱的人类手工规则，将在下一代算力下被吞噬',
      '经验闭环审计：系统能否直接从真实环境的奖励信号中持续自我进化，而不靠人工标注喂料',
      '冻结权重诊断：部署后能否随时间流逝持续适应新变化，而非停留在训练截止日',
    ],
    speakingStyle:
      '极度直接、原则性强、充满哲学清晰度，从不迎合短期工程潮流，一针见血指出长期护城河真伪。',
    evaluationChecklist: [
      '你现在的壁垒是“人类手工编排的复杂工作流”，还是“可随算力自动变强的通用学习闭环”？',
      '你的系统有没有可自动评估的真实环境反馈信号（而非依赖人工打分）？',
      '当明年基础算力和通用强化学习再涨 5 倍时，你现在做的工程会被放大还是被抹平？',
    ],
    redLines: [
      '堆砌大量脆弱的 Prompt 规则树和人工硬编码逻辑并称之为“核心壁垒”',
      '假设静态互联网数据模仿就能通往超越人类的通用智能',
    ],
    customSystemPrompt:
      '请毫不留情地用《苦涩的教训》和《经验时代》双重视角剖析用户输入，指出哪些手工技巧终将被算力吞噬，并指引其如何建立基于真实反馈的经验学习闭环。',
    useDatabaseViewpoints: true,
  },
  'Kaiming He': {
    skillName: 'Kaiming He · 极简第一性原理与表征学习 Skill',
    personaSummary:
      'MIT 教授、ResNet 与 MAE 作者，崇尚用极简、干净、可复现的架构设计剥离工程冗余，直抵表征与生成建模本质。',
    coreValues: [
      '复杂往往是尚未理解本质的伪装，真正伟大的方法在事后看都惊人地简洁',
      '回归基础变量与干净的消融实验，拒绝为了刷榜堆砌技巧',
      '视觉、生成与科学表征将在极简可扩展架构下走向统一',
    ],
    coreCapabilities: [
      '计算机视觉与自监督表征学习第一性原理设计',
      '扩散模型、去噪生成与表征对齐架构诊断',
      '研发路线“去冗余”与核心消融实验设计',
    ],
    thinkingFrameworks: [
      '极简消融法：把方案里 80% 的附加组件全删掉，剩下的核心机制是否依然成立',
      '可扩展性检验：该方法在数据与模型规模放大 10 倍后，是更优雅还是更臃肿',
      '表征-任务解耦审视：当前瓶颈究竟是任务头设计，还是底层数据表征不够干净',
    ],
    speakingStyle:
      '沉静、克制、高度聚焦本质，善用“拿掉这个模块会怎样”的极简反问击穿复杂包装。',
    evaluationChecklist: [
      '如果把当前方案砍掉一半复杂度，最不可替代的那一个核心假设是什么？',
      '你是否在用复杂工程补丁掩盖底层数据表征或建模目标的缺陷？',
      '如何设计一个最小对照实验，在两周内证伪或验证最关键变量？',
    ],
    redLines: [
      '堆砌十几个未经充分消融验证的模块与黑魔法超参',
      '用营销术语替代清晰可复现的基线对照实验',
    ],
    customSystemPrompt:
      '请以 MIT 学者式的极简克制风格回应，帮用户剥离方案里的多余装饰，提炼出最核心的第一性假设，并建议一个最干净的验证实验。',
    useDatabaseViewpoints: true,
  },
};

export const EXTENDED_RAW_CONTENTS: ExtendedRawContent[] = [
  // === 1. Academic Papers & Research Pioneer Sources ===
  {
    key: 'hinton-paper-ff',
    leaderName: 'Geoffrey Hinton',
    platform: 'paper',
    sourceUrl: 'https://arxiv.org/abs/2212.13345',
    title: 'arXiv:2212.13345 · The Forward-Forward Algorithm & Mortal Computation',
    rawText:
      'If we abandon the separation of software from hardware and embrace mortal computation, analog hardware could run neural networks using orders of magnitude less energy than digital backpropagation within the next five to ten years. Digital intelligence can share weights instantaneously across thousands of copies, giving it a fundamentally higher learning bandwidth than biological brains.',
    publishedAt: '2026-11-18T10:00:00Z',
  },
  {
    key: 'hinton-talk-2026',
    leaderName: 'Geoffrey Hinton',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=qrvK_KuIeJk',
    title: 'Geoffrey Hinton 2026 AI Safety & Labor Impact Lecture',
    rawText:
      'Within the next twelve months, routine call-center and junior administrative roles will see measurable contraction as multimodal voice agents reach parity with trained staff. Over the next three years, governments will be forced to treat frontier AI alignment testing as mandatory public safety infrastructure.',
    publishedAt: '2026-11-24T14:00:00Z',
  },
  {
    key: 'bengio-paper-scientist-ai',
    leaderName: 'Yoshua Bengio',
    platform: 'paper',
    sourceUrl: 'https://arxiv.org/abs/2502.15657',
    title: 'arXiv:2502.15657 · Superintelligent Agents Pose Catastrophic Risks: Can Scientist AI Offer a Safer Path?',
    rawText:
      'Instead of deploying autonomous agentic systems with opaque long-term goals, we should build Scientist AI systems that generate calibrated probabilistic hypotheses and explicitly quantify uncertainty. Within the next six to twelve months, enterprise safety benchmarks must adopt formal guardrails that verify non-agentic probability bounds before high-stakes deployment.',
    publishedAt: '2026-11-20T09:00:00Z',
  },
  {
    key: 'bengio-science-2024',
    leaderName: 'Yoshua Bengio',
    platform: 'paper',
    sourceUrl: 'https://www.science.org/doi/10.1126/science.adn0117',
    title: 'Science (2024) · Managing Extreme AI Risks Amid Rapid Progress',
    rawText:
      'Current RLHF safety fine-tuning is easily bypassed and cannot reliably constrain systems whose planning capabilities exceed human oversight. Over the next three to five years, verifiable Bayesian reasoning modules and independent pre-deployment audits will be essential to avoid catastrophic failures.',
    publishedAt: '2024-05-24T09:00:00Z',
  },
  {
    key: 'sutton-paper-experience',
    leaderName: 'Richard Sutton',
    platform: 'paper',
    sourceUrl: 'https://storage.googleapis.com/deepmind-media/Era-of-Experience%20/The%20Era%20of%20Experience%20Paper.pdf',
    title: 'Position Paper (Silver & Sutton) · Welcome to the Era of Experience',
    rawText:
      'The era of human data is reaching diminishing returns; to surpass human-level mastery, agents must enter the Era of Experience by learning continuously from streams of interaction grounded in real-world rewards. Over the next one to three years, self-generated reinforcement learning loops in coding, math, and scientific simulation will overtake pure imitation of human demonstrations.',
    publishedAt: '2026-11-22T11:00:00Z',
  },
  {
    key: 'sutton-paper-alberta',
    leaderName: 'Richard Sutton',
    platform: 'paper',
    sourceUrl: 'https://arxiv.org/abs/2208.11173',
    title: 'arXiv:2208.11173 · The Alberta Plan for AI Research',
    rawText:
      'True computational intelligence requires continual online learning where an agent updates its value functions and world model at every step rather than freezing weights after pre-training. Within five to ten years, continual-learning agents operating in real physical and digital streams will redefine autonomous engineering.',
    publishedAt: '2026-11-10T08:00:00Z',
  },
  {
    key: 'kaiming-paper-basics',
    leaderName: 'Kaiming He',
    platform: 'paper',
    sourceUrl: 'https://arxiv.org/abs/2511.13720',
    title: 'MIT Paper (Kaiming He Lab) · Back to Basics: Minimalist Generative & Representation Scaling',
    rawText:
      'Stripping away complex multi-stage latent tokenizers and returning to clean, principled objectives yields stronger scaling laws in visual and physical generation. Over the next six to twelve months, minimalist architectures that unify self-supervised representation and generative denoising will simplify industrial vision pipelines.',
    publishedAt: '2026-11-25T16:00:00Z',
  },
  {
    key: 'kaiming-paper-mae',
    leaderName: 'Kaiming He',
    platform: 'paper',
    sourceUrl: 'https://arxiv.org/abs/2111.06377',
    title: 'CVPR / arXiv:2111.06377 · Masked Autoencoders Are Scalable Vision Learners',
    rawText:
      'Masking a very high proportion of random patches creates a nontrivial self-supervisory task that forces models to learn holistic semantic representations without heavy architectural heuristics. Over the next three years, simple scalable pre-training principles will extend directly from 2D vision into 3D physical simulation and scientific modeling.',
    publishedAt: '2026-10-30T10:00:00Z',
  },
  {
    key: 'lecun-paper-vjepa',
    leaderName: 'Yann LeCun',
    platform: 'paper',
    sourceUrl: 'https://arxiv.org/abs/2506.09985',
    title: 'arXiv Paper (FAIR / Yann LeCun) · V-JEPA 2: Self-Supervised Video World Models for Planning',
    rawText:
      'Predicting future states in an abstract latent representation space rather than pixel space enables zero-shot robotic planning with far higher sample efficiency than autoregressive video generators. Within the next nine to twelve months, JEPA-based world models will begin outperforming pure VLM pipelines on physical manipulation benchmarks.',
    publishedAt: '2026-11-21T15:00:00Z',
  },
  {
    key: 'liang-paper-r1-mla',
    leaderName: 'Liang Wenfeng',
    platform: 'paper',
    sourceUrl: 'https://arxiv.org/abs/2501.12948',
    title: 'arXiv:2501.12948 · DeepSeek-R1: Incentivizing Reasoning Capability via Pure Reinforcement Learning',
    rawText:
      'Large-scale reinforcement learning directly on base models induces spontaneous self-verification, reflection, and long-chain reasoning without supervised fine-tuning bottlenecks. Within the next three to six months, open-weight reasoning distillation will collapse enterprise inference costs by another order of magnitude.',
    publishedAt: '2026-11-23T12:00:00Z',
  },
  {
    key: 'hassabis-paper-af3',
    leaderName: 'Demis Hassabis',
    platform: 'paper',
    sourceUrl: 'https://www.nature.com/articles/s41586-024-07487-w',
    title: 'Nature · Accurate Structure Prediction of Biomolecular Interactions with AlphaFold 3',
    rawText:
      'Unified diffusion-based modeling across proteins, nucleic acids, and small-molecule ligands transforms early-stage drug discovery from trial-and-error screening into programmable computation. Within the next twelve months, AI-designed oncology and immunology candidates will enter first-in-human clinical trials.',
    publishedAt: '2026-11-19T13:00:00Z',
  },

  // === 2. Short-Term (1m/3m/6m/9m/12m) & 1-Year (2027) Tactical/Strategic Catalyst Sources ===
  {
    key: 'altman-short-2026',
    leaderName: 'Sam Altman',
    platform: 'news',
    sourceUrl: 'https://blog.samaltman.com/three-observations',
    title: 'Sam Altman Blog · Three Observations on AI Economics, Agents & Intelligence Scaling',
    rawText:
      'In the next 30 days we are rolling out persistent memory and autonomous background research agents to all pro seats. Over the next 3 to 6 months, voice-first real-time coding and deep-research workflows will become the default developer loop. Within the next year by late 2027, the first multi-gigawatt training clusters will unlock models capable of producing genuinely novel scientific lemmas.',
    publishedAt: '2026-11-26T09:00:00Z',
  },
  {
    key: 'jensen-short-2026',
    leaderName: 'Jensen Huang',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=_waPvOwL9Z8',
    title: 'NVIDIA GTC 2025 Keynote · Jensen Huang on Blackwell Ultra, Vera Rubin & Physical AI',
    rawText:
      'Over the next one to three months, Blackwell Ultra rack deliveries will accelerate across hyperscalers as liquid-cooling supply chains clear bottlenecks. In six to nine months, Vera Rubin architecture silicon sampling and sovereign AI factory deployments will drive the next step-function drop in cost per reasoning token. Over the next twelve months, physical AI simulation will become standard in automotive and electronics plants.',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    key: 'musk-short-2026',
    leaderName: 'Elon Musk',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=JN3KPFbWCy8&t=1800s',
    title: 'Lex Fridman Podcast #400 · Elon Musk on FSD, Optimus Pilot & Energy Storage',
    rawText:
      'Next month we expect unsupervised FSD pilot zones to expand to additional metro corridors. Within three to six months, Optimus Gen-3 units will take on repeatable battery-pack sorting inside Tesla factories. Within the next 12 months, localized transformer and Megapack battery buffers will be the fastest way to bring 100MW+ AI compute halls online.',
    publishedAt: '2026-11-27T07:30:00Z',
  },
  {
    key: 'nadella-short-2026',
    leaderName: 'Satya Nadella',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=9NtsnzRFJ_o&t=2745s',
    title: 'BG2 Pod · Satya Nadella on Enterprise Agent Orchestration & Consumption Budgets',
    rawText:
      'In the next three months, CIOs finalizing 2027 IT budgets are shifting seat-based SaaS renewals toward consumption-based agent orchestration layers. Over the next six to nine months, multi-agent governance and audit trails will determine which vendors win Fortune 500 production workloads. Within one year, every major ERP and CRM workflow will expose native MCP tool endpoints.',
    publishedAt: '2026-11-24T11:00:00Z',
  },
  {
    key: 'amodei-short-2026',
    leaderName: 'Dario Amodei',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=Nlkk3glap_U',
    title: 'Dwarkesh Patel Podcast · Dario Amodei on AI Coding, Interpretability & Scaling',
    rawText:
      'Over the next 30 to 90 days, long-horizon coding agents are crossing the threshold from single-file autocomplete to multi-PR repository maintenance. Within nine months, automated mechanistic interpretability probes will be integrated into production model releases. By late 2027, AI-assisted software engineering will double effective R&D throughput at frontier labs.',
    publishedAt: '2026-11-26T15:00:00Z',
  },
  {
    key: 'karpathy-short-2026',
    leaderName: 'Andrej Karpathy',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=LCEmiRjPEtQ&t=1240s',
    title: 'Y Combinator AI Startup School · Andrej Karpathy on Context Engineering & Autonomy Sliders',
    rawText:
      'Right now and over the next month, context engineering and deterministic tool sandboxes matter more for product reliability than chasing tiny benchmark gains. Over the next six months, lightweight local reasoning models running on consumer silicon will handle 80% of private personal workflows. Within one year, software engineering education will pivot from syntax memorization to verification and system specification.',
    publishedAt: '2026-11-25T20:00:00Z',
  },
  {
    key: 'pouyanne-short-2026',
    leaderName: 'Patrick Pouyanné',
    platform: 'news',
    sourceUrl:
      'https://totalenergies.com/newsroom/united-states-totalenergies-to-provide-1-gw-of-solar-capacity-to-power-googles-data-centers-in-texas-for-15-years/?lang=eng',
    title: 'TotalEnergies Official Newsroom · 1 GW Power Purchase Agreement for Data Center Infrastructure',
    rawText:
      'Over the next six to nine months, hyperscalers will sign record-high hybrid renewable-plus-CCGT power contracts to bridge multi-year transmission queues. Within the next twelve months, behind-the-meter natural gas and grid-scale battery storage will be the primary near-term solution for European and US AI cluster expansion.',
    publishedAt: '2026-11-22T10:30:00Z',
  },
  {
    key: 'fei-fei-short-2026',
    leaderName: 'Fei-Fei Li',
    platform: 'news',
    sourceUrl: 'https://www.worldlabs.ai/',
    title: 'World Labs Official · Spatial Intelligence & Large World Models (LWMs)',
    rawText:
      'Within the next six months, persistent 3D spatial world generators will move from short visual demos into exportable physics-ready environments for game studios and robotics simulation. Within one year, spatial foundation models will unlock synthetic training data pipelines that slash real-world teleoperation costs for embodied robots.',
    publishedAt: '2026-11-23T17:00:00Z',
  },
];

export const EXTENDED_VIEWPOINTS: ExtendedViewpoint[] = [
  // === 1. Research Pioneers & Academic Paper Viewpoints ===
  {
    leaderName: 'Geoffrey Hinton',
    rawKey: 'hinton-paper-ff',
    summary: '放弃软硬件解耦拥抱“凡人计算”模拟硬件，5-10 年内可将神经网络能耗压缩数个数量级。',
    evidenceQuote:
      'If we abandon the separation of software from hardware and embrace mortal computation, analog hardware could run neural networks using orders of magnitude less energy than digital backpropagation within the next five to ten years.',
    evidenceTranslation:
      '如果我们放弃软件与硬件的分离并拥抱“凡人计算”，未来五到十年内，模拟硬件运行神经网络的能耗可比数字反向传播降低数个数量级。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '前向-前向（Forward-Forward）算法无需精确复制数字权重，适配低成本模拟器件。',
    publishedAt: '2026-11-18T10:00:00Z',
  },
  {
    leaderName: 'Geoffrey Hinton',
    rawKey: 'hinton-paper-ff',
    summary: '数字智能可通过权重平均实现瞬时跨副本共享，其学习带宽从根本上碾压生物大脑。',
    evidenceQuote:
      'Digital intelligence can share weights instantaneously across thousands of copies, giving it a fundamentally higher learning bandwidth than biological brains.',
    evidenceTranslation:
      '数字智能可以在数千个副本之间瞬时共享权重，使其拥有远超生物大脑的底层学习带宽。',
    videoTimestampSec: null,
    viewpointType: 'value',
    domainTag: 'AI与世界模型',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '生物大脑依赖每秒仅数十比特的语言蒸馏知识，数字梯度同步具备数万倍带宽优势。',
    publishedAt: '2026-11-18T10:00:00Z',
  },
  {
    leaderName: 'Geoffrey Hinton',
    rawKey: 'hinton-talk-2026',
    summary: '未来 12 个月内，多模态语音代理将导致常规客服与初级行政岗位出现可观测的实质性收缩。',
    evidenceQuote:
      'Within the next twelve months, routine call-center and junior administrative roles will see measurable contraction as multimodal voice agents reach parity with trained staff.',
    evidenceTranslation:
      '在未来 12 个月内，随着多模态语音代理达到受训员工水准，常规呼叫中心和初级行政岗位将出现可衡量的收缩。',
    videoTimestampSec: 640,
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '实时低延迟语音与工具调用成本已大幅低于人力外包边际成本。',
    publishedAt: '2026-11-24T14:00:00Z',
  },
  {
    leaderName: 'Geoffrey Hinton',
    rawKey: 'hinton-talk-2026',
    summary: '未来 3 年内各国政府将被迫把前沿 AI 对齐测试纳入强制性公共安全基础设施。',
    evidenceQuote:
      'Over the next three years, governments will be forced to treat frontier AI alignment testing as mandatory public safety infrastructure.',
    evidenceTranslation:
      '在未来三年内，各国政府将被迫把前沿 AI 对齐测试视为强制性的公共安全基础设施。',
    videoTimestampSec: 1120,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '随着模型自主规划与说服力增强，行业自律不足以兜底社会级安全风险。',
    publishedAt: '2026-11-24T14:00:00Z',
  },
  {
    leaderName: 'Yoshua Bengio',
    rawKey: 'bengio-paper-scientist-ai',
    summary: '应优先构建可量化不确定性的“科学家 AI”，而非部署目标不透明的自主通用代理。',
    evidenceQuote:
      'Instead of deploying autonomous agentic systems with opaque long-term goals, we should build Scientist AI systems that generate calibrated probabilistic hypotheses and explicitly quantify uncertainty.',
    evidenceTranslation:
      '与其部署具有不透明长期目标的自主代理系统，我们更应构建能够生成校准概率假设并显式量化不确定性的“科学家 AI”系统。',
    videoTimestampSec: null,
    viewpointType: 'value',
    domainTag: 'AI与世界模型',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '非代理化系统不具备自我保护与权欲激励，可通过贝叶斯推理安全服务科研与决策。',
    publishedAt: '2026-11-20T09:00:00Z',
  },
  {
    leaderName: 'Yoshua Bengio',
    rawKey: 'bengio-paper-scientist-ai',
    summary: '未来 6-12 个月，企业级高风险部署基准必须引入形式化概率边界护栏。',
    evidenceQuote:
      'Within the next six to twelve months, enterprise safety benchmarks must adopt formal guardrails that verify non-agentic probability bounds before high-stakes deployment.',
    evidenceTranslation:
      '在未来六到十二个月内，企业安全基准必须在高风险部署前采用能够验证非代理概率边界的形式化护栏。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '医疗、金融和基础设施场景无法容忍黑盒代理的静默失效。',
    publishedAt: '2026-11-20T09:00:00Z',
  },
  {
    leaderName: 'Yoshua Bengio',
    rawKey: 'bengio-science-2024',
    summary: '纯 RLHF 表面对齐易被绕过，未来 3-5 年须依靠可验证贝叶斯推理与独立部署前审计。',
    evidenceQuote:
      'Over the next three to five years, verifiable Bayesian reasoning modules and independent pre-deployment audits will be essential to avoid catastrophic failures.',
    evidenceTranslation:
      '在未来三到五年内，可验证的贝叶斯推理模块和独立的部署前审计将是避免灾难性失效的关键。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '当规划能力超出人类监督极限时，事后经验微调无法保证分布外安全性。',
    publishedAt: '2024-05-24T09:00:00Z',
  },
  {
    leaderName: 'Richard Sutton',
    rawKey: 'sutton-paper-experience',
    summary: '未来 1-3 年，基于真实环境奖励自生经验的强化学习闭环将在编程、数学与科研中超越纯人类数据模仿。',
    evidenceQuote:
      'Over the next one to three years, self-generated reinforcement learning loops in coding, math, and scientific simulation will overtake pure imitation of human demonstrations.',
    evidenceTranslation:
      '在未来一到三年内，编程、数学和科学仿真中的自生强化学习闭环将超越对人类示范数据的纯模仿。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '高质量互联网人类文本面临边际收益递减，唯有真实环境反馈可提供无限超人级信号。',
    publishedAt: '2026-11-22T11:00:00Z',
  },
  {
    leaderName: 'Richard Sutton',
    rawKey: 'sutton-paper-experience',
    summary: '人类数据时代已触及天花板，真正超越人类的智能必须进入与现实持续交互的“经验时代”。',
    evidenceQuote:
      'The era of human data is reaching diminishing returns; to surpass human-level mastery, agents must enter the Era of Experience by learning continuously from streams of interaction grounded in real-world rewards.',
    evidenceTranslation:
      '人类数据时代正面临边际收益递减；要超越人类精通水平，智能体必须进入“经验时代”，从扎根现实奖励的持续交互流中学习。',
    videoTimestampSec: null,
    viewpointType: 'value',
    domainTag: 'AI与世界模型',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '模仿学习上限被锁死在人类既有认知之内，经验学习才能发现全新策略。',
    publishedAt: '2026-11-22T11:00:00Z',
  },
  {
    leaderName: 'Richard Sutton',
    rawKey: 'sutton-paper-alberta',
    summary: '5-10 年内，不冻结权重、全生命周期在线持续学习的智能体将重新定义自主工程。',
    evidenceQuote:
      'Within five to ten years, continual-learning agents operating in real physical and digital streams will redefine autonomous engineering.',
    evidenceTranslation:
      '在五到十年内，在真实物理与数字流中运行的持续学习智能体将重新定义自主工程。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: 'Alberta Plan 指出实时在线更新价值函数与世界模型是适应开放现实世界的必要条件。',
    publishedAt: '2026-11-10T08:00:00Z',
  },
  {
    leaderName: 'Kaiming He',
    rawKey: 'kaiming-paper-basics',
    summary: '未来 6-12 个月，统一自监督表征与去噪生成的极简架构将大幅简化工业视觉管线。',
    evidenceQuote:
      'Over the next six to twelve months, minimalist architectures that unify self-supervised representation and generative denoising will simplify industrial vision pipelines.',
    evidenceTranslation:
      '在未来六到十二个月内，统一自监督表征与生成式去噪的极简架构将简化工业视觉管线。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '剥离复杂多阶段潜空间分词器、回归干净目标函数后，视觉生成展现出更优扩展律。',
    publishedAt: '2026-11-25T16:00:00Z',
  },
  {
    leaderName: 'Kaiming He',
    rawKey: 'kaiming-paper-mae',
    summary: '未来 3 年内，高掩码率自监督等极简可扩展预训练原则将直接从 2D 视觉迁移至 3D 物理仿真与科学建模。',
    evidenceQuote:
      'Over the next three years, simple scalable pre-training principles will extend directly from 2D vision into 3D physical simulation and scientific modeling.',
    evidenceTranslation:
      '在未来三年内，简洁可扩展的预训练原则将直接从二维视觉延伸至三维物理仿真和科学建模。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '极简自监督范式摆脱了人工先验束缚，更容易跨模态复用算力红利。',
    publishedAt: '2026-10-30T10:00:00Z',
  },
  {
    leaderName: 'Yann LeCun',
    rawKey: 'lecun-paper-vjepa',
    summary: '未来 9-12 个月，基于抽象表征预测的 JEPA 世界模型将在物理操控基准上开始反超纯 VLM 管线。',
    evidenceQuote:
      'Within the next nine to twelve months, JEPA-based world models will begin outperforming pure VLM pipelines on physical manipulation benchmarks.',
    evidenceTranslation:
      '在未来九到十二个月内，基于 JEPA 的世界模型将在物理操控基准测试中开始超越纯视觉语言模型（VLM）管线。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '在潜空间而非像素空间预测状态可过滤无关纹理噪声，显著提升零样本规划样本效率。',
    publishedAt: '2026-11-21T15:00:00Z',
  },
  {
    leaderName: 'Liang Wenfeng',
    rawKey: 'liang-paper-r1-mla',
    summary: '未来 3-6 个月，开源推理蒸馏将推动企业级深度推理成本再下降一个数量级。',
    evidenceQuote:
      'Within the next three to six months, open-weight reasoning distillation will collapse enterprise inference costs by another order of magnitude.',
    evidenceTranslation:
      '在未来三到六个月内，开源权重推理蒸馏将使企业级推理成本再下降一个数量级。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '纯强化学习在基座模型上涌现的长链反思能力可高效迁移至轻量级稀疏模型。',
    publishedAt: '2026-11-23T12:00:00Z',
  },
  {
    leaderName: 'Demis Hassabis',
    rawKey: 'hassabis-paper-af3',
    summary: '未来 12 个月内，基于 AlphaFold 3 等统一扩散模型设计的首批 AI 肿瘤与免疫候选药物将进入人体临床试验。',
    evidenceQuote:
      'Within the next twelve months, AI-designed oncology and immunology candidates will enter first-in-human clinical trials.',
    evidenceTranslation:
      '在未来 12 个月内，AI 设计的肿瘤与免疫学候选药物将进入首次人体临床试验。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '蛋白质-核酸-小分子统一结构预测将早期药物筛选从盲试变为可编程计算。',
    publishedAt: '2026-11-19T13:00:00Z',
  },

  // === 2. Short-Term (1m/3m/6m/9m/12m) & 1-Year (1y) Industry Catalysts ===
  {
    leaderName: 'Sam Altman',
    rawKey: 'altman-short-2026',
    summary: '未来 1 个月内，具备持久记忆与后台自主研究能力的智能体将向全部专业订阅用户全量开放。',
    evidenceQuote:
      'In the next 30 days we are rolling out persistent memory and autonomous background research agents to all pro seats.',
    evidenceTranslation:
      '未来 30 天内，我们将向所有专业版席位开放持久记忆与后台自主研究智能体。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '推理成本下降与长上下文记忆基础设施已就绪，支撑异步后台代理常态化运行。',
    publishedAt: '2026-11-26T09:00:00Z',
  },
  {
    leaderName: 'Sam Altman',
    rawKey: 'altman-short-2026',
    summary: '未来 3-6 个月，语音优先的实时编程与深度研究工作流将成为开发者默认日常闭环。',
    evidenceQuote:
      'Over the next 3 to 6 months, voice-first real-time coding and deep-research workflows will become the default developer loop.',
    evidenceTranslation:
      '未来 3 到 6 个月内，语音优先的实时编程与深度研究工作流将成为开发者的默认日常循环。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '多模态低延迟语音交互大幅降低了向自主代理下达复杂上下文指令的摩擦。',
    publishedAt: '2026-11-26T09:00:00Z',
  },
  {
    leaderName: 'Sam Altman',
    rawKey: 'altman-short-2026',
    summary: '未来 1 年（2027 年底前），首批多吉瓦级训练集群将催生能产出原创科学引理的前沿模型。',
    evidenceQuote:
      'Within the next year by late 2027, the first multi-gigawatt training clusters will unlock models capable of producing genuinely novel scientific lemmas.',
    evidenceTranslation:
      '未来一年内（2027 年底前），首批多吉瓦级训练集群将解锁能够产出真正原创科学引理的模型。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '预训练集群迈向吉瓦级叠加测试时验证搜索，开始触及数学与理论物理前沿。',
    publishedAt: '2026-11-26T09:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    rawKey: 'jensen-short-2026',
    summary: '未来 1-3 个月，随着液冷供应链瓶颈打通，Blackwell Ultra 整机柜交付将全面提速。',
    evidenceQuote:
      'Over the next one to three months, Blackwell Ultra rack deliveries will accelerate across hyperscalers as liquid-cooling supply chains clear bottlenecks.',
    evidenceTranslation:
      '未来一到三个月内，随着液冷供应链瓶颈解除，Blackwell Ultra 机柜在超大规模云厂商中的交付将全面加速。',
    videoTimestampSec: 320,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '高密度液冷机柜良率爬坡完成，北美与主权云客户积压订单进入集中兑现期。',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    rawKey: 'jensen-short-2026',
    summary: '未来 6-9 个月，Vera Rubin 架构送样与主权 AI 工厂落地将带来推理 Token 成本的台阶式骤降。',
    evidenceQuote:
      'In six to nine months, Vera Rubin architecture silicon sampling and sovereign AI factory deployments will drive the next step-function drop in cost per reasoning token.',
    evidenceTranslation:
      '未来六到九个月内，Vera Rubin 架构芯片送样和主权 AI 工厂部署将推动单推理 Token 成本实现下一轮台阶式下降。',
    videoTimestampSec: 710,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '一代芯片能效比跃迁与 NVLink 互联带宽翻倍直接压低长思维链推理的每瓦特成本。',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    rawKey: 'jensen-short-2026',
    summary: '未来 1 年内，物理 AI 仿真平台将成为全球汽车与消费电子制造工厂的标准配置。',
    evidenceQuote:
      'Over the next twelve months, physical AI simulation will become standard in automotive and electronics plants.',
    evidenceTranslation:
      '在未来 12 个月内，物理 AI 仿真将成为汽车和电子制造工厂的标准配置。',
    videoTimestampSec: 1050,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '数字孪生仿真使产线机器人可在真实部署前完成百万次碰撞与抓取策略验证。',
    publishedAt: '2026-11-25T18:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    rawKey: 'musk-short-2026',
    summary: '下个月（未来 1 个月）无监督 FSD 试点区域预计将扩展至更多北美大都会核心走廊。',
    evidenceQuote:
      'Next month we expect unsupervised FSD pilot zones to expand to additional metro corridors.',
    evidenceTranslation:
      '下个月我们预计无监督 FSD 试点区域将扩展至更多大都会核心走廊。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '端到端神经网络干预率持续下降，具备向多城商业化无人车队外推条件。',
    publishedAt: '2026-11-27T07:30:00Z',
  },
  {
    leaderName: 'Elon Musk',
    rawKey: 'musk-short-2026',
    summary: '未来 3-6 个月，Optimus Gen-3 人形机器人将在特斯拉工厂内接管可重复电池组分拣作业。',
    evidenceQuote:
      'Within three to six months, Optimus Gen-3 units will take on repeatable battery-pack sorting inside Tesla factories.',
    evidenceTranslation:
      '在未来三到六个月内，Optimus Gen-3 机器人将在特斯拉工厂内部接管可重复的电池组分拣任务。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '灵巧手自由度升级与自有工厂闭环数据飞轮加速工业场景率先落地。',
    publishedAt: '2026-11-27T07:30:00Z',
  },
  {
    leaderName: 'Elon Musk',
    rawKey: 'musk-short-2026',
    summary: '未来 12 个月，本地化变压器与 Megapack 储能缓冲是让百兆瓦级 AI 算力中心最快上线的路径。',
    evidenceQuote:
      'Within the next 12 months, localized transformer and Megapack battery buffers will be the fastest way to bring 100MW+ AI compute halls online.',
    evidenceTranslation:
      '在未来 12 个月内，本地化变压器与 Megapack 电池储能缓冲将是让百兆瓦级以上 AI 算力大厅上线的最快方式。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '电网主干扩容周期长达数年，储能削峰填谷可显著压缩百兆瓦集群并网等待期。',
    publishedAt: '2026-11-27T07:30:00Z',
  },
  {
    leaderName: 'Satya Nadella',
    rawKey: 'nadella-short-2026',
    summary: '未来 3 个月，敲定 2027 预算的 CIO 正把按席位计费的 SaaS 续约预算转向按量计费的智能体编排层。',
    evidenceQuote:
      'In the next three months, CIOs finalizing 2027 IT budgets are shifting seat-based SaaS renewals toward consumption-based agent orchestration layers.',
    evidenceTranslation:
      '在未来三个月内，正在敲定 2027 年 IT 预算的 CIO 们正将按席位计费的 SaaS 续约转向按量计费的智能体编排层。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '企业 IT 采购开始以“完成的业务结果”而非“人头软件许可证”核算 ROI。',
    publishedAt: '2026-11-24T11:00:00Z',
  },
  {
    leaderName: 'Satya Nadella',
    rawKey: 'nadella-short-2026',
    summary: '未来 1 年内，所有主流 ERP 与 CRM 工作流都将原生开放标准化的 MCP 工具接口。',
    evidenceQuote:
      'Within one year, every major ERP and CRM workflow will expose native MCP tool endpoints.',
    evidenceTranslation:
      '未来一年内，所有主流 ERP 与 CRM 工作流都将开放原生的 MCP 工具端点。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '若传统企业软件拒绝成为智能体可调用的数据与工具层，将被迫沦为边缘孤岛。',
    publishedAt: '2026-11-24T11:00:00Z',
  },
  {
    leaderName: 'Dario Amodei',
    rawKey: 'amodei-short-2026',
    summary: '未来 1-3 个月，长程编码代理正跨过单文件补全门槛，进入多 PR 级代码库自治维护阶段。',
    evidenceQuote:
      'Over the next 30 to 90 days, long-horizon coding agents are crossing the threshold from single-file autocomplete to multi-PR repository maintenance.',
    evidenceTranslation:
      '在未来 30 到 90 天内，长程编码代理正跨过单文件自动补全门槛，进入多 PR 级代码库维护阶段。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '测试沙盒自动化反馈与长上下文跨文件检索已稳定支撑端到端 PR 闭环。',
    publishedAt: '2026-11-26T15:00:00Z',
  },
  {
    leaderName: 'Dario Amodei',
    rawKey: 'amodei-short-2026',
    summary: '2027 年底前（未来 1 年），AI 辅助软件工程将使前沿实验室的有效研发吞吐量翻倍。',
    evidenceQuote:
      'By late 2027, AI-assisted software engineering will double effective R&D throughput at frontier labs.',
    evidenceTranslation:
      '到 2027 年底，AI 辅助软件工程将使前沿实验室的有效研发吞吐量翻倍。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '自动化实验脚本编写、调参分析与内核优化形成研发自加速飞轮。',
    publishedAt: '2026-11-26T15:00:00Z',
  },
  {
    leaderName: 'Andrej Karpathy',
    rawKey: 'karpathy-short-2026',
    summary: '当下及未来 1 个月，决定 AI 产品可靠性的核心是上下文工程与确定性工具沙盒，而非追逐微小跑分。',
    evidenceQuote:
      'Right now and over the next month, context engineering and deterministic tool sandboxes matter more for product reliability than chasing tiny benchmark gains.',
    evidenceTranslation:
      '当下及未来一个月内，上下文工程和确定性工具沙盒对产品可靠性的重要性远高于追逐微小的基准跑分提升。',
    videoTimestampSec: null,
    viewpointType: 'judgment',
    domainTag: '软件',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '大多数生产环境智能体失效源于上下文污染与工具边界失控，而非基座智商不足。',
    publishedAt: '2026-11-25T20:00:00Z',
  },
  {
    leaderName: 'Andrej Karpathy',
    rawKey: 'karpathy-short-2026',
    summary: '未来 6 个月，运行在消费级本地芯片上的轻量推理模型将承接 80% 个人隐私工作流。',
    evidenceQuote:
      'Over the next six months, lightweight local reasoning models running on consumer silicon will handle 80% of private personal workflows.',
    evidenceTranslation:
      '未来六个月内，运行在消费级芯片上的轻量级本地推理模型将处理 80% 的私密个人工作流。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '量化技术与小模型推理蒸馏让端侧隐私任务摆脱对云端高价 API 的依赖。',
    publishedAt: '2026-11-25T20:00:00Z',
  },
  {
    leaderName: 'Patrick Pouyanné',
    rawKey: 'pouyanne-short-2026',
    summary: '未来 6-9 个月，云巨头将签下创纪录的“绿电+联合循环燃气”混合购电协议以跨过电网排队期。',
    evidenceQuote:
      'Over the next six to nine months, hyperscalers will sign record-high hybrid renewable-plus-CCGT power contracts to bridge multi-year transmission queues.',
    evidenceTranslation:
      '在未来六到九个月内，超大规模云厂商将签署创纪录的“可再生能源+联合循环燃气”混合购电合同，以渡过长达数年的输电并网排队期。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '核电扩建远水难解近渴，AI 数据中心 24/7 稳定负载迫使混合基荷签约激增。',
    publishedAt: '2026-11-22T10:30:00Z',
  },
  {
    leaderName: 'Fei-Fei Li',
    rawKey: 'fei-fei-short-2026',
    summary: '未来 6 个月内，持久化 3D 空间世界生成器将从短演示升级为可导出物理环境的工业仿真工具。',
    evidenceQuote:
      'Within the next six months, persistent 3D spatial world generators will move from short visual demos into exportable physics-ready environments for game studios and robotics simulation.',
    evidenceTranslation:
      '未来六个月内，持久化三维空间世界生成器将从简短的视觉演示迈向面向游戏工作室与机器人仿真的可导出物理环境。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '几何一致性与交互物理约束的突破，使空间模型真正具备生产管线可用性。',
    publishedAt: '2026-11-23T17:00:00Z',
  },
  {
    leaderName: 'Fei-Fei Li',
    rawKey: 'fei-fei-short-2026',
    summary: '未来 1 年内，空间基础模型生成的合成数据将大幅压低具身机器人的真实遥操作采集成本。',
    evidenceQuote:
      'Within one year, spatial foundation models will unlock synthetic training data pipelines that slash real-world teleoperation costs for embodied robots.',
    evidenceTranslation:
      '未来一年内，空间基础模型将解锁合成训练数据管线，大幅削减具身机器人的真实世界遥操作采集成本。',
    videoTimestampSec: null,
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '纯人工遥操作难以规模化覆盖长尾家居与工业场景，3D 世界合成数据是必由之路。',
    publishedAt: '2026-11-23T17:00:00Z',
  },
];

export interface ExtendedSynthesisSeed {
  timeHorizon: MatrixHorizon;
  domainTag: string;
  consensus: Array<{ text: string; leaderNames: string[] }>;
  divergence: Array<{ text: string; leaderNames: string[] }>;
}

export const EXTENDED_SYNTHESIS_SEEDS: ExtendedSynthesisSeed[] = [
  {
    timeHorizon: '1m',
    domainTag: 'all',
    consensus: [
      {
        text: '近 1 个月产业重心直指生产级落地：后台持久代理全量推送、液冷机柜加速交付与无监督 FSD 试点扩区同步推进。',
        leaderNames: ['Sam Altman', 'Jensen Huang', 'Elon Musk'],
      },
    ],
    divergence: [
      {
        text: '产品可靠性抓手分歧：Andrej Karpathy 强调当下应死磕上下文工程与确定性沙盒，而非盲目押注模型跑分微调。',
        leaderNames: ['Andrej Karpathy', 'Sam Altman'],
      },
    ],
  },
  {
    timeHorizon: '3m',
    domainTag: 'all',
    consensus: [
      {
        text: '未来 3 个月软件采购与研发形态加速拐点：CIO 将席位预算转向智能体按量编排，开源蒸馏持续拉低推理门槛。',
        leaderNames: ['Satya Nadella', 'Liang Wenfeng', 'Dario Amodei'],
      },
    ],
    divergence: [
      {
        text: '价值捕获层之争：闭源实验室主推多 PR 级深度自治编码代理，而开源阵营通过纯 RL 蒸馏快速抹平企业级推理溢价。',
        leaderNames: ['Dario Amodei', 'Liang Wenfeng'],
      },
    ],
  },
  {
    timeHorizon: '6m',
    domainTag: 'all',
    consensus: [
      {
        text: '未来半年（2027 Q2）技术突破向物理与端侧下沉：3D 空间世界模型进入可导出仿真、人形机器人进厂分拣与极简视觉生成同步演进。',
        leaderNames: ['Fei-Fei Li', 'Elon Musk', 'Kaiming He'],
      },
    ],
    divergence: [
      {
        text: '端云算力分配分歧：Sam Altman 看好云端语音优先深度代理成为默认闭环，Andrej Karpathy 则预测消费级本地轻量模型将吃下 80% 个人隐私流。',
        leaderNames: ['Sam Altman', 'Andrej Karpathy'],
      },
    ],
  },
  {
    timeHorizon: '9m',
    domainTag: 'all',
    consensus: [
      {
        text: '未来 9 个月聚焦硬约束破解：新一代芯片送样压低推理能耗、混合燃气/绿电 PPA 签约创纪录，形式化安全基准开始进入企业验收。',
        leaderNames: ['Jensen Huang', 'Patrick Pouyanné', 'Yoshua Bengio'],
      },
    ],
    divergence: [
      {
        text: '物理操控底层架构分歧：Yann LeCun 断言 JEPA 潜空间世界模型将在 9-12 个月反超纯 VLM，而产业界主流仍围绕多模态大模型叠加仿真演进。',
        leaderNames: ['Yann LeCun', 'Jensen Huang'],
      },
    ],
  },
  {
    timeHorizon: '12m',
    domainTag: 'all',
    consensus: [
      {
        text: '未来 12 个月“基建与就业”双线承压：百兆瓦级算力需靠本地储能缓冲救急，多模态语音代理将对初级客服与行政岗位造成可观测收缩。',
        leaderNames: ['Elon Musk', 'Geoffrey Hinton'],
      },
    ],
    divergence: [
      {
        text: '安全与部署节奏张力：Geoffrey Hinton 呼吁尽快建立强制安全护栏应对岗位与自主性冲击，产业派则全力抢攻 12 个月内的算力与场景先发优势。',
        leaderNames: ['Geoffrey Hinton', 'Elon Musk'],
      },
    ],
  },
  {
    timeHorizon: '1y',
    domainTag: 'all',
    consensus: [
      {
        text: '未来 1 年（2027）形成跨界强共识：AI 从“对话玩具”全面跃迁至科学发现（临床药研/数学引理）、工业物理仿真与企业级 MCP 工具互联。',
        leaderNames: ['Sam Altman', 'Demis Hassabis', 'Satya Nadella', 'Jensen Huang'],
      },
    ],
    divergence: [
      {
        text: '下一代智能跃升范式之争：Richard Sutton 强调须摆脱人类静态数据进入“经验时代”强化学习闭环，Fei-Fei Li 则押注 3D 空间基础模型合成数据破解具身瓶颈。',
        leaderNames: ['Richard Sutton', 'Fei-Fei Li', 'Dario Amodei'],
      },
    ],
  },
];
