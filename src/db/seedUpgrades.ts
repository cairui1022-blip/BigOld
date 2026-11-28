import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  atomicViewpoints,
  leaders,
  paperProductBridges,
  rawContents,
} from './schema.ts';
import type { BridgeStage, DomainTag, VerificationStatus } from '../lib/constants.ts';

interface TrackRecordCalibrationSeed {
  leaderName: string;
  matchSubstring: string; // matches summary or evidenceQuote
  status: VerificationStatus;
  note: string;
  evidenceUrl?: string;
  verifiedAt: string;
}

/**
 * Curated, fact-based historical/near-term prediction track record calibrations
 * so users can evaluate each leader's real-world pacing accuracy (short-term vs long-term).
 */
export const TRACK_RECORD_CALIBRATION_SEEDS: TrackRecordCalibrationSeed[] = [
  {
    leaderName: 'Sam Altman',
    matchSubstring: 'persistent memory',
    status: 'fulfilled',
    note: '2026 Q4 进展复盘：跨会话持久记忆与后台深度研究代理已面向 Pro/Team 席位全量推送，短期产品节奏基本按期兑现。',
    evidenceUrl: 'https://openai.com/news/',
    verifiedAt: '2026-11-26T00:00:00Z',
  },
  {
    leaderName: 'Sam Altman',
    matchSubstring: '能源',
    status: 'partially_met',
    note: '2026 复盘：北美超大规模数据中心确实全面转向绑定核电/燃气长协，但聚变商业供电仍远未兑现，核心瓶颈如期从芯片转向并网电力。',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    matchSubstring: 'Blackwell Ultra',
    status: 'fulfilled',
    note: '2026 Q4 供应链核验：液冷机柜良率与产能爬坡在 Q4 明显提速，头部云厂商 Blackwell Ultra 机架交付已进入规模放量期。',
    evidenceUrl: 'https://nvidianews.nvidia.com/',
    verifiedAt: '2026-11-25T00:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    matchSubstring: '物理 AI',
    status: 'partially_met',
    note: '2026 复盘：汽车与 3C 头部工厂已广泛引入数字孪生仿真与机械臂闭环，但全厂级通用人形部署仍处于小批量试点阶段。',
    verifiedAt: '2026-11-18T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: 'Optimus',
    status: 'delayed',
    note: '2026 Q4 客观复盘：Optimus 在特斯拉自有工厂的电池分拣与搬运测试持续推进，但对外大规模量产与灵巧手良率较早年激进时间表延后约 6-9 个月。',
    verifiedAt: '2026-11-22T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: '电力',
    status: 'fulfilled',
    note: '2026 复盘：2024 年预言“芯片短缺之后紧接着是变压器与电力短缺”已全面应验，北美变电设备交付周期延长至 2-3 年。',
    verifiedAt: '2026-11-15T00:00:00Z',
  },
  {
    leaderName: 'Satya Nadella',
    matchSubstring: 'SaaS',
    status: 'fulfilled',
    note: '2026 企业软件复盘：多家头部 SaaS 厂商已将商业模式从“按人头席位”转向“按智能体任务量/结果计费”，业务逻辑向 Agent 编排层迁移趋势确立。',
    verifiedAt: '2026-11-19T00:00:00Z',
  },
  {
    leaderName: 'Dario Amodei',
    matchSubstring: '软件工程',
    status: 'partially_met',
    note: '2026 复盘：在单元测试、代码审查与脚手架重构中 AI 代码占比已超 60%，但复杂存量分布式系统的架构级重构仍高度依赖资深工程师把关。',
    verifiedAt: '2026-11-21T00:00:00Z',
  },
  {
    leaderName: 'Andrej Karpathy',
    matchSubstring: '人类在环',
    status: 'fulfilled',
    note: '2026 工业界实证：纯无人值守长程 Coding Agent 仍频现幻觉与状态漂移，“可控自主滑块 + 人类在环验收”已成为主流工程团队共识。',
    verifiedAt: '2026-11-23T00:00:00Z',
  },
  {
    leaderName: 'Yann LeCun',
    matchSubstring: 'LLM',
    status: 'partially_met',
    note: '2026 复盘：纯自回归语言模型在物理操作与空间规划上的局限性得到广泛证实，但结合推理强化学习的 LLM 在数学与代码上仍大幅超越其早期悲观预期。',
    verifiedAt: '2026-11-21T00:00:00Z',
  },
  {
    leaderName: 'Liang Wenfeng',
    matchSubstring: '推理成本',
    status: 'fulfilled',
    note: '2026 市场核验：开源推理蒸馏与稀疏 MoE 架构确实在 6 个月内把企业级复杂推理 API 单位成本压降了一个数量级，打破高价闭源垄断。',
    evidenceUrl: 'https://arxiv.org/abs/2501.12948',
    verifiedAt: '2026-11-24T00:00:00Z',
  },
  {
    leaderName: 'Demis Hassabis',
    matchSubstring: 'AlphaFold',
    status: 'fulfilled',
    note: '2026 临床进展：基于 AlphaFold 3 与生成式分子建模的多个肿瘤与免疫管线已推进至 IND 申报及首批人体临床阶段。',
    evidenceUrl: 'https://www.nature.com/articles/s41586-024-07487-w',
    verifiedAt: '2026-11-19T00:00:00Z',
  },
  {
    leaderName: 'Fei-Fei Li',
    matchSubstring: '空间',
    status: 'fulfilled',
    note: '2026 产业复盘：3D 空间智能与可交互世界模型在机器人仿真数据合成与工业设计领域迅速成为新融资与研发主航道。',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'Geoffrey Hinton',
    matchSubstring: 'call-center',
    status: 'fulfilled',
    note: '2026 就业数据核验：多模态低延迟语音代理在北美客服中心与初级外包支持岗位已带来可观测的岗位缩编。',
    verifiedAt: '2026-11-24T00:00:00Z',
  },
  {
    leaderName: 'Yoshua Bengio',
    matchSubstring: 'RLHF',
    status: 'fulfilled',
    note: '2026 红队测试核验：多项独立评测证实传统 RLHF 易被多轮越狱与长程推理绕过，前沿实验室正转向形式化验证与可解释安全护栏。',
    evidenceUrl: 'https://www.science.org/doi/10.1126/science.adn0117',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'Richard Sutton',
    matchSubstring: 'Era of Experience',
    status: 'fulfilled',
    note: '2026 范式核验：代码、数学与工具调用领域的纯环境奖励强化学习已全面取代静态人类标注微调，成为前沿模型性能提升主引擎。',
    verifiedAt: '2026-11-22T00:00:00Z',
  },
  {
    leaderName: 'Patrick Pouyanné',
    matchSubstring: '天然气',
    status: 'fulfilled',
    note: '2026 能源复盘：因核电审批周期长于数据中心建设速度，2026 年美国与中东 AI 园区新增基荷电力中燃气轮机+储能占比显著超预期。',
    verifiedAt: '2026-11-17T00:00:00Z',
  },
  {
    leaderName: 'Brett Adcock',
    matchSubstring: '工厂',
    status: 'delayed',
    note: '2026 Q4 核验：人形机器人在汽车总装线已完成特定工位闭环作业，但跨工位通用泛化与单机成本降至 2 万美元以内仍晚于此前预期。',
    verifiedAt: '2026-11-21T00:00:00Z',
  },
];

