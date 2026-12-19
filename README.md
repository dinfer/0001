# 春日石塔庭院

竖屏 3D 场景原型。使用 Node.js 24，依次执行 `npm ci`、`npm test`、`npm run dev`，从开发服务器的 `/0001/` 路径进入。需要 WebGL 2。右下角按钮可切换暮色和暂停风动，默认遵循设备的减少动态效果设置。

- `src/garden.ts` 按固定种子生成庭院网格，顶点颜色的第四个通道保存风动权重。
- `src/scene.ts` 设置 OGL 透视相机、静态阴影和渲染循环。阴影按初始姿态烘焙，不随草叶和旗帜摆动。
- `src/garden.vert` 和 `src/garden.frag` 负责风动、漫反射、阴影采样和远景雾。
- `src/brushes.ts` 创建叶簇图集，`src/leaves.vert` 将叶簇固定在树冠切面上。`src/grass.vert` 使用有独立朝向和倾斜的三角草叶。
- `src/lens.frag` 根据镜头与庭院中心的距离对焦，以半分辨率处理景深。
- `src/sampling.ts` 为场景选择 4× 或 2× MSAA，无法使用时回退至单采样。叶簇使用 Alpha-to-Coverage，景深读取独立深度纹理。
- `src/main.tsx` 用 Preact 和 use-mutative 管理 HUD。Tailwind reset 在 UnoCSS Wind3 工具类之前加载。

使用 `/0001/?stats` 在控制台每 120 帧查看帧率、三角形数量、绘制次数、DPR 和 GL 错误码。帧率以实际设备为准。几何测试检查确定性、数据布局、坐标和十万三角形预算。

`npm run build` 检查类型并生成 dist。推送至 main 后由 GitHub Actions 测试、构建并部署 GitHub Pages。

单指拖动绕庭院旋转，竖向拖动改变俯角，双指捏合在 1–2 倍间缩放。暂停风动后仍可操作镜头。参见[渲染调研笔记](docs/rendering-notes.md)。
