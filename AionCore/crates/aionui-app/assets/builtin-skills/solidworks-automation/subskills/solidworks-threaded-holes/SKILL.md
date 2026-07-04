---
name: solidworks-threaded-holes
description: SolidWorks 螺丝孔/螺纹孔自动化子技能。用于创建或修改 M3/M4/M5/M6/M8/M10/M12 内螺纹孔、攻丝底孔、盲孔/通孔、孔口倒角、真实 ThreadFeatureData 特征或显式螺旋扫掠切削内螺纹几何；需要导出 STEP 并审查真实 SolidWorks 产物时使用。
---

# SolidWorks Threaded Holes

## 核心规则

螺纹孔成功只接受两类真实结果：

1. SolidWorks 返回并保存了真实 `ThreadFeatureData` 特征。
2. SolidWorks 创建了显式螺旋路径和扫掠切削形成的真实内螺纹几何。

`CosmeticThread`、自定义属性、3D 草图可见螺旋线、截图或 JSON 记录都不能作为成功依据。真实 Thread 特征和显式螺旋切削都失败时，必须返回阻塞错误，不生成假成功产物。

## 推荐调用

优先复用父技能脚本：

```python
import sys
sys.path.insert(0, r"C:\Users\23201\.codex\skills\solidworks-automation\scripts")

from sw_connect import mm, get_com_member, create_empty_dispatch_variant
from sw_session import SolidWorksSession
from sw_export import export_to_step
from sw_review import run_review
from sw_part import sketch, sketch_rectangle, extrude_boss
```

快速生成真实样件时运行：

```text
subskills/solidworks-threaded-holes/scripts/create_threaded_hole_template.py
```

## 稳定流程

1. 运行父技能自检：`python ../../scripts/sw_preflight.py`。缺 SolidWorks、COM、Python 依赖或文件权限时停止。
2. 明确规格：螺纹如 `M6x1.0`、盲孔/通孔、螺纹深度、底孔深度、孔位置、材料和是否需要 CAM 可识别牙型。
3. 选择攻丝底孔：默认粗牙内螺纹使用常规钻底孔，例如 `M3=2.5`、`M4=3.3`、`M5=4.2`、`M6=5.0`、`M8=6.8`、`M10=8.5` mm。
4. 先切底孔：用圆草图 + `FeatureCut4` 做真实孔。
5. 创建真实螺纹：先尝试 `CreateDefinition(swFmSweepThread)` + `CreateFeature(thread_data)`；失败时创建螺旋曲线和扫掠切削内螺纹几何。
6. 如果第 5 步两条路径都失败，直接失败并保留错误、输入参数和 SolidWorks 状态，不继续冒充成功。
7. 最后做孔口倒角、写自定义属性和参数 JSON、保存 `SLDPRT`、导出 `STEP`、运行 `sw_review.run_review()`。

## 模板用法

默认生成 M6x1 内螺纹盲孔样件：

```powershell
python subskills/solidworks-threaded-holes/scripts/create_threaded_hole_template.py `
  --output-dir E:\desktop\CAD\solidworks_threaded_hole_output
```

生成 M8x1.25 螺纹孔并自定义块尺寸：

```powershell
python subskills/solidworks-threaded-holes/scripts/create_threaded_hole_template.py `
  --thread M8 `
  --block-length 60 `
  --block-width 36 `
  --block-thickness 20 `
  --thread-depth 16 `
  --output-dir E:\desktop\CAD\m8_threaded_hole_output
```

默认 `--hole-face top`，即从安装座上表面向实体内部打孔；需要侧面螺纹孔时传 `--hole-face front` 或 `--hole-face right`。当前显式螺旋切削路径只承诺中心顶面孔；其他位置或方向必须通过真实测试后再放行。

## 少走弯路

- 不要承诺 `ThreadFeatureData` 一定成功；本机实测 `CreateFeature(ThreadFeatureData)` 可能返回 `None`。
- 不要把 `CosmeticThread`、可见草图线或属性当作螺纹孔成功。
- 不要跳过攻丝底孔和孔口倒角；这两个是真实几何和加工语义的底线。
- 不要只报告保存成功；必须看 review report、参数 JSON 和输出文件非空。
- 如果真实螺旋切削重建失败、导出失败或审查失败，保持失败状态并说明阻塞原因。

## 验证要求

每次完成后输出：

- `*.SLDPRT`
- `*.step`
- `*_parameters.json`
- `*_review_report.json`
- `*_isometric.bmp/png`

审查时至少确认：

- `evaluation.status` 为 `pass` 或可解释的 `warn`
- `expected_outputs_exist` 为 `True`
- `previews_not_blank` 为 `True`
- 特征树包含底孔切除、孔口倒角，以及真实 `ThreadFeatureData` 或真实螺旋扫掠切削特征
- 参数 JSON 中 `thread_success=true`，`thread_status` 只能是 `real-thread-feature-created` 或 `real-helical-thread-cut-created`
