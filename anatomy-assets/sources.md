# 人体器官网格来源

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

七个模型全部取自日本生命科学综合数据库中心发布的 BodyParts3D 3.0 同一份人体模型，按其器官索引与复合器官表选取外形所需的 OBJ。模型用于观察成人器官的相对位置及形状，采用同一参考人体的坐标。 [数据库说明](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html) · [3.0 下载目录](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/)

| 课件名称 | 来源 OBJ | 本地三角面 |
| --- | --- | ---: |
| 心脏 | FMA7274 心壁，列在 FMA7088 心脏的组成表中 | 11,202 |
| 左肺 | FMA7310 左肺的 FMA7370 上叶、FMA7371 下叶 | 11,297 |
| 右肺 | FMA7309 右肺的 FMA7333 上叶、FMA7383 中叶、FMA7337 下叶 | 13,250 |
| 肝脏 | FMA7197 | 3,882 |
| 胃 | FMA7148 | 1,876 |
| 左肾 | FMA7205 | 3,070 |
| 右肾 | FMA7204 | 2,478 |

[器官索引](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/parts_list_e.txt) · [复合器官组成表](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/composite_parts.txt)

课件项目对源文件去除重复点、重复三角面及退化面，对心壁和肺叶进一步简化网格，保留原姿态。按官方坐标说明统一平移、缩放并转换为场景坐标 `(x / 72, (z − 1186.5) / 72, −(y + 110) / 72)`。场景 `+x` 指向人体左侧，`+y` 指向上方，`+z` 指向人体前方。从人体前方看，人体左侧出现在画面右侧。七件器官的三角网格离线封装为 `meshes.js`。 [原始坐标说明](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/coordinate_system.png)

| 课件名称 | X 范围 | Y 范围 | Z 范围 |
| --- | ---: | ---: | ---: |
| 心脏 | −0.503 至 1.098 | −0.030 至 1.433 | −0.596 至 0.925 |
| 左肺 | 0.075 至 1.740 | −0.998 至 2.597 | −1.287 至 1.205 |
| 右肺 | −1.779 至 −0.022 | −0.950 至 2.583 | −1.300 至 1.214 |
| 肝脏 | −1.638 至 1.125 | −2.169 至 0.247 | −0.938 至 1.143 |
| 胃 | −0.382 至 1.586 | −1.734 至 −0.065 | −0.412 至 1.188 |
| 左肾 | 0.342 至 1.182 | −2.387 至 −0.957 | −0.799 至 −0.187 |
| 右肾 | −1.326 至 −0.492 | −2.596 至 −1.176 | −0.905 至 −0.169 |

所用源压缩包为 [BodyParts3D_3.0_obj_99.zip](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/BodyParts3D_3.0_obj_99.zip)，其 SHA-256 为 `2125f6d761b14ead4ee64f71713f56f3f0f29982693ff20aac63474470cb92f4`。归档下载数据按现行 CC BY 4.0 使用。归档方 2026 年 11 月 26 日公告确认，部分 OBJ 内的 CC BY-SA 2.1 Japan 为历史标注。 [归档许可](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [许可说明公告](https://dbarchive.biosciencedbc.jp/update_histories/180) · [CC BY 4.0 条款](https://creativecommons.org/licenses/by/4.0/)
