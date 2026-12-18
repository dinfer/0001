# ORBIT 01

移动端游戏脚手架。使用 Node.js 24，运行 `npm ci` 和 `npm run dev`，打开开发服务器输出的 `/0001/` 路径。

- `src/scene.ts` 管理 OGL 渲染循环、画布尺寸和资源释放。占位星球位于 `src/planet.frag`。
- `src/main.tsx` 使用 Preact 和 use-mutative 管理 HUD、暂停和点击计数。逐帧动画保留在场景中。
- `uno.config.ts` 启用 UnoCSS presetWind3。入口在工具类之前加载 @unocss/reset/tailwind.css。

`npm run build` 先检查类型，再生成 `dist/`。用 `npm run preview` 在本地验证生产构建。

在 GitHub 的 Settings → Pages 中将 Source 设为 GitHub Actions。推送至 main 或手动运行 Deploy Pages 即可部署。仓库改名时同步修改 vite.config.ts 的 base。
