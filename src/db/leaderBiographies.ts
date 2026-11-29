import type { LeaderBiography, LeaderBiographyItem } from '../types/research.ts';

type Source = [label: string, url: string];
type Milestone = [period: string, description: string, sourceIndex?: number];

function biography(sources: Source[], career: Milestone[], achievements: Milestone[]): LeaderBiography {
  const toItem = ([period, description, sourceIndex = 0]: Milestone): LeaderBiographyItem => {
    const [label, url] = sources[sourceIndex];
    return { period, description, source: { label, url } };
  };
  return { career: career.map(toItem), achievements: achievements.map(toItem) };
}

const biographies = new Map<string, LeaderBiography>(Object.entries({
  'Amin Nasser': biography([
    ['沙特阿美人物档案', 'https://www.aramco.com/en/about-us/our-leadership/amin-h-nasser'],
    ['沙特阿美上市公告', 'https://www.aramco.com/-/media/images/investors/saudi-aramco-listed-on-tadawul.pdf'],
  ], [
    ['1982', '以石油工程师身份加入沙特阿美，后来负责上游业务。'],
    ['2015', '出任沙特阿美总裁兼首席执行官。'],
  ], [
    ['2019', '任内沙特阿美完成首次公开募股，在沙特证券交易所开始交易。', 1],
  ]),
  'Andrej Karpathy': biography([
    ['Karpathy 个人主页', 'https://karpathy.ai/'],
    ['斯坦福 CS231n 课程档案', 'https://cs231n.stanford.edu/2016/'],
  ], [
    ['2015–2017', '作为创始成员参与 OpenAI 早期研究。'],
    ['2017–2022', '在特斯拉负责 AI 与自动驾驶视觉团队。'],
  ], [
    ['2015', '共同开设斯坦福 CS231n，将卷积神经网络和视觉识别方法纳入同一门课程。', 1],
  ]),
  'Andy Jassy': biography([
    ['亚马逊管理层履历', 'https://ir.aboutamazon.com/officers-and-directors/default.aspx'],
    ['AWS 创立回顾', 'https://aws.amazon.com/about-aws/our-origins/'],
  ], [
    ['1997', '加入亚马逊，随后创建并领导 AWS 业务。'],
    ['2021', '接替杰夫·贝索斯出任亚马逊总裁兼首席执行官。'],
  ], [
    ['2006', '带领 AWS 团队推出 S3 对象存储和 EC2 计算服务，形成对外提供基础设施的云业务。', 1],
  ]),
  'Bill Gates': biography([
    ['微软历史档案：1975 年', 'https://learn.microsoft.com/en-us/shows/history/history-of-microsoft-1975'],
    ['盖茨基金会人物档案', 'https://www.gatesfoundation.org/about/leadership/bill-gates'],
    ['微软管理交接公告', 'https://news.microsoft.com/source/2006/06/15/microsoft-announces-plans-for-july-2008-transition-for-bill-gates/'],
    ['微软历史档案：1981 年', 'https://learn.microsoft.com/en-us/shows/history/history-of-microsoft-1981'],
  ], [
    ['1975', '与保罗·艾伦共同创立微软。'],
    ['2000', '卸任微软首席执行官，转任首席软件架构师。', 2],
    ['2008', '结束在微软的全职工作，把更多时间投入基金会。', 2],
  ], [
    ['1981', '微软为 IBM PC 提供操作系统，随后逐步建立面向不同硬件厂商的软件授权业务。', 3],
    ['2000', '共同创立盖茨基金会，把全球健康和疫苗可及性列为重点。', 1],
  ]),
  'Brett Adcock': biography([
    ['Adcock 本人履历', 'https://www.brettadcock.com/bio'],
    ['宝马工厂试验公告', 'https://www.bmwgroup.com/en/news/general/2024/humanoid-robots.html'],
  ], [
    ['2012–2018', '创立招聘平台 Vettery，后由 Adecco 集团收购。'],
    ['2018', '创办电动垂直起降飞行器公司 Archer Aviation。'],
    ['2022', '创办人形机器人公司 Figure。'],
  ], [
    ['2024', 'Figure 02 在宝马斯帕坦堡工厂测试搬运钣金件。', 1],
  ]),
  'C.C. Wei': biography([
    ['台积电管理层履历', 'https://www.tsmc.com/english/aboutTSMC/executives'],
    ['台积电 2024 年报', 'https://investor.tsmc.com/static/annualReports/2024/english/index.html'],
    ['台积电 2022 年报', 'https://investor.tsmc.com/static/annualReports/2022/english/index.html'],
  ], [
    ['1998', '加入台积电，后负责技术发展及营运等业务。', 1],
    ['2018', '出任台积电首席执行官。'],
    ['2024', '当选台积电董事长，并继续兼任首席执行官。'],
  ], [
    ['2022', '任内台积电 3 纳米制程进入量产。', 2],
  ]),
  'Christine Lagarde': biography([
    ['欧洲央行个人履历', 'https://www.ecb.europa.eu/ecb/decisions/html/cvlagarde.en.html'],
    ['拉加德发布的欧洲央行声明', 'https://www.ecb.europa.eu/press/blog/date/2020/html/ecb.blog200319~11f421e25e.en.html'],
  ], [
    ['2007–2011', '担任法国经济与财政部长。'],
    ['2011–2019', '担任国际货币基金组织总裁。'],
    ['2019', '出任欧洲中央银行行长。'],
  ], [
    ['2020', '在她任内，欧洲央行推出疫情紧急资产购买计划（PEPP）。', 1],
  ]),
  'Christophe Fouquet': biography([
    ['ASML 首席执行官履历', 'https://www.asml.com/news/stories/2024/christophe-fouquet-asml-ceo'],
    ['ASML 2019 年第四季度报告', 'https://ml-eu.globenewswire.com/Resource/Download/2427926c-c2d3-4e78-8348-0a16413a5eb4'],
  ], [
    ['2008', '加入 ASML，之后参与产品管理与光刻系统业务。'],
    ['2018', '进入 ASML 管理委员会，负责极紫外光刻（EUV）业务。'],
    ['2024', '接任 ASML 总裁兼首席执行官。'],
  ], [
    ['2019', '在其负责 EUV 业务期间，ASML 的 EUV 系统进入客户的高产量制造阶段。', 1],
  ]),
  'Dario Amodei': biography([
    ['Anthropic 创始人及管理层资料', 'https://investor.anthropic.com/leadership-governance/co-founders-executives/default.aspx'],
    ['Anthropic 发布 Claude', 'https://www.anthropic.com/news/introducing-claude'],
  ], [
    ['创立 Anthropic 前', '曾任 OpenAI 研究副总裁，参与大型语言模型研究。'],
    ['2021', '联合创立 Anthropic，并担任首席执行官。'],
  ], [
    ['2023', 'Anthropic 公开推出 Claude 助手，并为开发者提供接口。', 1],
  ]),
  'David Ricks': biography([
    ['礼来管理层履历', 'https://www.lilly.com/about/leadership/david-ricks'],
    ['美国 FDA 批准公告', 'https://www.fda.gov/news-events/press-announcements/fda-approves-new-medication-chronic-weight-management'],
  ], [
    ['1996', '加入礼来，随后在北美和中国等市场担任管理职位。'],
    ['2017', '出任礼来首席执行官，同年出任董事长。'],
  ], [
    ['2023', '任内礼来的替尔泊肽以 Zepbound 商品名获美国 FDA 批准用于符合条件人群的慢性体重管理。', 1],
  ]),
  'Demis Hassabis': biography([
    ['诺贝尔奖个人档案', 'https://www.nobelprize.org/prizes/chemistry/2024/hassabis/facts/'],
    ['Google DeepMind AlphaGo 项目回顾', 'https://deepmind.google/research/alphago/'],
  ], [
    ['2010', '联合创立 DeepMind，关注学习算法与通用人工智能。'],
    ['2014', 'DeepMind 被 Google 收购，他继续领导研究团队。'],
  ], [
    ['2016', 'DeepMind 的 AlphaGo 在五番棋中以 4 比 1 击败围棋职业棋手李世石。', 1],
    ['2024', '因蛋白质结构预测研究与约翰·江珀共同分享一半诺贝尔化学奖。'],
  ]),
  'Donald Trump': biography([
    ['美国白宫总统档案', 'https://www.whitehouse.gov/administration/donald-j-trump/'],
    ['美国总统档案项目：签署贸易协议实施法', 'https://www.presidency.ucsb.edu/documents/bill-announcement-55'],
  ], [
    ['2017–2021', '担任美国第 45 任总统。'],
    ['2025', '宣誓就任美国第 47 任总统，开启第二个任期。'],
  ], [
    ['2020', '签署《美国－墨西哥－加拿大协定实施法》，为以 USMCA 取代 NAFTA 完成美国国内立法。', 1],
  ]),
  'Eddie Wu': biography([
    ['阿里巴巴集团管理层履历', 'https://www.alibabagroup.com/en-US/about-alibaba-leadership-1637927598568767488'],
  ], [
    ['1999', '参与创立阿里巴巴，担任早期技术负责人。'],
    ['2023', '出任阿里巴巴集团首席执行官。'],
  ], [
    ['集团早期', '参与支付宝和淘宝的技术建设，分别担任这些业务的首席技术官。'],
  ]),
  'Elon Musk': biography([
    ['特斯拉投资者关系人物档案', 'https://ir.tesla.com/corporate/elon-musk'],
    ['NASA：Crew Dragon 试飞任务', 'https://www.nasa.gov/news-release/nasa-astronauts-launch-from-america-in-historic-test-flight-of-spacex-crew-dragon/'],
  ], [
    ['2002', '创立 SpaceX，投身运载火箭与航天运输业务。'],
    ['2004', '加入特斯拉董事会，2008 年起担任首席执行官。'],
  ], [
    ['2020', 'SpaceX 研制的载人龙飞船执行 Demo-2 任务，将两位 NASA 宇航员送往国际空间站。', 1],
  ]),
  'Fatih Birol': biography([
    ['国际能源署人物档案', 'https://www.iea.org/contributors/fatih-birol'],
    ['国际能源署净零路线图', 'https://www.iea.org/reports/net-zero-by-2050'],
  ], [
    ['1995', '从石油输出国组织转入国际能源署，后来担任首席经济学家。'],
    ['2015', '出任国际能源署执行干事。'],
  ], [
    ['2021', '任内国际能源署发布《2050 净零排放》路线图，给出全球能源系统转型情景。', 1],
  ]),
  'Fei-Fei Li': biography([
    ['斯坦福 HAI 人物档案', 'https://hai.stanford.edu/people/fei-fei-li'],
    ['斯坦福教师履历', 'https://profiles.stanford.edu/fei-fei-li'],
  ], [
    ['2009', '加入斯坦福大学计算机科学系。', 1],
    ['2017–2018', '休假期间任 Google Cloud 人工智能与机器学习首席科学家。', 1],
    ['2019', '参与创建斯坦福以人为本人工智能研究院（HAI）。'],
  ], [
    ['2009', '团队发表 ImageNet 数据集论文，为大规模图像识别训练和评测提供数据基础。', 1],
  ]),
  'Geoffrey Hinton': biography([
    ['诺贝尔奖个人档案', 'https://www.nobelprize.org/prizes/physics/2024/hinton/facts/'],
    ['ACM 人工智能专委会：2018 图灵奖', 'https://sigai.acm.org/aimatters/blog/2019/04/01/472/'],
  ], [
    ['1987', '加入多伦多大学，长期开展神经网络和机器学习研究。'],
    ['2013', 'Google 收购其团队创立的 DNNresearch；他随后同时在 Google 和多伦多大学工作。', 1],
  ], [
    ['2018', '与约书亚·本吉奥、扬·勒昆共同获得图灵奖。', 1],
    ['2024', '与约翰·霍普菲尔德共同获诺贝尔物理学奖，表彰人工神经网络相关基础研究。'],
  ]),
  'Howard Marks': biography([
    ['橡树资本人物档案', 'https://www.oaktreecapital.com/about/leadership/bio/howard-marks'],
    ['橡树资本备忘录回顾', 'https://www.oaktreecapital.com/docs/default-source/memos/35-years-of-memos---transcript.pdf'],
  ], [
    ['1985–1995', '任职 TCW，负责高收益债券、可转换证券和困境债务投资。'],
    ['1995', '联合创立橡树资本，延续信用与困境资产投资业务。'],
  ], [
    ['1990 起', '持续向投资者发布署名备忘录，记录对市场周期、风险和定价的判断。', 1],
  ]),
  'Ilya Sutskever': biography([
    ['OpenAI 创立公告', 'https://openai.com/index/introducing-openai/'],
    ['Safe Superintelligence 创立声明', 'https://ssi.inc/'],
    ['AlexNet 原始论文', 'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html'],
  ], [
    ['2015', '参与创立 OpenAI，负责早期研究。'],
    ['2024', '联合创办 Safe Superintelligence（SSI）。', 1],
  ], [
    ['2012', '作为 AlexNet 论文共同作者，展示深层卷积网络在 ImageNet 图像分类任务上的性能。', 2],
  ]),
  'Jack Ma': biography([
    ['香港大学经管学院个人档案', 'https://www.hkubs.hku.hk/sc/people/jack-ma/'],
    ['阿里巴巴董事长交接公告', 'https://home.alibabagroup.com/en-US/document-1491240918374678528'],
    ['阿里巴巴美国上市招股书', 'https://www.sec.gov/Archives/edgar/data/1577552/000119312514347620/d709111d424b4.htm'],
  ], [
    ['1999', '与其他创始人在杭州创立阿里巴巴。'],
    ['2019', '完成集团董事局主席交接，由张勇接任。', 1],
  ], [
    ['2014', '担任董事局主席期间，阿里巴巴在纽约证券交易所完成首次公开募股。', 2],
  ]),
  'Jamie Dimon': biography([
    ['摩根大通管理层履历', 'https://www.jpmorganchase.com/content/dam/jpmc/jpmorgan-chase-and-co/investor-relations/documents/events/2015/2015-investor-day/2015_Senior_Management_Biographies.pdf'],
    ['摩根大通历史档案', 'https://www.jpmorganchase.com/about/our-history'],
  ], [
    ['2000', '出任 Bank One 董事长兼首席执行官。'],
    ['2005–2006', '在 Bank One 并入摩根大通后，先后出任摩根大通首席执行官与董事长。'],
  ], [
    ['2008', '任内摩根大通收购贝尔斯登，并接手华盛顿互惠银行的银行业务。', 1],
  ]),
  'Jensen Huang': biography([
    ['英伟达人物档案', 'https://nvidianews.nvidia.com/bios/jensen-huang'],
    ['英伟达公司历史', 'https://www.nvidia.com/en-us/about-nvidia/corporate-timeline/'],
  ], [
    ['1993', '与克里斯·马拉科夫斯基、柯蒂斯·普里姆共同创立英伟达。'],
    ['1999', '在其担任首席执行官期间，英伟达完成纳斯达克上市。', 1],
  ], [
    ['1999', '英伟达推出 GeForce 256 图形处理器。', 1],
    ['2006', '英伟达推出 CUDA 架构，支持开发者利用 GPU 执行通用并行计算。', 1],
  ]),
  'John Ternus': biography([
    ['苹果管理层履历', 'https://www.apple.com/leadership/john-ternus/'],
    ['苹果硬件工程任命公告', 'https://www.apple.com/uk/newsroom/2021/01/dan-riccio-begins-a-new-chapter-at-apple/'],
    ['苹果首席执行官交接公告', 'https://www.apple.com/newsroom/2026/04/tim-cook-to-become-apple-executive-chairman-john-ternus-to-become-apple-ceo/'],
  ], [
    ['2001', '加入苹果产品设计团队。'],
    ['2021', '出任苹果硬件工程高级副总裁。', 1],
    ['2026', '接替蒂姆·库克出任苹果首席执行官。', 2],
  ], [
    ['2020 年代初', '参与推动 Mac 转向苹果自研芯片，随后负责多个硬件产品线的工程工作。'],
  ]),
  'Kaiming He': biography([
    ['何恺明 MIT 学术主页', 'https://people.csail.mit.edu/kaiming/'],
    ['MIT 人物报道', 'https://news.mit.edu/2025/creating-common-language-kaiming-he-0207'],
  ], [
    ['2016–2024', '加入 Facebook AI Research，开展计算机视觉研究。', 1],
    ['2024', '加入麻省理工学院任教。', 1],
  ], [
    ['2015–2016', '作为 ResNet 论文第一作者，与合作者提出残差学习方法，降低训练深层网络的难度。'],
    ['2017', '作为 Mask R-CNN 论文第一作者，将目标检测扩展到像素级实例分割。'],
  ]),
  'Larry Ellison': biography([
    ['甲骨文管理层履历', 'https://www.oracle.com/corporate/executives/larry-ellison/'],
    ['甲骨文 SQL 历史', 'https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/History-of-SQL.html'],
  ], [
    ['1977', '联合创办 Software Development Laboratories，后来发展为甲骨文。'],
    ['2014', '卸任首席执行官，转任执行董事长兼首席技术官。'],
  ], [
    ['1979', '共同创办的公司推出早期商用 SQL 关系数据库。', 1],
  ]),
  'Larry Fink': biography([
    ['贝莱德人物档案', 'https://www.blackrock.com/corporate/about-us/who-we-are/leadership/larry-fink'],
    ['贝莱德公司历史', 'https://www.blackrock.com/corporate/about-us/who-we-are/history'],
  ], [
    ['1988', '联合创立后来发展为贝莱德的资产管理业务。'],
    ['1999', '在其担任首席执行官期间，贝莱德完成首次公开募股。', 1],
  ], [
    ['2009', '任内贝莱德收购 Barclays Global Investors，将 iShares ETF 业务纳入集团。', 1],
  ]),
  'Larry Page': biography([
    ['斯坦福工程学院人物档案', 'https://engineering.stanford.edu/about/history/heroes/2014-heroes/larry-page'],
    ['Alphabet 管理层交接公告', 'https://abc.xyz/investor/news/news-details/2019/Alphabet-management-change-12-03-2019/default.aspx'],
    ['Google 创立历史', 'https://about.google/company-info/our-story/'],
  ], [
    ['1998', '与谢尔盖·布林联合创立 Google。', 2],
    ['2015–2019', '担任重组后的 Alphabet 首任首席执行官。', 1],
  ], [
    ['1990 年代后期', '与布林共同开发基于网页链接关系的搜索排名方法，后来成为 Google 搜索的技术基础。'],
  ]),
  'Lei Jun': biography([
    ['小米董事会履历', 'https://ir.mi.com/corporate-information/board-of-directors'],
    ['小米公司发展历程', 'https://www.mi.com/global/about/'],
  ], [
    ['1992', '加入金山软件，后担任总经理兼首席执行官。'],
    ['2010', '联合创立小米，出任董事长兼首席执行官。'],
  ], [
    ['2011', '小米发布首款智能手机。', 1],
    ['2024', '任内小米发布并开始交付首款量产电动车 SU7。', 1],
  ]),
  'Liang Wenfeng': biography([
    ['MIT 学术档案：DeepSeek 发展史', 'https://dspace.mit.edu/entities/publication/2a8ebe93-318d-42a6-8e12-f946e5ff4297'],
    ['DeepSeek-R1 原始论文', 'https://arxiv.org/abs/2501.12948'],
  ], [
    ['2015', '参与创办幻方量化。'],
    ['2023', '创办人工智能研究公司 DeepSeek。'],
  ], [
    ['2025', 'DeepSeek 团队发布 R1 系列推理模型及训练报告，并开放部分模型权重。', 1],
  ]),
  'Lisa Su': biography([
    ['AMD 首席执行官任命公告', 'https://ir.amd.com/news-events/press-releases/detail/568/amd-appoints-dr-lisa-su-as-president-and-chief-executive-officer'],
    ['AMD Ryzen 首发公告', 'https://ir.amd.com/news-events/press-releases/detail/753/amd-ryzentm-7-desktop-processors-featuring-record-breaking-overclocking-performance-available-worldwide-today'],
  ], [
    ['2012', '加入 AMD，负责全球业务，之后任首席运营官。'],
    ['2014', '出任 AMD 总裁兼首席执行官。'],
  ], [
    ['2017', '任内 AMD 推出采用 Zen 架构的第一代 Ryzen 台式机处理器。', 1],
  ]),
  'Marc Raibert': biography([
    ['RAI Institute 创始人档案', 'https://rai-inst.com/about/leadership/marc-raibert/'],
  ], [
    ['1992', '从高校足式机器人研究延伸到创业，创立 Boston Dynamics。'],
    ['2022', '创立后来发展为 RAI Institute 的机器人研究机构。'],
  ], [
    ['1980 年代', '创建 Leg Laboratory，研究机器人在跑跳等运动中的动态平衡。'],
    ['Boston Dynamics 任内', '团队将足式运动研究用于 BigDog、Atlas 和 Spot 等机器人。'],
  ]),
  'Mark Zuckerberg': biography([
    ['提交美国国会的人物履历', 'https://docs.house.gov/meetings/IF/IF16/20210325/111407/HHRG-117-IF16-Bio-ZuckerbergM-20210325.pdf'],
    ['Facebook 上市公告', 'https://investor.atmeta.com/investor-news/press-release-details/2012/Facebook-Announces-Pricing-of-Initial-Public-Offering/default.aspx'],
    ['Meta 更名创始人信', 'https://about.fb.com/news/2021/10/founders-letter/'],
  ], [
    ['2004', '共同创立 Facebook，随后领导公司扩大社交网络业务。'],
    ['2021', '宣布将母公司更名为 Meta，并把虚拟现实等业务纳入新品牌。', 2],
  ], [
    ['2012', '任内 Facebook 完成首次公开募股，在纳斯达克挂牌。', 1],
  ]),
  'Mary Barra': biography([
    ['通用汽车向 SEC 提交的董事履历', 'https://investor.gm.com/node/28366/ixbrl-viewer'],
    ['通用汽车董事长任命公告', 'https://investor.gm.com/news-releases/news-release-details/barra-named-chairman-gm-board-directors-solso-stay-lead'],
    ['通用汽车发布 Ultium 平台', 'https://investor.gm.com/news-releases/news-release-details/gm-reveals-new-ultium-batteries-and-flexible-global-platform/'],
  ], [
    ['1980', '以工学交替学生身份进入通用汽车，后历任制造、工程和产品开发岗位。', 1],
    ['2014', '成为通用汽车首席执行官。'],
    ['2016', '获选担任通用汽车董事长。', 1],
  ], [
    ['2020', '任内通用汽车公布基于 Ultium 电池与模块化平台的电动车产品计划。', 2],
  ]),
  'Masayoshi Son': biography([
    ['软银集团创始人履历', 'https://group.softbank/en/about/officer/son'],
    ['软银集团发展历程', 'https://group.softbank/en/philosophy/history'],
    ['软银完成收购 Arm 的公告', 'https://group.softbank/en/news/press/20160905'],
  ], [
    ['1981', '在日本创办软银，起步于软件发行。'],
    ['2006', '软银收购 Vodafone 日本业务，进入移动通信运营市场。', 1],
  ], [
    ['2000', '软银投资创立不久的阿里巴巴。', 1],
    ['2016', '任内软银集团完成对英国芯片设计公司 Arm 的收购。', 2],
  ]),
  'Olivier Blum': biography([
    ['施耐德电气管理层履历', 'https://www.se.com/ww/en/about-us/newsroom/experts/details/olivier-blum-5dd4174280564a0fdb063900/'],
    ['施耐德电气高管任命公告', 'https://live.euronext.com/sites/default/files/company_press_releases/attachments/2024/11/04/cpr03_lesechos_16165_1294697_20241104_PR_LeadershipUpdate_EN.pdf'],
  ], [
    ['1993', '加入施耐德电气，后来在法国、中国和印度等地任职。'],
    ['2022–2024', '负责集团能源管理业务。', 1],
    ['2024', '出任施耐德电气首席执行官。', 1],
  ], [
    ['任职能源管理业务期间', '领导团队为楼宇、数据中心和电网提供配电与能源管理产品。', 1],
  ]),
  'Pan Gongsheng': biography([
    ['三十人小组个人履历', 'https://group30.org/members/bio_current/pangongsheng'],
    ['国家外汇管理局管理层资料', 'https://www.safe.gov.cn/safe/file/file/20241015/88b4ecad8155440292e907f444712d4e.pdf'],
  ], [
    ['2012', '出任中国人民银行副行长。'],
    ['2016–2023', '担任国家外汇管理局局长。', 1],
    ['2023', '出任中国人民银行行长。'],
  ], [
    ['任职国有银行期间', '参与中国工商银行和中国农业银行的股份制改革及上市工作。'],
  ]),
  'Patrick Pouyanné': biography([
    ['道达尔能源管理层履历', 'https://totalenergies.com/company/identity/governance/patrick-pouyanne'],
    ['道达尔能源股东大会公告', 'https://totalenergies.com/newsroom/totalenergies-ordinary-and-extraordinary-shareholders-meeting-may-28-2021/?lang=eng'],
  ], [
    ['1997', '加入道达尔前身企业，主要从事油气勘探和生产业务。'],
    ['2014–2015', '先后出任道达尔首席执行官和董事长。'],
  ], [
    ['2021', '任内股东大会通过更名 TotalEnergies，集团开始以新名称推进多能源战略。', 1],
  ]),
  'Pony Ma': biography([
    ['腾讯创始人履历', 'https://www.tencent.com/team/ma-huateng-pony-ma/'],
    ['腾讯发展历程', 'https://www.tencent.com/zh-cn/who-we-are/our-story/'],
  ], [
    ['1998', '联合创立腾讯并担任首席执行官。'],
    ['2004', '担任董事会主席期间，腾讯在香港联交所主板上市。', 1],
  ], [
    ['1999', '腾讯推出即时通信产品 OICQ，后来更名为 QQ。', 1],
    ['2011', '腾讯发布微信，业务从桌面即时通信扩展到移动端。', 1],
  ]),
  'Ray Dalio': biography([
    ['桥水基金创始人档案', 'https://www.bridgewater.com/our-founder'],
    ['桥水基金管理交接公告', 'https://www.bridgewater.com/people/bridgewaters-completed-transition'],
  ], [
    ['1975', '创立桥水基金，后来把宏观经济研究用于机构投资。'],
    ['2022', '桥水完成管理权交接，他将控制权交予运营董事会。', 1],
  ], [
    ['任职桥水期间', '推动以规则表达投资判断，并把配置风险分散到不同的经济环境。'],
  ]),
  'Ren Zhengfei': biography([
    ['华为创始人履历', 'https://www.huawei.com/en/executives/board-of-directors/ren-zhengfei'],
    ['华为创新与知识产权白皮书', 'https://www.huawei.com/en/ipr'],
  ], [
    ['1987', '在深圳创立华为，起步于通信设备业务。'],
    ['1988', '开始担任华为总裁。'],
  ], [
    ['1990 年代', '华为开启通信设备自主研制，推出 C&C08 数字程控交换机。', 1],
  ]),
  'Richard Sutton': biography([
    ['阿尔伯塔大学人物报道', 'https://www.ualberta.ca/en/news/news-releases-and-statements/news-releases/2025/mar/u-of-a-computing-science-professor-amii-fellow-wins-nobel-prize-in-computing.html'],
    ['阿尔伯塔大学：2024 图灵奖', 'https://cloudfront.ualberta.ca/en/computing-science/news-and-events/news/2025/march/rich-sutton-receives-the-2024-acm-am-turing-award.html'],
  ], [
    ['1984', '获马萨诸塞大学阿默斯特分校计算机科学博士学位。', 1],
    ['2003', '加入阿尔伯塔大学，从事强化学习研究和教学。'],
  ], [
    ['1998', '与安德鲁·巴托合著《强化学习导论》，系统整理该领域的核心方法。', 1],
    ['2024', '与巴托共同获得图灵奖，表彰两人为强化学习奠定的概念与算法基础。', 1],
  ]),
  'Robin Li': biography([
    ['百度投资者关系人物档案', 'https://ir.baidu.com/management/robin-li/'],
  ], [
    ['1990 年代', '在道琼斯旗下机构与搜索公司 Infoseek 从事信息检索工作。'],
    ['2000', '与徐勇联合创立百度。'],
  ], [
    ['1990 年代后期', '开发用于搜索排序的链接分析方法 RankDex。'],
    ['2005', '百度在纳斯达克上市。'],
  ]),
  'Robin Zeng': biography([
    ['宁德时代发展历程', 'https://www.catl.com/about/profile/'],
    ['宁德时代上市文件：公司历史', 'https://www.catl.com/en/uploads/1/file/public/202505/20250512071033_9of2dqw816.pdf'],
  ], [
    ['1999', '与团队创立新能源科技（ATL），从事消费电子锂电池业务。', 1],
    ['2011', '创办宁德时代，重点布局动力电池。'],
  ], [
    ['2019', '宁德时代推出 CTP 无模组电池包技术。'],
    ['2022', '宁德时代发布第三代 CTP 技术产品麒麟电池。'],
  ]),
  'Sam Altman': biography([
    ['Y Combinator 负责人任命公告', 'https://www.ycombinator.com/blog/sam-altman-for-president'],
    ['OpenAI 创立公告', 'https://openai.com/index/introducing-openai/'],
    ['OpenAI 发布 ChatGPT', 'https://openai.com/index/chatgpt/'],
    ['Y Combinator 交接公告', 'https://www.ycombinator.com/blog/geoff-ralston-for-president'],
  ], [
    ['2014', '出任创业孵化机构 Y Combinator 总裁。'],
    ['2015', '作为联合主席参与创立 OpenAI。', 1],
    ['2019', '转向全职领导 OpenAI，卸任 Y Combinator 总裁。', 3],
  ], [
    ['2022', '任内 OpenAI 发布 ChatGPT 研究预览，向公众开放对话式模型。', 2],
  ]),
  'Sanjay Mehrotra': biography([
    ['美光管理层履历', 'https://in.micron.com/about/company/leadership/sanjay-mehrotra'],
    ['美光 HBM3E 量产公告', 'https://investors.micron.com/news/press-release/2024/Micron-Commences-Volume-Production-of-Industry-Leading-HBM3E-Solution-to-Accelerate-the-Growth-of-AI-02-26-2024/default.aspx'],
  ], [
    ['1988', '联合创办后来更名为 SanDisk 的闪存企业。'],
    ['2011–2016', '担任 SanDisk 首席执行官直至该公司被西部数据收购。'],
    ['2017', '出任美光科技总裁兼首席执行官。'],
  ], [
    ['2024', '任内美光宣布 HBM3E 开始量产，用于高带宽计算场景。', 1],
  ]),
  'Satya Nadella': biography([
    ['微软管理层履历', 'https://news.microsoft.com/source/exec/satya-nadella/'],
    ['微软任命公告', 'https://blogs.microsoft.com/blog/2014/02/04/introducing-microsofts-new-ceo-satya-nadella/'],
  ], [
    ['1992', '加入微软，后来负责企业服务和云计算业务。'],
    ['2014', '接替史蒂夫·鲍尔默出任微软首席执行官。', 1],
    ['2021', '被选为微软董事会主席。'],
  ], [
    ['出任 CEO 前', '领导微软云与企业业务转向云基础设施与服务。'],
  ]),
  'Scott Strazik': biography([
    ['GE Vernova 管理层履历', 'https://www.gevernova.com/company/leadership/scott-strazik'],
    ['GE Vernova 分拆完成公告', 'https://www.gevernova.com/news/press-releases/ge-vernova-completes-spin-off-begins-trading-new-york-stock-exchange'],
  ], [
    ['2000', '加入通用电气，先后在金融、航空与发电业务工作。'],
    ['2019', '出任 GE Gas Power 首席执行官。'],
  ], [
    ['2024', '领导 GE Vernova 完成从通用电气分拆并在纽约证券交易所独立挂牌。', 1],
  ]),
  'Sergey Brin': biography([
    ['Google 创立历史', 'https://about.google/company-info/our-story/'],
    ['Alphabet 管理层交接公告', 'https://abc.xyz/investor/news/news-details/2019/Alphabet-management-change-12-03-2019/default.aspx'],
    ['Google Research：原始搜索引擎论文', 'https://research.google/pubs/the-anatomy-of-a-large-scale-hypertextual-web-search-engine/'],
  ], [
    ['1998', '与拉里·佩奇联合创办 Google。'],
    ['2015–2019', '担任 Alphabet 总裁，后卸任该职位。', 1],
  ], [
    ['1998', '与佩奇发表关于大规模超文本搜索引擎的论文，记录 Google 早期系统与 PageRank 方法。', 2],
  ]),
  'Sundar Pichai': biography([
    ['皮查伊提交美国国会的人物履历', 'https://docs.house.gov/meetings/IF/IF16/20210325/111407/HHRG-117-IF16-Bio-PichaiS-20210325.pdf'],
    ['Alphabet 管理层交接公告', 'https://abc.xyz/investor/news/news-details/2019/Alphabet-management-change-12-03-2019/default.aspx'],
  ], [
    ['2004', '加入 Google，从产品管理工作起步。'],
    ['2015', '出任重组后的 Google 首席执行官。', 1],
    ['2019', '接替拉里·佩奇，兼任 Alphabet 首席执行官。', 1],
  ], [
    ['2008', '领导产品团队推出 Google Chrome 浏览器。'],
  ]),
  'Tekedra Mawakana': biography([
    ['Waymo 管理层履历', 'https://waymo.com/intl/fil/company/tekedra-mawakana/'],
    ['Waymo 首席执行官交接公告', 'https://waymo.com/blog/2021/04/capstone-of-my-career-email-from-john-krafcik-to-waymonauts/'],
    ['Waymo 旧金山服务公告', 'https://waymo.com/blog/2024/06/waymo-one-is-now-open-to-everyone-in-san-francisco/'],
  ], [
    ['2017', '加入 Waymo，主管政策事务，后来担任首席运营官。'],
    ['2021', '与德米特里·多尔戈夫共同出任 Waymo 首席执行官。', 1],
  ], [
    ['2024', '联席管理期间，Waymo One 在旧金山取消候补名单，向公众开放无人驾驶付费乘车服务。', 2],
  ]),
  'Tim Cook': biography([
    ['苹果管理层履历', 'https://www.apple.com/leadership/tim-cook/'],
    ['苹果首席执行官交接公告', 'https://www.apple.com/newsroom/2026/04/tim-cook-to-become-apple-executive-chairman-john-ternus-to-become-apple-ceo/'],
    ['苹果 M1 Mac 发布公告', 'https://www.apple.com/newsroom/2020/11/introducing-the-next-generation-of-mac/'],
  ], [
    ['1998', '加入苹果负责全球运营，随后担任首席运营官。'],
    ['2011', '接替史蒂夫·乔布斯出任苹果首席执行官。'],
    ['2026', '转任苹果执行董事长。', 1],
  ], [
    ['2020', '任内苹果推出首批采用自研 M1 芯片的 Mac，启动 Mac 从英特尔芯片迁移。', 2],
  ]),
  'Tobias Meyer': biography([
    ['DHL 董事会履历', 'https://group.dhl.com/en/about-us/management/board-of-management/tobias-meyer.html'],
    ['DHL 邮政与包裹业务任命公告', 'https://group.dhl.com/en/media-relations/press-releases/2019/tobias-meyer-board-of-management-dpdhl-group.html'],
    ['DHL 管理层交接公告', 'https://group.dhl.com/de/presse/pressemitteilungen/2021/deutsche-post-dhl-group-leitet-fuehrungswechsel-ein.html'],
    ['DHL 2030 战略发布公告', 'https://group.dhl.com/en/media-relations/press-releases/2024/strategy-2030-dhl-group-to-accelerate-sustainable-growth-with-new-strategy-2030.html'],
  ], [
    ['2013', '加入德国邮政 DHL 集团，随后负责集团发展和部分运营业务。'],
    ['2019', '进入集团董事会，负责德国邮政及包裹业务。', 1],
    ['2023', '出任集团首席执行官。', 2],
  ], [
    ['2024', '任内 DHL 发布 2030 战略，明确电商、生命科学和可持续物流等增长方向。', 3],
  ]),
  'Wang Chuanfu': biography([
    ['比亚迪创始人档案', 'https://media.byd.com/wang-chuanfu/?lang=eng'],
    ['比亚迪发展历程', 'https://www.byd.com/eu/blog/Hello-we-are-BYD'],
    ['比亚迪 2022 年报', 'https://static.cninfo.com.cn/finalpage/2023-03-28/1216247477.PDF'],
  ], [
    ['1995', '创办比亚迪，最初生产可充电电池。'],
    ['2003', '带领公司收购秦川汽车，进入汽车制造行业。', 1],
  ], [
    ['2008', '比亚迪推出插电式混合动力车型 F3DM。', 1],
    ['2022', '比亚迪停止生产纯燃油汽车整车，专注纯电动和插电式混合动力汽车。', 2],
  ]),
  'Wang Xing': biography([
    ['美团上市招股书', 'https://www1.hkexnews.hk/listedco/listconews/sehk/2018/0907/ltn20180907011.pdf'],
  ], [
    ['2010', '创办美团，最初经营本地生活团购。'],
    ['2015', '美团与大众点评达成合并，随后他担任新公司首席执行官。'],
  ], [
    ['2018', '任内公司在香港联交所上市，业务涵盖外卖、到店、酒店及旅游等板块。'],
  ]),
  'Wang Xingxing': biography([
    ['宇树科技招股说明书', 'https://static.sse.com.cn/stock/disclosure/announcement/c/202605/002178_20260525_7RVL.pdf'],
    ['宇树科技发展历程', 'https://www.unitree-robot.com/cn/about/'],
  ], [
    ['创业前', '在就学期间研发电驱动四足机器人原型 XDog。'],
    ['2016', '创立宇树科技。'],
  ], [
    ['2023', '宇树科技发布通用人形机器人 H1，从四足机器人扩展到双足人形产品。', 1],
    ['2024', '宇树科技发布尺寸更小的 G1 人形机器人。', 1],
  ]),
  'Warren Buffett': biography([
    ['伯克希尔股东大会材料', 'https://www.berkshirehathaway.com/meet01/book1.html'],
    ['伯克希尔 2025 年股东信', 'https://www.berkshirehathaway.com/letters/2025ltr.pdf'],
    ['伯克希尔 2000 年股东信', 'https://berkshirehathaway.com/2000ar/2000letter.html'],
  ], [
    ['1965', '取得伯克希尔·哈撒韦控制权。'],
    ['2026', '由格雷格·阿贝尔接任首席执行官，巴菲特留任董事长。', 1],
  ], [
    ['1967 起', '通过收购保险业务，把保险浮存金纳入伯克希尔的长期资本配置。', 2],
  ]),
  'Yann LeCun': biography([
    ['法兰西公学院学术履历', 'https://www.college-de-france.fr/en/chair/yann-lecun-computer-sciences-and-digital-technologies-annual-chair/biography'],
    ['ACM 人工智能专委会：2018 图灵奖', 'https://sigai.acm.org/aimatters/blog/2019/04/01/472/'],
  ], [
    ['1988', '加入贝尔实验室，研究神经网络和图像识别。'],
    ['2013', '参与创建 Facebook 人工智能研究团队 FAIR。', 1],
  ], [
    ['1990 年代', '与合作者开发用于手写数字识别的卷积神经网络，并应用于银行支票识别。', 1],
    ['2018', '因深度学习基础研究与本吉奥、辛顿共同获图灵奖。', 1],
  ]),
  'Yoshua Bengio': biography([
    ['IEEE 信号处理学会人物访谈', 'https://signalprocessingsociety.org/our-story/news-updates/2021/08/industry-leaders-signal-processing-and-machine-learning-yoshua-bengio'],
    ['ACM 人工智能专委会：2018 图灵奖', 'https://sigai.acm.org/aimatters/blog/2019/04/01/472/'],
  ], [
    ['1993', '加入蒙特利尔大学任教。'],
    ['1993 起', '创建后来发展为 Mila 的研究团队，长期推动机器学习研究。'],
  ], [
    ['2003', '与合作者发表神经概率语言模型研究，使用学得的词向量预测词序列。', 1],
    ['2018', '因深度学习基础研究与辛顿、勒昆共同获图灵奖。', 1],
  ]),
  'Zhang Yiming': biography([
    ['字节跳动发展历程', 'https://www.bytedance.com/about?locale=en'],
    ['TechCrunch：管理交接及张一鸣员工信', 'https://techcrunch.com/2021/05/19/zhang-yiming-steps-down-bytedance-ceo/'],
  ], [
    ['2012', '联合创办字节跳动。'],
    ['2021', '宣布卸任首席执行官，由联合创始人梁汝波接任。', 1],
  ], [
    ['2012', '团队推出今日头条，使用算法推荐为用户组织信息流。'],
    ['2017–2018', '任内字节跳动推出 TikTok，并将 Musical.ly 整合进该平台。'],
  ]),
  'Zhou Jian': biography([
    ['优必选上市后首份年报', 'https://www.hkexnews.hk/listedco/listconews/sehk/2024/0430/2024043000999.pdf'],
    ['优必选投资方启明创投上市公告', 'https://www.qimingvc.com/en/news/qiming-venture-partners-portfolio-company-ubtech-listed-hong-kong-stock-exchange'],
  ], [
    ['2012', '创办优必选，开始开发人形机器人产品。'],
    ['2023', '在其担任董事长兼首席执行官期间，优必选在香港联交所主板上市。', 1],
  ], [
    ['2018', '优必选首次公开展示 Walker 人形服务机器人。'],
    ['2023', '优必选展示面向工业场景的 Walker S。'],
  ]),
}));

export function getLeaderBiography(name: string): LeaderBiography | null {
  return biographies.get(name) ?? null;
}