interface BridgeSeed {
  themeTitle: string;
  domainTag: DomainTag;
  stage: BridgeStage;
  estimatedLagMonths: number;
  paperLeaderName: string;
  paperUrlSubstring: string;
  industryTargets: Array<{ leaderName: string; domainTag?: DomainTag }>;
  translationMechanism: string;
  commercialSignal: string;
}

export const PAPER_PRODUCT_BRIDGE_SEEDS: BridgeSeed[] = [
  {
    themeTitle: '纯强化学习激发长程推理 → 推理算力厂架构与 Token 成本坍塌',
    domainTag: 'AI与世界模型',
    stage: 'mass_deployment',
    estimatedLagMonths: 6,
    paperLeaderName: 'Liang Wenfeng',
    paperUrlSubstring: '2501.12948',
    industryTargets: [
      { leaderName: 'Jensen Huang' },
      { leaderName: 'Sam Altman' },
      { leaderName: 'Dario Amodei' },
    ],
    translationMechanism:
      'DeepSeek-R1 论文验证基座模型经纯 RL 即可涌现反思与长思维链，迅速倒逼产业资本开支从“纯堆预训练集群”转向“高吞吐测试时推理（Test-Time Compute）专用架构与开源蒸馏”。',
    commercialSignal:
      '关键观测指标：Vera Rubin / Blackwell Ultra 推理每瓦特 Token 吞吐量，以及企业复杂任务 API 单价是否再降 5-10 倍。',
  },
  {
    themeTitle: '经验时代持续强化学习 → 自主编排企业软件与科研智能体',
    domainTag: '软件',
    stage: 'early_capex',
    estimatedLagMonths: 14,
    paperLeaderName: 'Richard Sutton',
    paperUrlSubstring: 'Era-of-Experience',
    industryTargets: [
      { leaderName: 'Satya Nadella' },
      { leaderName: 'Sam Altman' },
      { leaderName: 'Andrej Karpathy' },
    ],
    translationMechanism:
      'Silver & Sutton 提出静态人类数据边际递减、智能体须在真实环境奖励流中持续学习，直接对应微软与 OpenAI 将企业 SaaS 界面重构为带反馈闭环的自主 Agent 编排层。',
    commercialSignal:
      '关键观测指标：企业软件中“可自动验证结果”的编程、财务对账与运维工单闭环率突破 60% 的拐点。',
  },
  {
    themeTitle: '隐空间视频世界模型（V-JEPA 2）→ 具身智能与工厂机器人零样本规划',
    domainTag: '具身智能',
    stage: 'prototype',
    estimatedLagMonths: 18,
    paperLeaderName: 'Yann LeCun',
    paperUrlSubstring: '2506.09985',
    industryTargets: [
      { leaderName: 'Elon Musk' },
      { leaderName: 'Brett Adcock' },
      { leaderName: 'Jensen Huang' },
    ],
    translationMechanism:
      'V-JEPA 2 证明在抽象隐空间而非像素空间预测物理未来状态可大幅提升样本效率，正在与工业数字孪生仿真融合，解决人形机器人在非结构化工厂工位的长尾泛化瓶颈。',
    commercialSignal:
      '关键观测指标：无需大量人类遥操作示范即可完成新工位抓取与装配的灵巧手成功率与单机部署周期。',
  },
  {
    themeTitle: '极简表征与去噪生成统一架构 → 工业视觉与 3D 物理仿真管线降本',
    domainTag: 'AI与世界模型',
    stage: 'early_capex',
    estimatedLagMonths: 12,
    paperLeaderName: 'Kaiming He',
    paperUrlSubstring: '2511.13720',
    industryTargets: [
      { leaderName: 'Fei-Fei Li' },
      { leaderName: 'Mark Zuckerberg' },
      { leaderName: 'Jensen Huang' },
    ],
    translationMechanism:
      '何恺明团队剥离臃肿多阶段隐空间编码器、回归极简统一表征与生成缩放律，大幅降低 3D 空间世界模型与端侧视觉模型的训练与部署复杂度。',
    commercialSignal:
      '关键观测指标：空间世界模型实时渲染延迟降至 50ms 以内，并进入 AR 眼镜与工业质检边缘端芯片。',
  },
  {
    themeTitle: '非智能体“科学家 AI”与形式化安全护栏 → 高风险行业合规准入',
    domainTag: '就业',
    stage: 'prototype',
    estimatedLagMonths: 15,
    paperLeaderName: 'Yoshua Bengio',
    paperUrlSubstring: '2502.15657',
    industryTargets: [
      { leaderName: 'Dario Amodei' },
      { leaderName: 'Geoffrey Hinton' },
      { leaderName: 'Demis Hassabis' },
    ],
    translationMechanism:
      'Bengio 论文警示黑盒自主代理的失控风险并主张可校准概率边界的 Scientist AI，正转化为前沿实验室的 RSP 安全分级协议与金融/医疗/电网等监管行业的上线硬门槛。',
    commercialSignal:
      '关键观测指标：主流云厂商与监管机构将“形式化安全验证与不确定性量化”纳入高危行业 AI 采购强制标准。',
  },
  {
    themeTitle: 'AlphaFold 3 生物分子统一扩散模型 → 湿实验自动化与 AI 制药临床转化',
    domainTag: '生活',
    stage: 'early_capex',
    estimatedLagMonths: 24,
    paperLeaderName: 'Demis Hassabis',
    paperUrlSubstring: 's41586-024-07487-w',
    industryTargets: [
      { leaderName: 'Dario Amodei' },
      { leaderName: 'Sundar Pichai' },
      { leaderName: 'Sam Altman' },
    ],
    translationMechanism:
      'AlphaFold 3 将蛋白、核酸与小分子相互作用转化为可编程计算问题，结合云端机器人湿实验平台，使药企将早期苗头化合物筛选周期从数年压缩至数月。',
    commercialSignal:
      '关键观测指标：Isomorphic Labs 及头部 Biotech 的首批 AI 设计管线进入 I/II 期人体临床并公布客观缓解率数据。',
  },
  {
    themeTitle: '前向-前向算法与“必死计算”模拟硬件 → 打破 AI 数据中心兆瓦级能耗墙',
    domainTag: '能源',
    stage: 'theoretical',
    estimatedLagMonths: 48,
    paperLeaderName: 'Geoffrey Hinton',
    paperUrlSubstring: '2212.13345',
    industryTargets: [
      { leaderName: 'Patrick Pouyanné' },
      { leaderName: 'Elon Musk' },
      { leaderName: 'Sundar Pichai' },
    ],
    translationMechanism:
      'Hinton 指出软硬分离的数字反向传播已触及物理能耗极限，若转向软硬耦合的模拟计算可降耗数个数量级；在该路线成熟前的 3-5 年过渡期，能源巨头与科技公司被迫重金押注燃气轮机与 SMR 核电补齐基荷缺口。',
    commercialSignal:
      '关键观测指标：短期盯北美数据中心并网电力缺口与 SMR 批文节奏，中长期盯存算一体与光子/模拟推理芯片商用流片。',
  },
];

