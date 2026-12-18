# 竖屏庭院渲染参考

以下按原作者披露内容整理。参考截图的游戏版本未知，后续更新不能倒推截图当时的具体算法。

## 直接影响实现的证据

| 公开资料 | 已披露的实现 | 对当前 OGL 场景的启发 |
|---|---|---|
| [相机更新 1.11.2](https://steamcommunity.com/games/2198150/announcements/detail/543346166601876516) | 旋转中心落在建筑旁的远景会导致镜头绕错对象。Steam Deck 默认在屏幕中心区域选旋转支点，缩放朝画面中心。 | 单主体竖屏采用固定庭院中心，避免触点落在树上导致跳转。原作的区域选点未移植。 |
| [光照开发日志](https://steamcommunity.com/games/2198150/announcements/detail/3631620304671698761) 与 [团队访谈](https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games) | 团队统一光照并切换到延迟着色和 TAA，另在访谈中明确介绍了自建 Vulkan 渲染和大量计算着色器。 | 移动端 WebGL 2 保留前向渲染。检查旋转时的细枝、草尖和瓦缝是否闪烁，静帧无法说明时间稳定性。 |
| [楼梯更新](https://steamcommunity.com/games/2198150/announcements/detail/561377319446381084) | 修复近景树枝的景深伪影，确认游戏具有 DOF。没有公开具体滤波核。 | 将近景树枝遮住亮墙的机位作为景深边缘测试，观察亮色泄漏。 |
| [Wood, Flowers, Workshop & more](https://steamcommunity.com/games/2198150/announcements/detail/692021394394841188) | 草和花共用重写的植被系统，开发者说它受 Nanite Foliage 启发。远处草更蓬松。 | 应比较缩放时同一草斑的轮廓和覆盖率。没有证据确认原作使用壳层、透明卡片或完整的 Nanite 技术。 |

## 同一次大型更新中的四个细节

以下均来自上表最后一条官方日志。

- **远景砖墙**。开发者用 SDF 和光线步进解决缩远时砖块穿透抹灰层的问题。此处指远景砖块 LOD，不能据此断言近处石块或全部建筑使用 SDF。对本项目可先试远处合并墙面，保留轮廓砖和檐口。
- **间接光**。光线追踪使用大幅简化的几何与 BVH，这次才将屋顶加入。对本项目最有价值的实验是仅用塔筒、屋顶和围墙作为光照遮挡体，比较檐下和拱门的亮度变化。
- **方向光阴影**。使用 Sample Distribution Shadow Maps 和接收区域掩码剔除，雾使用单独的小型级联阴影。镜头缩放时，主体的阴影精度与整张地图的范围可以分开处理。
- **TGSR 2.0**。开发者用小型神经网络辅助颜色决策，以改善时间稳定性与拖影。日志没有公开足够的网络细节。这里的可借鉴点是评估风动、遮挡变化和相机旋转下的连续帧。

[Epic 的 Nanite Foliage 文档](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-foliage) 描述了重复部件实例、远处近像素体素和骨骼风动。它说明如何在缩远时保持植被体积感，仅作为技术对照。
