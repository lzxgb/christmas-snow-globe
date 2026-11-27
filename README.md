# Winter Reverie · 3D 交互式圣诞水晶球

一款基于 **Three.js (WebGL) + GLSL Shaders + Web Audio** 打造的收藏级 3D 互动圣诞水晶球网页应用。支持**物理折射水晶球、摇一摇旋涡暴雪、八音盒卡点彩灯、自定义送礼链接生成、9:16 竖屏录屏与视频/明信片导出**。

---

## 核心特性

- **光学真玻璃水晶球**：`MeshPhysicalMaterial`（`transmission=1`、`ior=1.5`、`clearcoat=1`）+ `RoomEnvironment` 环境反射与 Fresnel 边缘高光。
- **纯 GPU 雪花系统（5,200 粒子）**：球内外雪花与金色星尘完全在 Vertex/Fragment Shader 中计算，支持轻雪 / 中雪 / 暴雪切换；点击或拖拽球体触发阻尼弹簧晃动与旋涡大雪。
- **球内微缩冬日世界**：冷蓝积雪地面 × 暖黄木框窗光小屋（带烟囱飘烟）、闪烁彩灯圣诞树、3D 发光星顶、小雪人、礼物盒与绕圈行驶的黄铜蒸汽小火车。
- **Web Audio 八音盒与音乐卡点**：纯代码合成带立体声混响的八音盒（《祝你圣诞快乐》《铃儿响叮当》《平安夜》），通过 `AnalyserNode` 实时提取能量包络驱动彩灯与 `UnrealBloomPass` 柔和呼吸。
- **电影级运镜 & 9:16 竖屏模式**：默认 32 秒无缝闭合环绕 + 呼吸推拉运镜；支持一键切换 `9:16` 竖屏构图、导出高清明信片（`.png`）与录制 15 秒带声效果视频（`.webm`）。
- **专属送礼链接生成器**：点击顶部 **「定制送礼」** 输入收件人、署名与祝福语，一键生成 URL 发给朋友；对方点开后会自动显示专属开场寄语、底座铜牌刻字并在进入雪夜时自动奏响八音盒。

---

## URL 定制参数一览

不需要改代码，部署后直接在网址后拼接参数即可生成不同人的专属圣诞球：

| 参数 | 说明 | 示例 |
| --- | --- | --- |
| `to` | 收件人昵称（显示于开场标题与默认铜牌） | `?to=小晚` |
| `from` | 寄件人署名（显示于开场徽章与默认副标题） | `?from=阿陈` |
| `title` | 自定义底座铜牌主标题 | `?title=TO%20XIAOWAN` |
| `wish` | 自定义专属祝福语（同步显示于开场与铜牌副标题） | `?wish=愿你岁岁平安` |
| `theme` | 初始光影主题：`aurora` / `golden` / `rose` | `?theme=golden` |
| `snow` | 初始雪量：`light` / `medium` / `blizzard` | `?snow=medium` |
| `melody` | 初始曲目序号：`0` / `1` / `2` | `?melody=2` |
| `vertical` | 是否开启 `9:16` 竖屏构图：`1` | `?vertical=1` |

完整示例：

```text
https://你的域名/?to=小晚&from=阿陈&wish=愿你今年冬天温暖又闪亮&theme=golden&snow=medium
```

---

## 本地运行与一键部署

### 本地开发

```bash
npm install
npm run dev
```

### 构建生产包（已配置 `base: './'`，可直接部署到任意子路径 / GitHub Pages）

```bash
npm run build
```

构建产物位于 `dist/` 目录，可直接托管到 **GitHub Pages**、**Vercel**、**Netlify** 或 **Cloudflare Pages**。

---

## 项目结构

```text
├── index.html                 # 入口页面与玻璃拟态控制栏
├── vite.config.js             # Vite 配置（relative base）
└── src/
    ├── main.js                # 场景编排、Bloom 后期、运镜、URL 定制与录屏导出
    ├── shaders.js             # 极光星空、玻璃 Fresnel、纯 GPU 雪花着色器
    ├── textures.js            # 程序化木纹、石墙、雪地法线与动态刻字铜牌贴图
    ├── style.css              # 暗夜奢华玻璃 UI 与 9:16 竖屏舞台样式
    ├── audio/musicBox.js      # Web Audio 八音盒合成器与 AnalyserNode 节拍包络
    └── scene/
        ├── buildGlobe.js      # 水晶球壳、雕花底座、发条钥匙与动态铭牌
        ├── buildWorld.js      # 圣诞树、暖窗小屋、小雪人、蒸汽火车与烟雾
        └── snowSystem.js      # 5,200 粒子纯 GPU 雪花系统
```

## License

[MIT](./LICENSE)
