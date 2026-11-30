# 八大行星视觉素材来源

七颗行星的贴图取自 NASA Science 发布的可下载三维模型，木星用卡西尼号影像制作的 NASA Photojournal 全球云层图。网页把贴图加载到本地球体上，并补充演示用光照。金星展示云层外观，木星、土星、天王星、海王星可见的纹理来自大气或云层。

| 本地文件 | NASA 官方页面 | 署名 | 本地处理 |
| --- | --- | --- | --- |
| `mercury.jpg` | [Mercury 3D Model](https://science.nasa.gov/resource/mercury-3d-model/) | NASA Visualization Technology Applications and Development（VTAD） | 依据模型的几何与纹理坐标，将六面贴图重投影为 2048×1024 的等距柱状图。 |
| `venus.jpg` | [Venus 3D Model](https://science.nasa.gov/resource/venus-3d-model/) | NASA VTAD | 提取官方模型的大气外观贴图，按原始 1440×720 输出 JPEG。 |
| `earth.jpg` | [Earth with Clouds 3D Model](https://science.nasa.gov/resource/earth-with-clouds-3d-model/) | NASA VTAD | 将带云层的六面贴图重投影为 2048×1024，调整展示的起始经度，让东亚朝向观察者。 |
| `mars.jpg` | [Planet Mars, 3D Model](https://science.nasa.gov/resource/planet-mars-3d-model/) | NASA/JPL-Caltech | 将官方模型的六面贴图重投影为 2048×1024。 |
| `jupiter.jpg` | [Cassini’s Best Maps of Jupiter (Cylindrical Map)，PIA07782](https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/) | NASA/JPL/Space Science Institute | 从官方无网格 TIFF 图缩为 2048×1024，调整起始经度，让大红斑朝向观察者。 |
| `saturn.jpg` | [Saturn 3D Model](https://science.nasa.gov/resource/saturn-3d-model/) | NASA VTAD | 将官方模型的六面贴图重投影为 2048×1024。 |
| `saturn-rings.png` | [Saturn 3D Model](https://science.nasa.gov/resource/saturn-3d-model/) | NASA VTAD | 提取官方模型的环纹 PNG，保留原始 4096×16 的颜色和透明度。 |
| `uranus.jpg` | [Uranus 3D Model](https://science.nasa.gov/resource/uranus-3d-model/) | NASA VTAD | 提取贴图，按原始 1024×512 输出 JPEG。 |
| `neptune.jpg` | [Neptune 3D Model](https://science.nasa.gov/resource/neptune-3d-model/) | NASA VTAD | 提取贴图，按原始 1024×512 输出 JPEG。 |
| `sun.jpg` | [SDO/HMI 太阳光球观测图](https://sdo.gsfc.nasa.gov/assets/img/browse/2026/07/16/20260716_000000_1024_HMIIC.jpg) | NASA/SDO、HMI 科学团队 | 裁切彩色光球强度图的日面并缩放。 |
| `stars.jpg` | [Hubble SWEEPS Field](https://science.nasa.gov/asset/hubble/hubble-sweeps-field/) | NASA, ESA, A. Calamida and K. Sahu (STScI), and the SWEEPS Science Team | 将哈勃在银河系中心方向观测到的星场缩放及压缩。 |

维持贴图上的色彩和可见特征。网页中的光照、行星大小、距离和位置采用教学示意。星场影像提供背景，其位置与画面内的太阳系示意无对应关系。 [NASA 影像使用说明](https://www.nasa.gov/nasa-brand-center/images-and-media/) · [JPL 影像使用说明](https://www.jpl.nasa.gov/jpl-image-use-policy/)

## 普通话配音

`planet-audio/` 中的 15 段 MP3 由课件自编文稿在本地合成，使用 hexgrad 的 Kokoro v1.1-zh 模型及 sherpa-onnx。模型按 Apache 2.0 发布，课件随附合成音频。 [Kokoro 模型发布与许可](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) · [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)
