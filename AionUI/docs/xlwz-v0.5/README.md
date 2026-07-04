# Xingluo Wanzhi V0.5

V0.5 turns the V0.4 manufacturing/CAD base into a general high-willingness-to-pay business-agent platform.

Runtime scope is deliberately narrow: only the configured real LLM provider and local Office/CAD/SolidWorks/file tooling are default runtime capabilities. Other APIs are research references or future adapters, not V0.5 runtime dependencies.

## Agents

- `geo-visibility-agent` - GEO 可见性智能体
- `procurement-compare-agent` - 采购比价智能体
- `invoice-organizer-agent` - 发票整理智能体
- `finance-tax-organizer-agent` - 财税整理智能体
- `research-project-agent` - 科研项目智能体
- `deep-research-agent` - 深度研究智能体
- `inquiry-analysis-agent` - 询盘分析智能体
- `drawing-quote-agent` - 图纸报价智能体
- `cad-2d-3d-agent` - 2D/3D 图纸制造智能体
- `dfm-cnc-review-agent` - DFM/CNC 审查智能体
- `contract-bid-agent` - 合同/标书智能体
- `boss-dashboard-agent` - 老板经营看板智能体

## Gates

Gate outputs are written under `outputs/xlwz-v0.5/`. If any required live capability is missing, the final validation must be `blocked`, not `pass`.
