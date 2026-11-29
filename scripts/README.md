# 公开信源采集

从 BigOld 本地 API 读取人物和已收录信源，再检查公开订阅，包括美联储、欧洲央行、EDGAR、达沃斯、斯坦福商学院和橡树资本。候选清单也列出披露易、巨潮资讯、发行人投资者关系页、央视财经及官方视频账号的人工检索入口。

候选发现与观点入库沿用原有审核流程。入库前在原始出处核对说话人、原话与原始日期。候选标记关联人物的依据，公开订阅提供音视频时保留音视频链接。审核同场活动时，选择一个可追溯的主要出处并合并其他版本。视频能核对时保留时间戳。机构披露须有明确署名或本人引语才能写入人物观点。

需要 Python 3.10+、curl 和运行中的 BigOld。在仓库根目录运行：

```sh
python3 scripts/collect-public-sources.py --out /tmp/bigold-candidates.json
python3 scripts/collect-public-sources.py --leader 'Sam Altman' --days 90 --out /tmp/bigold-altman.json
```

`--api` 可指定本地实例地址。默认读取最近 730 个日历日。`channels` 记录订阅状态，`reviewPortals` 提供人工入口。个别订阅访问失败时，其他源照常采集，EDGAR 信息也可从相应发行人的投资者关系页核对。
