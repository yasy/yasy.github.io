# 人体参考图谱器官网格来源

3D organs and vertebrae from the Human Reference Atlas (HRA), HuBMAP, version united-male v1.10, licensed under CC BY 4.0. Meshes were reduced, recolored, and rescaled for this courseware. [HuBMAP 数据许可](https://docs.hubmapconsortium.org/faq.html)

本课件采用 NIH HuBMAP 人体参考图谱的男性整合模型 `united-male v1.10`。该系列器官由医学插画专业人员制作，经器官专家审核，统一配准到人体参考坐标。所用七件器官及脊柱参照均取自同一个 GLB 的 `VH_M` 场景。 [NIH 3D 专家审核资源库](https://3d.nih.gov/collections/hra) · [HRA 公开素材与许可](https://humanatlas.io/3d-reference-library?version=1.4.) · [实际使用的 HRA v1.10 GLB](https://cdn.humanatlas.io/digital-objects/ref-organ/united-male/v1.10/assets/3d-vh-m-united.glb)

| 课件名称 | 同一 GLB 中使用的节点或组成 | 三角面 |
| --- | --- | ---: |
| 心脏 | `VH_M_cardiac_chamber` 的四个心房室及室间隔 | 15,473 |
| 左肺 | `VH_M_lungs_L` 下的肺叶分段及肺门 | 7,462 |
| 右肺 | `VH_M_lungs_R` 下的肺叶分段及肺门 | 9,202 |
| 肝脏 | `VH_M_liver_capsule` | 10,000 |
| 脾脏 | `VH_M_spleen` 下的各外表面与脾门 | 8,100 |
| 左肾 | `VH_M_kidney_capsule_L` 与 `VH_M_hilum_of_kidney_L` | 7,898 |
| 右肾 | `VH_M_kidney_capsule_R` 与 `VH_M_hilum_of_kidney_R` | 7,899 |
| 脊柱参照 | 胸椎 T1–T12、腰椎 L1–L3 | 12,748 |

课件提取表面三角网格，合并重复顶点和三角面，对大网格减面，再以同一公式 `(x, y − 0.422, z − 0.010) × 13.5` 转为网页显示单位。原有器官朝向、位置和相互比例保留。场景的 `+x` 指人体左侧，`+y` 指上方，`+z` 指前方。网页重新设置颜色与光照，脊柱参照只展示所选椎骨。

| 课件名称 | X 范围 | Y 范围 | Z 范围 |
| --- | ---: | ---: | ---: |
| 心脏 | −0.587 至 1.092 | 0.020 至 1.442 | −0.338 至 1.087 |
| 左肺 | 0.060 至 1.815 | −0.377 至 2.602 | −1.364 至 1.181 |
| 右肺 | −1.687 至 −0.019 | −0.491 至 2.580 | −1.380 至 1.178 |
| 肝脏 | −1.799 至 0.786 | −1.919 至 0.440 | −1.291 至 1.327 |
| 脾脏 | 0.349 至 1.840 | −1.503 至 0.101 | −1.226 至 −0.032 |
| 左肾 | 0.455 至 1.477 | −2.325 至 −0.885 | −1.062 至 0.053 |
| 右肾 | −1.310 至 −0.425 | −2.606 至 −1.082 | −0.832 至 0.203 |
| 脊柱参照 | −0.666 至 0.786 | −2.882 至 2.953 | −1.703 至 −0.062 |

原始 `3d-vh-m-united.glb` 为 241,633,636 字节，SHA-256 为 `fae3ac193835e9e24cd13a0d0f11e6788183b290b0691b9b83ec81d907d94581`。课件使用的是同源适配版，用于观察解剖位置与形态。 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [HRA 建模与发布流程](https://zenodo.org/records/10358858)
