# 重明 · 视觉与语言入门 v0.15

[重明](https://yweng.dev/chongming/) 延续同一根白胡须，带读者从像素、边缘走到滤镜、卷积与特征。第一章观察混色、灰度、分辨率、JPEG 压缩与 AI 超分辨率。第二章观察相邻像素的明暗差和颜色差，再把照片变成线稿。第三章从给照片去噪出发，动手调出模糊、锐化、边缘与浮雕。第二、三章的实验可以用本机照片。第四章从两处相同的边缘值出发，画几笔试试手写规则会在哪里认错。第五章在手写板上给 1 添一横，观察 MNIST 数字模型的分数和逐层反应，再用 Chelsea 的照片对照。

## 从哪一章开始

用浏览器打开本目录的 `index.html`、`edges.html`、`convolution.html`、`features.html`、`cnn.html`、`detection.html`、`segmentation.html`、下表中的页面或 `ct.html`。二十八章、选读及医学影像专题都能独立离线阅读。要通过目录和章末链接切换章节，请保留文件名并放在同一目录。

正式入口为 `/chongming/`。直接访问 `/chongming` 时，脚本会补上末尾的斜线，使相对链接指向正确的章节。

[AI 科普](https://yweng.dev/ai/) 汇集《重明》和《神机》。点页眉图标或书名即可换书，点当前书名可回到本章开头。切换菜单的模板、样式和脚本位于 `../ai/switcher.*`，构建时内嵌到每个页面。跨书导航测试可在仓库根目录运行 `node ai/tests.cjs`。

### 第八至二十八章 · 语言、图文、视觉实验与可信 AI

| 章节 | 可做的实验 | 本地重现脚本 |
| --- | --- | --- |
| [第八章 · 语言模型](language.html) | 查看分词和候选概率，沿两条路径续写 | `tools/language.py` |
| [第九章 · 词嵌入](embedding.html) | 点看 896 个数，比较同字在不同前文中的表示 | `tools/embedding.py` |
| [第十章 · Transformer 与注意力](attention.html) | 改变可见范围，查看 24 层、每层 14 个头的权重 | `tools/attention.py` |
| [第十一章 · 预训练](pretraining.html) | 用 20 条日记训练一层 Transformer，回放三次训练的预测 | `tools/pretraining.py` |
| [第十二章 · 指令微调](instruction.html) | 核对两版模型的原答，检查对话模板对回答的影响 | `tools/instruction.py` |
| [第十三章 · 图文对齐与 CLIP](clip.html) | 从 512 维向量计算图文相似度，检查候选和条纹方向的影响 | `tools/clip.py` |
| [第十四章 · VLM 工作原理](multimodal.html) | 对比有图和无图的回答，改变取景，回放生成过程 | `tools/bridge.py`、`tools/multimodal.py` |
| [第十五章 · 视觉定位](grounding.html) | 点猫、按坐标画框、切换文字与模型、放大核对位置关系 | `tools/grounding.py` |
| [第十六章 · 训练数据](training-data.html) | 给同一只猫换背景，再改变八张训练图的搭配，观察两组考题和窗台上的新例子 | 浏览器内实时计算 |
| [第十七章 · 过拟合](overfitting.html) | 改变近邻投票数，比较练习和验证成绩，选好方法再揭晓测试结果 | 浏览器内实时计算 |
| [第十八章 · 模型评估](evaluation.html) | 比较两组正确率均为 95% 的找猫记录，调节提醒门槛，核对漏报、误报和 F1 | 浏览器内模拟 |
| [第十九章 · 泛化与数据分布](generalization.html) | 平移手写数字，比较九个位置的成绩，估算写偏的数字占比变化对结果的影响 | `tools/shift.py` |
| [第二十章 · 数据增强](augmentation.html) | 对照居中和随机平移两种训练方法，找出增强后依然认错的例子 | `tools/shift.py --jitter` |
| [第二十一章 · 迁移学习](transfer.html) | 用学过 0 到 7 的网络区分 8 和 9，比较三种训练方案的五次结果 | `tools/transfer.py` |
| [第二十二章 · 模型部署](deployment.html) | 在本机识别笔迹，比较量化前后的参数大小、预测和推理耗时 | `tools/pocket.py` |
| [第二十三章 · AI 的信心可靠吗？](confidence.html) | 查看同一个 7 的预测，逐张核对高分答案，用两批独立的数字做分档校准，再改变位置检验旧估计 | `tools/confidence.py` |
| [第二十四章 · 拒识与人工复核](abstention.html) | 比较同一批手写单的自动错分和人工复核量，给分拣台设置门槛 | 复用 `media/confidence.json` 与 `media/shift.json` |
| [第二十五章 · 分布外检测](ood.html) | 把手写数字换成贴纸，再画个符号，试试高分能不能识别陌生输入 | 复用 `media/shift.json`，浏览器推理 |
| [第二十六章 · Grad-CAM 热力图](gradcam.html) | 给 Chelsea 的照片换预测类别，逐处遮挡后核对原始分数 | `tools/gradcam.py` |
| [第二十七章 · 对抗样本](adversarial.html) | 把相同的亮度改动打乱位置，对比四张图在哪一档被读错 | `tools/adversarial.py` |
| [第二十八章 · 模型偏差](bias.html) | 用同一批手写单的深浅两版，比较两次训练后复核与错分的变化 | `tools/bias.py` |
| [选读 · 看图问答](vlm.html) | 给三只猫的合影换问法，核对观察、推断与创作 | `tools/vlm.py` |
| [选读 · OCR 文字识别](ocr.html) | 从咖啡小票定位文字行，演示连续字符的识别，再用本机图片提取文字 | `node src/ocr/measure.cjs` |

课程目录由 `course.cjs` 生成。公共页面、样式和控件放在 `src/reading.*`。各章的 HTML 片段、CSS、JS 和 `media` 里的预计算 JSON 使用同名文件。执行 `node build.cjs` 会更新站点的独立 HTML。页面不请求推理服务，打开页面无需 Python、另行下载模型或联网。

OCR 选读在 `src/ocr/` 中独立构建，只有 `ocr.html` 内嵌 Tesseract、WASM 和简体中文及英文模型。前四节含实测回放和标明的 CTC 教学示意。第五节在浏览器工作线程中处理图片。使用支持 Worker、WebAssembly 和 DecompressionStream 的现代浏览器。运行 `node src/ocr/measure.cjs` 复核小票识别记录，运行 `node tests/ocr.cjs` 测试交互及本机识别。上游授权见 [开源许可与致谢](src/ocr/vendor/NOTICES.txt)。

如需重算数据，使用 Python 3.12、PyTorch 2.6.0 CPU、Transformers 4.57.6、Pillow 11.3.0、NumPy 1.26.4。以下 Python 脚本的模型权重留在站点目录之外。各脚本或其导入的模块注明了版本。重算前保留原有 JSON，复核显示文字、数字和模型原答。硬件、精度及依赖版本均可能影响输出。

- 第八至十章分别运行 `python -B tools/language.py /path/to/base`、`embedding.py` 和 `attention.py`，三者都传入 [Qwen2.5-0.5B 基础版](https://huggingface.co/Qwen/Qwen2.5-0.5B) 的本地路径。
- 第十一章运行 `python -B tools/pretraining.py`，仅需 PyTorch。第十二章运行 `python -B tools/instruction.py /path/to/base /path/to/instruct`，第二个目录是 [Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct)。示范回答环节为教学示意，后续对比是两版成品的实测。
- 第十三章给 `tools/clip.py` 传入 [Chinese-CLIP ViT-B/16](https://huggingface.co/OFA-Sys/chinese-clip-vit-base-patch16)。第十四章和选读《看图问答》使用 [Qwen3-VL-2B-Instruct](https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct)。先运行 `python -B tools/vlm.py /path/to/qwen` 重算选读原答，再用相同的模型目录分别运行 `tools/bridge.py` 和 `tools/multimodal.py`。后者会核对选读中的三条原答。

第十五章沿用第六章的 `media/detection.json` 和第十四章的 Qwen3-VL，另需 [Grounding DINO Tiny](https://huggingface.co/IDEA-Research/grounding-dino-tiny)。用 `python -B tools/grounding.py /path/to/qwen /path/to/dino` 从 `media/grounding.json` 中读取问题、重算并写回。同一张未标注的图分别输入模型，输出坐标在页面上叠加。重新选图或换模型时需逐项复核解读、框的位置、分数门槛和对照结果。

第十六章使用本站绘制的猫和兔子。插画由 `src/animals.js` 生成，`src/training-data.js` 将每张图缩到 72 × 48 像素，计算每类的 RGB 平均图，再按均方根差比较。两组题用相同的四只动物，只替换背景。改变训练图时固定动物、标签、数量、训练方法和考题。结果只适用于这套教学插画。

第十七章用 27 张原创插画做 K 近邻分类实验。训练、验证、测试各 9 张，模型只比较耳高差，相同差值时按耳高从小到大取图。计算训练成绩时包含原图。用 1、3、9 张训练图投票，验证题分别答对 5、8、4 道。首次揭晓后再换方法只能用于比较。运行 `node tests/overfitting.cjs` 独立核对 81 次预测和投票。

#### 复现第十九至二十二章的数字实验

使用第五章所列的 [MNIST 归档及训练环境](#复现手写数字实验)。在 `chongming/` 下执行以下命令会重建 `media/shift.json`、`jitter.json`、`transfer.json` 和 `pocket.json`。最后一项还需第五章的 `media/mnist.json`。日常构建直接读取已提交的文件。

```sh
python3 -B tools/shift.py /path/to/mnist.npz
python3 -B tools/shift.py /path/to/mnist.npz --jitter
python3 -B tools/transfer.py /path/to/mnist.npz
python3 -B tools/pocket.py /path/to/mnist.npz
node build.cjs
node tests/field.cjs
```

- 两个位置实验都将原图缩到 20 × 20，再放进 28 × 28 的格子，用相同的 12,000 张训练图各练五轮。固定初值和顺序，仅改变训练位置。用同一万张测试图逐个位置评分。第十九章的混合成绩按居中和右移四格的比例估算。
- 迁移实验只用 0 至 7 的训练图预训练。新任务分别给 8 和 9 各 1、5、20、100 张练习图，三种方法各做五次，共 60 组。每组均用测试集里的 1,983 张 8 和 9 评分。
- 第五章模型的 9,098 个参数分成六组。原版共 36,392 字节，量化后加六个浮点刻度共 9,122 字节。两版各答对 9,891 和 9,890 张，有 9 张预测不同。浏览器将参数还原到浮点数后测速，结果只适用于当前设备和本页实现。手写笔迹仅在页面内存中处理。

#### 复现第二十三章的分档校准

`tools/confidence.py` 读取第十九章的 `media/shift.json` 和上述 MNIST 归档。模型权重固定。用 PyTorch 种子 23 打乱测试集，按原图等分为校准和检验两批。每张图先缩成 20 × 20，再放进 28 × 28 的格子。各位置重复使用同一批原图，不能将不同位置的结果当作相互独立的新样本。

```sh
python3 -B tools/confidence.py /path/to/mnist.npz
node build.cjs
node tests/field.cjs confidence
```

信心取十类 softmax 输出的最大值。按舍入前的数值分为四档，下界分别为 0%、70%、90%、99%。右移三格时，第一批最高档读对 837 / 1197，第二批读对 889 / 1294。将第一批各档答对率用作第二批同档的估计，不更改预测数字。每次移动整批图都要重新推理、重新筛选。独立页面只需原有的四张样图、模型和统计记录。重新导出时需同步核对开场读数、各档分母及回放长度。

#### 复现第二十四至二十八章的可信 AI 实验

第 24、25 章使用第 19 和第 23 章已经导出的手写数字数据。分拣台是教学模拟，手绘内容只留在当前页面。查看页面无需下载权重或连接推理服务。重新生成数据时，第 26 章使用第五章的 ONNX 环境、模型及 `media/cnn-input.png`。第 27、28 章使用前述 PyTorch CPU 环境、同一个 MNIST 归档和 `media/shift.json`。

```sh
python3 -B tools/gradcam.py /path/to/squeezenet1.1-7.onnx
python3 -B tools/adversarial.py /path/to/mnist.npz
python3 -B tools/bias.py /path/to/mnist.npz
node build.cjs
node tests/trust.cjs
```

- 热力图取 SqueezeNet 1.1 最后一组拼接特征。类别 285、282、281 的 13 × 13 张量分别按各自最大值归一化。遮挡实验独立对类别 285 重新打分，49 个位置使用相同的 48 × 48 灰块。
- 手写单 111、1、200、536 是刻意挑选的教学例子。从原图到最大变化量等分成 16 步，加上原图共 17 档。每张对照图打乱同一组有正负号的改动。自动测试在浏览器中复算全部 136 个预测并与 PyTorch 对照。
- 浅色副本将灰度乘 0.35 后取整。另一模型用种子 28 固定选取 6,000 张练习图替换为浅色版，按第 19 章流程从头训练。测试集保持相同的 10,000 个样本，分别测原墨色和浅墨色。复核只计转交量，人工读对率和等待时间没有实测。两次训练各做一组，墨色差异不能直接推断人群差异。

### 第七章《图像分割》

[把院子里的猫贴进山水画](segmentation.html)。从矩形裁剪和沿轮廓抠图的差别出发，修改 8 × 8 像素猫的蒙版，比较简单的颜色规则和实例分割模型。分数图、逐像素门槛、三只猫的蒙版和贴纸共用一份实测结果。用「所有猫」合并三个实例，说明只关心类别时得到的选区。山水画和白边由浏览器绘制，透明贴纸仅导出蒙版选中的原图像素。

运行网站只需构建后的 HTML。复现实测数据时，使用 PyTorch 2.6.0、TorchVision 0.21.0 CPU 版、NumPy 和 Pillow。从 [TorchVision 的模型说明](https://docs.pytorch.org/vision/0.21/models/generated/torchvision.models.detection.maskrcnn_resnet50_fpn_v2.html)核对版本，另存[官方权重文件](https://download.pytorch.org/models/maskrcnn_resnet50_fpn_v2_coco-73cbd019.pth)，运行 `python tools/segmentation.py /path/to/maskrcnn_resnet50_fpn_v2_coco-73cbd019.pth`。脚本核对输入及权重摘要，取出检测分数达到 0.5 的猫，记录橘猫的 28 × 28 格分数和三只猫对应原图的逐像素分数。分数乘 100 后向下取整，以连续值的重复次数和数值存入 `media/segmentation.json`。网页不含模型权重。

### 第六章《目标检测》

从 [院落图](detection.html) 里找出三只猫。图片由本站使用 OpenAI 图像生成工具制作。所有候选框由 [OpenCV Zoo · YOLOX-s](https://github.com/opencv/opencv_zoo/tree/main/models/object_detection_yolox) 在本机计算，页面只含图像和推理记录。

| 位置 | 实验和核对点 |
| --- | --- |
| `#first` | 先看 88 分时留下的两个框。改到 85、90、94 分，依次看到 3、1、0 个框。 |
| `#box` | 拖左上、右下两个角或框内区域。用方向键移动，按住 Alt 或 Shift 调整左上角或右下角。模型的框只供对照。 |
| `#candidates` | 按分数排列来自不同特征图的预测。选择橘猫、灰白猫、黑白猫分别显示 10、11、9 个候选。局部视图把网格位置画在对应格的中心。 |
| `#overlap` | 两个 4 × 4 方框错开 2 格，共同覆盖 8 格，合计 24 格，交并比为三分之一。 |
| `#nms` | 保留至少 25 分的猫框，按分数从高到低逐轮去重，每轮划掉与本轮最高分框的 IoU 大于 0.5 的框。 |
| `#hide` | 右侧遮挡位置由 1260 移至 1248，黑白猫的最高分由约 73.8 变成 49.9。页面显示与模型输入相同的灰纸。 |

复算时下载 [2022 年 11 月 ONNX 权重](https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/object_detection_yolox/object_detection_yolox_2022nov.onnx)（Apache 2.0，站内不分发权重）。用 Python 3.12、NumPy 2.3.5、ONNX Runtime 1.23.2 与 Pillow 13.0.0 运行 `python3 tools/detection.py /path/to/model.onnx`。工具验证权重摘要，将 RGB 图像按比例缩放至 640 × 426，下方补灰至 640 × 640。对原图与 36 种灰纸位置分别推理，分类最高项为猫的候选以目标分乘猫类别分排序。原图存下至少 1 分的候选，遮挡实验存下至少 5 分的候选。前端仅用框中心的水平位置区分这张图里的三只猫，这一步不参与模型推理或去重。

### 医学影像专题一《医生怎么看胸部 CT？》

[专题](ct.html) 可从《像素》末尾、第六章或目录独立进入。前三节使用真实公开教学样例。第 02 节的灰阶块、末节图形及分数为模拟。真实影像上没有 AI 诊断结果。

| 位置 | 实验和核对点 |
| --- | --- |
| `#first` | 固定第 12 层，点选或按方向键换点。起点为 −866 HU，肺窗显示 82，纵隔窗显示 0。 |
| `#window` | 同一组窗位窗宽切换模拟灰阶块与真片，采用 DICOM PS3.3 LINEAR。 |
| `#slices` | 固定肺窗，手动或自动翻 23 层。仅第 12 层可显示数据集的结节中心提示。黄框始终为取景范围。 |
| `#alerts` | 独立的手绘示意图。门槛 80、60、40 分时的正确提示、误检、漏检分别是 (1,0,1)、(1,1,1)、(2,1,0)。 |

`media/chest.dat` 仅包含已审核胸部区域的整数 CT 值，使用逐行差分无损编码。完整署名和致谢见 [影像来源](ct.html#sources)。数据源为 Armato III 等的 [TCIA LIDC-IDRI](https://doi.org/10.7937/K9/TCIA.2015.LO9QL9SX)（[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）及 van Ginneken、Jacobs 的 [LUNA16 Part 1/2](https://doi.org/10.5281/zenodo.3723295)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。从已去标识的序列中节选相邻 23 层，移除头部元数据与定位信息，取 400 × 320 教学视野、隔点采样概览及 96 × 96 原采样局部。原始病例文件、映射信息和原始标注表不随项目分发。替换样本须重新核权、脱敏并逐层复核标记。无需原始影像即可构建网站。

### 医学影像 · 肺结节检测评估选读

从[《AI 怎么找肺结节》](ct-doctor.html)文末可依次阅读这两篇，也可从全书「医学影像」组直接进入各篇。两个页面共用 `src/ct-study.css`，各自的同名脚本只在浏览器内运算。页面未内嵌新的患者影像，出处见各页的 `#sources`。

| 入口 | 复测重点 |
| --- | --- |
| [结节的参考标准](ct-reference.html) | 四位读片者、三种模拟计分规则与 LUNA16 公开汇总数 |
| [按患者划分数据](ct-split.html) | 切片、检查和患者三种分组，资料归组与重试 |

### 第五章《卷积神经网络》

试读路径为 `/chongming/cnn.html`。手写、训练进度对比和数字特征图共用一个在 MNIST 上训练的小型卷积神经网络。浏览器读取三个训练阶段的参数，本机实时计算。单张找线小表的练习单独运行。Chelsea 的照片分类沿用 SqueezeNet 的离线推理记录。

| 位置 | 动手试什么 |
| --- | --- |
| `#first` | 给 1 添横，找 1 和 7 得分接近的位置。可用触屏或鼠标手写、撤销、清空，或切换四张真实考题。 |
| `#mnist` | 同一张图分别交给三个训练阶段的模型。比较 28 × 28 输入、十个数字的分数和同一批 1 万张测试图的答对数。 |
| `#train` | 选横线或竖线，看一轮更新改了哪几个数，再连学 24 轮。滑块可以逐轮回放。 |
| `#apply` | 用两张找线小表扫过 1、7 或开头的字，再扫过 448 × 288 的猫照。按方向键逐格查看正负响应和经过 ReLU 的输出。 |
| `#combine` | 检查竖边断开和整体平移后的窗角得分。拖动示意图的层数，观察感受野。 |
| `#path` | 查看当前数字实际经过的两层卷积、两次最大池化和最后的分类。示例横线与开场同步，两层分别有 8 和 16 个通道可查看。 |
| `#layers` | 拖动等宽灰条，比较遮胡须和遮眼的分数。对比 SqueezeNet 四处中间输出，每处可切换三个通道。各图按自己的峰值显示，颜色只在同一张图内比较。 |
| `#scores` | 对照三种输入的五个家猫类别及其总分。单项第一名不等于家猫五项之和。 |
| `#cover` | 拖动大方块，或用方向键移动。441 个位置中五类家猫合计的最低分约为 2.6%。 |

#### 复现手写数字实验

从 [Keras 数据集说明](https://keras.io/api/datasets/mnist/)及[加载脚本](https://github.com/keras-team/keras/blob/master/keras/src/datasets/mnist.py)核实 [mnist.npz](https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz) 来源和 SHA-256。将归档保存在网站目录外。MNIST 源自 NIST，© Yann LeCun 和 Corinna Cortes，整理者还包括 Christopher J. C. Burges。Keras 将其列为 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。`media/mnist.json` 和站内独立 HTML 中的四幅测试图及原标注按该许可提供，像素值未更改，页面按整数网格放大显示。四个测试集下标从零开始，依次为 2、0、2018、3808。添横示例由本站用笔画生成。

复现环境为 Python 3.12、PyTorch 2.6.0 CPU、NumPy 1.26.4。已有导出文件时只需运行常规构建，不需要训练环境。复训命令在本目录执行。

```sh
python3 -B tools/mnist.py /path/to/mnist.npz
node build.cjs
node tests/cnn.cjs
```

固定种子 51，6 万张训练图各看 8 遍，仅在训练时做小幅旋转、平移、缩放及加粗。两次 3 × 3 卷积（8、16 个输出通道，补零）后各接 ReLU 和 2 × 2 最大池化，最后一层把 16 × 7 × 7 个数映射到 10 类。每份参数为 9,098 个小端 float32。JS 用相同的通道顺序、运算和 softmax。手写笔迹按比例缩放，按重心居中，8 × 8 子像素覆盖率取平均。测试图直接使用原始灰度除以 255。笔迹不进入存储或链接，网页禁止网络请求。

未训练、处理过 1,024 张训练图、完成 8 轮时分别在同一万张测试图上答对 1,082、4,299、9,891 张。四个例子在训练完成后选取，两张答对、两张答错，不能据此估计准确率。训练环境和浮点实现变化可能影响结果。重新导出后核对各阶段得分、图像标注、示例分界和页面讲解。

#### 复核猫照片实测数据

使用 [ONNX Model Zoo SqueezeNet 1.1](https://github.com/onnx/models/tree/main/validated/vision/classification/squeezenet) 的 [opset 7 模型文件](https://media.githubusercontent.com/media/onnx/models/main/validated/vision/classification/squeezenet/model/squeezenet1.1-7.onnx)。模型和推理引擎不随页面分发。常规构建只需下文的 Node.js 命令。需要重新推理时，在 Python 3.12 环境安装 NumPy 2.3.5、Pillow 13.0.0、ONNX 1.19.1 和 ONNX Runtime 1.23.2 后执行以下命令。

```sh
python3 tools/cnn.py /path/to/squeezenet1.1-7.onnx
node build.cjs
```

脚本校验模型摘要，按中心裁剪和双线性缩放生成 `media/cnn-input.png`。224 × 224 RGB 输入先除以 255，再按模型卡的均值和标准差归一化。灰条和正方形在标准化前用 128 覆盖。原图与 602 种遮挡的得分、原图 12 张特征图写入 `media/cnn.json`。模型对末层每张图做全局平均，随后程序对 1,000 个数做 softmax，累加 ImageNet 零起始序号 281 至 285。一次实验的分类得分不能推断其他照片上的准确率。

### 第四章《特征》

试读路径是 `/chongming/features.html`。甲、乙沿用第三章结尾的位置。每个亮点都要比两侧各亮至少 15，再沿指定方向数连续长度。门槛只用来演示这张照片。

| 标记 | 动手试什么 |
| --- | --- |
| `#first` | 两个边缘值都是 81。拉开视野，看同一处周围的形状。 |
| `#across` | 比较脸颊、白胡须和胡须上方。竖着看三格，检验中间是否够亮。 |
| `#along` | 水平数亮点。甲有 2 格，乙有 9 格。点任一列核对明暗。 |
| `#feature-map` | 调节至少连续几格。查看额头误选、淡胡须漏选，点大图或按方向键换位置。 |
| `#turn` | 把乙处的照片转 90°，再切换横向和竖向。 |
| `#draw` | 给 31 × 17 的像素猫画胡须。可以叠加方向、擦除、撤销和重置。键盘用方向键移动、空格或回车落笔。 |
| `#context` | 同一段白线，拉远后看到两种不同的场景。 |

照片与画板都用 `src/feature-lines.js`。场景和画板由本站绘制，画板内容只存在于当前页面。计算方法与参考资料见章末。

### 第三章《滤镜与卷积》

试读路径是 `/chongming/convolution.html`。可将下方标记加在地址末尾。

| 标记 | 动手试什么 |
| --- | --- |
| `#first` | 拖动分界线，改变平滑次数，放大看模拟噪点和白胡须。 |
| `#spot` | 给灰度 80 的九格加一个亮点。把中间调到 215，九格平均后是 95。 |
| `#window` | 在整张照片上选位置，点特写切换原图和平滑图。拖动九格小窗，观察中心灰度前后的变化。 |
| `#slide` | 小窗每次右移一格，输入与输出分开。35 步算完一片 7 × 5 的区域。 |
| `#weights` | 在整张照片上对比九格平分和中间算 8 份。算式最多显示三位小数，特写显示四舍五入后的整数灰度。胡须的同一格分别得到 135 和 147。可点「标出差异」或自己调权重。 |
| `#sweep` | 第五节的整图演示。两图同步推进，黄框读原图，红点写新图。点照片或拖进度条检查任意位置。 |
| `#sharp` | 胡须灰度 163，四个方向的差相加得 81，锐化后得到 244。 |
| `#lab` | 选预设，改九个权重、除数和偏移量。对照原图，导出 PNG。 |
| `#clue` | 拉远查看两个边缘值都为 81 的位置。哪个是胡须？ |

使用同一张 448 × 288 的 Chelsea 裁图。坐标从零开始，胡须在 (102, 227)，脸颊在 (134, 169)。除开场的彩色平滑外，均由原图算灰度。与卷积神经网络中常用的做法一致，小表按原方向与照片对齐，严格地说是互相关。边界复制最近的像素。显示边缘时取绝对值，锐化保留符号。出处及计算细节见章末。

第 03 和 05 节的特写均截取同一位置的 61 × 29 格。数字对应小黄框中的中心像素。金色提示图按灰度差着色，两节独立设置色阶，特写和读数仍是实际结果。

[整图卷积](https://yweng.dev/chongming/convolution.html#sweep) 从白胡须处开始展示。播放时，从左上角逐行扫到右下角，猫眼和白胡须所在的行放慢，其他行加速。新图从预先算好的滤镜结果依次显现，所有位置只读取原图。可随时暂停、逐格查看、切换平滑与找边缘。系统开启减少动态效果时可手动逐行前进。

滤镜实验室只在本页处理照片。接受 30 MiB 以内的 JPG、PNG 和 WebP，长边上限 1280 像素。清除或离开页面后恢复 Chelsea。分享链接只指向公开示例。

### 第二章《边缘》

试读路径是 `/chongming/edges.html`。链接可带有以下小节标记。

| 标记 | 动手试什么 |
| --- | --- |
| `#first` | 拖动分界线。线稿与第一章末尾的预告使用同一张底图和同一段计算。 |
| `#pair` | 比一比纸边的 53、211 和纸面上最亮的两格 219、219。 |
| `#whiskers` | 从白胡须上方读到下方。七格的灰度由照片实时求出。点相差一栏，或用方向键换一对。 |
| `#direction` | 看从左往右的比较怎样找到竖边，再试着上下比。 |
| `#threshold` | 把门槛从 30 调到 42。放大胡须，核对 44 和 39 哪一个还画得出来。 |
| `#colors` | 让凤眼变成一片灰，再只看红色数值之差。 |
| `#scan` | 在模拟拍摄中换桌布、移开阴影，观察纸边与影子的变化。 |
| `#sketch` | 调门槛、换墨色或蓝晒色。可选本机 JPG、PNG 和 WebP，保存线稿 PNG。 |

横向和纵向各求一次相邻两格的绝对差。一格的结果取两者中较大的那个。第一行或第一列缺少的邻居贡献 0。灰度实验达到门槛就画，线稿从门槛开始逐步加深。方向、阈值、纸张和自选照片实验共用 `src/common.js` 的计算。凤眼实验在红色通道做相邻差。详见页尾的照片、算法和参考资料。

自选照片只在本页的最后一节使用。文件不超过 30 MiB，长边超过 1600 像素时等比例缩小，透明背景铺白。页面不发起上传，不把文件放进地址、浏览器存储或章节链接。「清除照片」或离开页面后恢复 Chelsea。保存由画布输出新 PNG，若下载没有启动，可以长按保存图。已经下载的文件由读者自行保管。

### 第一章《像素》

用浏览器打开 index.html，所有交互均可离线运行。目录可以跳转八幕，月亮图标切换主题。

八个标题和下一章预告各配一句白话解释。标题所在的栏较窄时，整句解释移到下一行。

[第四幕](https://yweng.dev/chongming/#gray) 可在照片上点按、用方向键换一格或回到白胡须。算式始终读取原图的 RGB。三个乘积先以千分之一为单位相加，取整只做一次。白胡须的三项分别是 57.109、90.398 和 15.504，总和 163.011，显示为灰度 163。展开说明可比较纯红、纯绿、纯蓝的灰度。算法参考 [OpenCV 的颜色转换说明](https://docs.opencv.org/4.x/de/d25/imgproc_color_conversions.html)。

[第五幕](https://yweng.dev/chongming/#resolution) 区分在相册里缩放查看和改变照片的像素数。点「缩小」「放大」「对照」跟踪白胡须附近的同一块区域。原图的 4 × 4 格取平均后剩 1 格。放大图的 16 格由双线性插值算出，邻近像素也参与计算。三组色块分别直接读取原图、小图和放大图。点「原图」可重新开始。

「各合成一格」会逐格标出两组黑白数值。两组都是 510 ÷ 4 = 127.5，四舍五入得到 128。再看 Chelsea 的胡须，点红、绿、蓝切换数值，点任意小格与平均色对照。「看合并」逐行求和，最后合为一格。开启减少动态效果时可手动翻看各步。

页头与浏览器标签页共用 `src/phoenix-eye.svg` 的「凤眼」标志。一目双瞳，眼尾如飞羽。页头搭配宋体「重明」，图形在手机端为 28 像素，电脑端为 32 像素。标签页只用图形，随系统明暗偏好切换颜色。

[第六幕](https://yweng.dev/chongming/#jpeg) 从缩图转到 JPEG 压缩。两份照片都从 448 × 288 的原图在浏览器本地编码。向左调低保存质量，比较文件大小和胡须特写。横条和节省比例以质量 95 的 JPEG 为参照，按实际文件字节数计算，1 KB 等于 1000 字节。质量滑块的数值不代表保留了多少细节。

[第七幕](https://yweng.dev/chongming/#ai) 把第五幕的 112 × 72 小图交给普通放大和 Swin2SR，两者都输出 448 × 288。拖过猫眼看清晰度，点「用原图核对胡须」直接打开同一位置的特写。

[横条纹，还是竖条纹？](https://yweng.dev/chongming/#shirts) 先看两件 T 恤，再点「缩小」和「AI 放大」。两块条纹放大后可以数出各有 8 格蓝、8 格白。每 16 格取一次平均，横纹和竖纹就变成了同一种蓝灰色。点「原图」随时核对。

按本版讨论，首屏自动播放时不显示定位缩略图，结束时在全图上留下局部放大镜。读者自行操作后进入全幅像素网格，显示定位图。系统偏好减少动画时采用分步显示。压缩大小是本机浏览器编码结果，可能因浏览器不同而有差异。

## 构建和验证

构建只用 Node.js，无需安装依赖。修改 `chongming/src/` 的模板、样式、脚本或 `chongming/media/` 的素材后，在仓库的 `chongming/` 目录运行下方命令。公共目录和样式会内嵌到每个页面，请把源码和生成页一起提交。单独静态部署时使用本次构建列出的全部 HTML 文件。

```sh
node build.cjs
```

可用 `#gray`、`#averages`、`#jpeg`、`#ai`、`#shirts` 直接打开灰度、取平均、JPEG、AI 放大和条纹实验。保留旧链接，`average.html` 仍打开取平均，`plate.html`、`#plate` 和 `#proof` 打开条纹实验。

开发测试使用 Playwright 与 Chromium。本轮使用 Playwright 1.62.1，环境提供 /usr/bin/chromium。也可通过 CHROMIUM 指定其他 Chromium 可执行文件。

```sh
node tests/navigation.cjs
node tests/reader.cjs
node tests/averages.cjs
node tests/stripes.cjs
node tests/edges.cjs
node tests/convolution.cjs
node tests/features.cjs
node tests/cnn.cjs
node tests/detection-ct.cjs
node tests/ct-doctor.cjs
node tests/related.cjs
node tests/ct-studies.cjs
node tests/segmentation.cjs
node tests/reading.cjs
node tests/training-data.cjs
node tests/overfitting.cjs
node tests/field.cjs
node tests/trust.cjs
```

默认测试直接载入打包后的 HTML 并关闭网络。前四章用 14 种模拟屏宽，第五章加测 476 像素，一共覆盖 320 至 1440 CSS 像素。320、390、768、820、1280 和 1440 逐项测试。第一章核对放大镜、定位、颜色读取、添加光、灰度、尺寸对照、合并、压缩、条纹和发图选择。第二章核对两章切换、原图与灰度值、门槛临界值、方向、等灰度色、阴影、本机处理、清除及 PNG 文件。第三章对照原图逐像素核算四种滤镜，验证平均、滑窗、权重、锐化、私人照片的本地处理与清除，检查小节链接及三章跳转。第四章复算所有像素的连续长度，测试方向切换、触屏绘制、撤销、插画初始画面和四章跳转。第五章检查 MNIST 的手写与撤销、三阶段模型打分、测试图与标注、特征图和笔迹重置，还检查训练更新、照片上的真实数值、窗角组合、感受野、12 个通道、触控遮挡、分类结果和五章跳转。另测触控滑动、动画中断和减少动态效果。尚未完成微信及 iOS 真机验证。

第六章与医学影像专题的测试覆盖 15 种视口，检查拖框、分数门槛、去重、遮挡、调窗、各层灰度值、标记显隐及跨篇跳转。

第七章用 15 种模拟宽度检查布局，逐张核对解码后的分数图摘要和导出的 PNG 像素。另测键盘、触屏、深色模式、减弱动画、取消过渡、分数边界、跨章导航和分享链接。WebView 及微信真机上的长按保存尚待实测。

第十六章用 `tests/training-data.cjs` 检查 16 种训练搭配、160 次模型判断及页面操作。第八至十五章和选读共用 `tests/reading.cjs`，可追加单章文件名（不含扩展名），例如 `node tests/reading.cjs attention`。脚本核对 15 种宽度的布局、触摸操作、明暗模式、动画和减少动态效果、跨章引用、模型数据和关键实验。

## 素材和边界

- [Chelsea](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.chelsea) 由 Stefan van der Walt 摄影，来自 scikit-image，按 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 开放。原照片从 (1,6) 裁取 448 × 288 作参照图。每块 4 × 4 取平均得到 112 × 72 小图。普通放大使用双线性插值。
- 第五幕选取裁切图中从 (100, 224) 起的 4 × 4 区域，包含开场胡须的像素 (102, 227)。按图像中的 RGB 数值逐通道相加，得到 2375、1655、1231。各除以 16，再四舍五入得到 (148, 103, 77)，与小图 (25, 56) 的颜色一致。坐标从零开始。可在 `src/means.js` 查看计算过程。
- 第七幕用 [Swin2SR](https://arxiv.org/abs/2209.11345) 的 [Real-World ×4 PSNR 权重](https://huggingface.co/Xenova/swin2SR-realworld-sr-x4-64-bsrgan-psnr) 预先运算。未分发模型或运行时。`media/audit.json` 记录模型及各图像 RGB 数据的 SHA-256 摘要。
- 两件 T 恤使用自制底图 `media/shirt.svg`，只改变胸前的条纹方向。每条纹宽 2 像素，条纹区与 4 × 4 网格对齐。示意图从两件衣服的 (44, 48) 各取 4 × 4 格，对应小图 (11, 12) 的蓝灰色 (144, 165, 185)。换一种纹理或缩图方法，细节保留情况可能不同。
- 使用 sharp 0.35.5 和 onnxruntime-node 1.22.0 时，运行 `node tools/stripes.cjs /path/to/model.onnx`。脚本校验模型，为两张 96 × 96 的图分别生成 24 × 24 小图并独立放大。逐字节确认输入相同、输出相同后，页面各嵌入一份。测试从嵌入的原图逐格复算并核对模型记录。
- 放大取色交互参考坎特伯雷大学 [Pixel Viewer](https://www.csfieldguide.org.nz/en/interactives/pixel-viewer/)。页面内有可展开的来源与方法说明。