/**
 * Idempotently backfills prediction track record calibrations and Paper-to-Product bridges.
 */
export async function syncUpgradesData(): Promise<void> {
  const allLeaders = await db.select().from(leaders);
  const leaderNameById = new Map(allLeaders.map((l) => [l.id, l.name]));
  const leaderIdByName = new Map(allLeaders.map((l) => [l.name, l.id]));

  const allVps = await db
    .select({
      vp: atomicViewpoints,
      raw: rawContents,
    })
    .from(atomicViewpoints)
    .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id));

  // 1. Backfill Track Record calibrations on viewpoints still in default 'pending' state
  for (const seed of TRACK_RECORD_CALIBRATION_SEEDS) {
    const lid = leaderIdByName.get(seed.leaderName);
    if (!lid) continue;
    const match = allVps.find(
      ({ vp }) =>
        vp.leaderId === lid &&
        vp.verificationStatus === 'pending' &&
        (vp.summary.toLowerCase().includes(seed.matchSubstring.toLowerCase()) ||
          vp.evidenceQuote.toLowerCase().includes(seed.matchSubstring.toLowerCase()))
    );
    if (match) {
      await db
        .update(atomicViewpoints)
        .set({
          verificationStatus: seed.status,
          verificationNote: seed.note,
          verificationEvidenceUrl: seed.evidenceUrl ?? null,
          verifiedAt: new Date(seed.verifiedAt),
        })
        .where(eq(atomicViewpoints.id, match.vp.id));
      match.vp.verificationStatus = seed.status;
    }
  }

  // 2. Seed Paper-to-Product Bridges (deduped by themeTitle)
  const existingBridges = await db
    .select({ themeTitle: paperProductBridges.themeTitle })
    .from(paperProductBridges);
  const existingTitles = new Set(existingBridges.map((b) => b.themeTitle));

  for (const bridge of PAPER_PRODUCT_BRIDGE_SEEDS) {
    if (existingTitles.has(bridge.themeTitle)) continue;

    const paperLeaderId = leaderIdByName.get(bridge.paperLeaderName);
    if (!paperLeaderId) continue;

    const paperVp =
      allVps.find(
        ({ vp, raw }) =>
          vp.leaderId === paperLeaderId &&
          raw?.platform === 'paper' &&
          raw.sourceUrl.includes(bridge.paperUrlSubstring)
      ) ??
      allVps.find(({ vp, raw }) => vp.leaderId === paperLeaderId && raw?.platform === 'paper');

    if (!paperVp) continue;

    const industryIds: string[] = [];
    for (const target of bridge.industryTargets) {
      const tid = leaderIdByName.get(target.leaderName);
      if (!tid) continue;
      const found =
        allVps.find(
          ({ vp, raw }) =>
            vp.leaderId === tid &&
            raw?.platform !== 'paper' &&
            (vp.domainTag === bridge.domainTag || !target.domainTag)
        ) ??
        allVps.find(({ vp }) => vp.leaderId === tid && vp.id !== paperVp.vp.id);
      if (found && !industryIds.includes(found.vp.id)) {
        industryIds.push(found.vp.id);
      }
    }

    if (industryIds.length === 0) continue;

    await db
      .insert(paperProductBridges)
      .values({
        themeTitle: bridge.themeTitle,
        domainTag: bridge.domainTag,
        stage: bridge.stage,
        estimatedLagMonths: bridge.estimatedLagMonths,
        paperViewpointId: paperVp.vp.id,
        industryViewpointIds: industryIds,
        translationMechanism: bridge.translationMechanism,
        commercialSignal: bridge.commercialSignal,
      })
      .onConflictDoNothing();
  }

  // Keep reference clean
  void leaderNameById;
}
