# SolidWorks 螺纹孔建模经验

## 真实性结论

螺纹孔样件必须以真实 SolidWorks 执行为准。攻丝底孔、孔口倒角、保存、STEP 导出和预览审查都必须是真实产物；螺纹本体成功只接受真实 `ThreadFeatureData` 特征或显式螺旋扫掠切削几何。

旧式 `CosmeticThread`、3D 草图可见螺旋线、自定义属性、JSON 记录或截图都不能作为成功依据。它们最多用于审查说明，不能让 gate 通过。

## 实测接口结论

枚举值：

```python
swFmSweepThread = 87
swThreadMethod_Cut = 0
swThreadEndCondition_Blind = 0
swHelixDefinedByHeightAndPitch = 2
```

本机反射看到 `IThreadFeatureData` 可写属性包括：

```text
Edge, StartEntity, EndCondition, BlindDepth, Pitch, ThreadMethod, Type, Size,
Diameter, PitchOverride, DiameterOverride
```

真实 Thread 特征创建仍不稳定：

- `CreateFeature(ThreadFeatureData)` 可能返回 `None`。
- `LoadReferences(edge)` 在部分 SolidWorks 版本不可用或失败。
- `MajorDiameter/MinorDiameter/ThreadClass/ThreadType/ThreadSize` 等属性不可设置。

因此代码必须先尝试、检查返回值；失败后只能进入显式螺旋扫掠切削路径，不能用装饰特征或属性代替。

## 推荐执行策略

按优先级执行：

1. 真实几何底孔：必须成功，否则停止。
2. `ThreadFeatureData`：成功时记录 `thread_status=real-thread-feature-created`。
3. 显式螺旋扫掠切削：`ThreadFeatureData` 失败时创建真实 helix + swept cut，成功时记录 `thread_status=real-helical-thread-cut-created`。
4. 孔口倒角、参数 JSON、自定义属性、预览和审查报告：用于审查和追踪，不替代第 2 或第 3 步。
5. 如果第 2 和第 3 步都失败，返回失败并保留完整错误。

对于 STEP：

- STEP 必须非空并保留底孔、倒角和实体几何。
- 真实螺旋扫掠切削会增加重建时间和文件大小，但这是 CAM 可识别真实牙型的必要代价。

## 稳定选边模式

不要依赖 `Edge1`、自动特征名或坐标点击。推荐枚举实体边：

```python
def circle_center_radius(edge):
    curve = get_com_member(edge, "GetCurve")
    if not curve or not get_com_member(curve, "IsCircle"):
        return None
    values = get_com_member(curve, "CircleParams")
    return (float(values[0]), float(values[1]), float(values[2])), float(values[6])

def select_top_hole_edge(model, x, y, z_top, radius):
    model.ClearSelection2(True)
    for body in get_com_member(model, "GetBodies2", 0, False) or []:
        for edge in get_com_member(body, "GetEdges") or []:
            data = circle_center_radius(edge)
            if not data:
                continue
            center, edge_radius = data
            if close(center[0], x) and close(center[1], y) and close(center[2], z_top) and close(edge_radius, radius):
                if edge.Select2(False, 0):
                    return edge
    raise RuntimeError("未找到孔口圆边")
```

判断容差建议：

- 圆心 XY：`0.2 mm`
- 顶面 Z：`0.5 mm`
- 半径：`0.3 mm`

## 常用粗牙内螺纹底孔

| 螺纹 | 螺距 mm | 底孔 mm |
|---|---:|---:|
| M3 | 0.5 | 2.5 |
| M4 | 0.7 | 3.3 |
| M5 | 0.8 | 4.2 |
| M6 | 1.0 | 5.0 |
| M8 | 1.25 | 6.8 |
| M10 | 1.5 | 8.5 |
| M12 | 1.75 | 10.2 |

盲孔默认经验：

- 螺纹深度：约 `2D`，或按用户要求。
- 底孔深度：螺纹深度 + `1-2P`，但不能穿透非通孔零件。
- 孔口倒角：`0.1D` 左右，M6 可用 `C0.6`。

## 常见故障

### 真实 Thread 特征返回 None

进入显式螺旋扫掠切削路径。如果切削路径也失败，返回阻塞错误，不报告成功。

### 找不到孔口圆边

确认底孔是否已重建，顶面参考高度是否正确，底孔半径是否用的是攻丝底孔半径而不是公称半径。

如果是侧面孔，确认模板参数 `--hole-face front/right` 与建模基准面一致；当前显式螺旋切削路径只承诺中心顶面孔，其他方向需要补真实测试后再放行。

### STEP 中没有真实牙型

这表示实体螺纹几何没有被导出或重建失败，不能作为通过结果。需要回到真实螺旋扫掠切削和 STEP 非空校验。

## 审查清单

完成后读取 review report，至少确认：

- 输出文件存在且非空。
- `model.features` 中有底孔切除，如 `Cut_M6_Tap_Drill_Blind`。
- `model.features` 中有孔口倒角，如 `Chamfer_Thread_Mouth`。
- `model.features` 中有 `ThreadFeatureData` 或 `Cut_M6x1_Real_Helical_Internal_Thread` 一类真实特征。
- 参数 JSON 中 `thread_success=true`，`thread_status` 只能是 `real-thread-feature-created` 或 `real-helical-thread-cut-created`。
- 等轴测和俯视预览中孔位正确，孔口倒角可见，没有异常悬空线或比例错误。
