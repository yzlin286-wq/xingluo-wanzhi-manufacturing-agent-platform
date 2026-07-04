# SolidWorks Threaded Holes

`solidworks-threaded-holes` 是 `solidworks-automation` 的螺纹孔专项子技能，用来生成真实攻丝底孔、孔口倒角、真实内螺纹特征或显式螺旋扫掠切削几何，并输出 `SLDPRT + STEP + parameters_json + review_report_json + preview`。

## 适用场景

- M3/M4/M5/M6/M8/M10/M12 内螺纹孔。
- 盲孔、通孔、攻牙孔、螺纹安装孔。
- 需要真实 SolidWorks 特征树、STEP 导出和预览审查。

## 成功标准

螺纹孔成功只接受：

1. 真实 `ThreadFeatureData` 特征创建成功。
2. 显式螺旋路径 + 扫掠切削形成真实内螺纹几何。

`CosmeticThread`、可见 3D 草图螺旋线、自定义属性或截图只可作为说明和审查辅助，不能作为成功依据。两条真实路径都失败时，脚本必须失败并保留阻塞原因。

## 快速命令

在仓库根目录执行：

```powershell
py subskills\solidworks-threaded-holes\scripts\create_threaded_hole_template.py `
  --thread M6 `
  --output-dir E:\desktop\CAD\solidworks_threaded_hole_output
```

## 目录

```text
solidworks-threaded-holes/
├── SKILL.md
├── README.md
├── manifest.yaml
├── agents/
├── references/
│   └── threaded-hole-lessons.md
└── scripts/
    └── create_threaded_hole_template.py
```

## 关联能力

- 父技能：`solidworks-automation`
- 上游规划：`solidworks-vibecad`
- 复杂 CNC 安装座中的螺纹孔可配合 `solidworks-fillet-chamfer-cnc` 使用，但不能降低真实螺纹成功标准。
