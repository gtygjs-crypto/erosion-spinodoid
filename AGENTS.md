# 蚀石 EROSION · 4.4.0

封面 → 进入博物馆 → 四幅无标题展图 → 进入交互 → ORBIT 实验与 GALLERY 展示。使用方向键、滑动或按钮翻页。编辑区左上角「首页」可返回封面。再次进入博物馆后选择「继续交互」保留本页编辑进度，刷新前请收藏。

landing.js 独立管理展图。src/plates 内嵌由项目模型渲染的 WebP，冷调地平线与渐隐倒影由 CSS 合成。翻页不写入生成参数。交互区实时生成灰黑矿物岩壳与银色内核。npm test、生产构建、Chromium 软件 WebGL 断网桌面及竖屏检查通过。未验证手机真机。

# EROSION 4.1.0 · 2026-12-22

GALLERY 新增布展编辑器，使用独立的摆位、材质、光照标签。保留 V4 生成、笔触、时间轴与档案。配置见 src/config/exhibition.js。配方 schemaVersion 5 新增 exhibition，旧数据缺字段时使用默认值。外部 GLB 只在布展会话中使用。提交前运行 npm test、npm run build。待验证事项见 TEST_REPORT.md。私有 GitHub 与公开 Vercel 分开管理。以下为历史记录。

# EROSION 4.0.0 · 2026-12-18

原站经授权公开，飞书权限保持不变。检查交互互斥、笔触重放及旧档案。

---

## 历史版本记录（如有冲突以 4.0 为准）

# 蚀石
先读 SPEC、TASKS。Vite + Three.js，几何生成只在 Worker 或 Node 执行。保留种子复现和参数兼容，视觉以黑白和少量橙色为主。改动后运行 npm test、npm run build，浏览器复查切换与导出，更新任务与日志。
保留 IndexedDB 旧档案迁移路径。修改声音后检查首次手势、静音与场景切换。用 node scripts/bench.js 检查预览和精细网格耗时。

## 3.0.0
保持 1 / 2 场景编号及历史 0 的迁移。禁止用颜色噪声决定金属区域。新几何参数同步更新缓存键和控件。发布前检查仅所有者可见。
