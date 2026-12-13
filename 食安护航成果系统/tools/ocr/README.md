# 本地标签识别与评测

在 `demo` 模式下，工坊可把包装照片送到本机的 `POST /api/label/ocr/prefill`。Java 调用一次 Python 进程读取图片，再按位置合并文字框，提取候选字段。脚本不会把图片写入文件，也不调用外部模型。识别结果只用于预填。提交前仍须对照原图检查单位、分量和数值，执行规则复算，并由人工确认。

## Windows 下启用

以下 PowerShell 命令在 `食安护航成果系统` 目录运行。已在 Windows x64、Python 3.12.10 下测试。首次安装需要下载依赖，RapidOCR 安装包已包含 CPU 模型。把虚拟环境放在本机运行目录，分发时不要将它带入便携包。

```powershell
python -m venv .\data\ocr-env
$python = (Resolve-Path '.\data\ocr-env\Scripts\python.exe').Path
& $python -m pip install --only-binary=:all: -r .\tools\ocr\requirements.txt
& $python -B -m unittest discover -s tools/ocr -v
$env:SHIAN_OCR_PYTHON = $python
```

在同一终端从成果系统目录启动后端，使用 `demo` 配置。若工作目录不同，需将 `SHIAN_OCR_SCRIPT` 指向 `recognize.py` 的绝对路径。未设置 Python 解释器或模型不可用时可手动填写。测试包含真实模型对程序排版文字的识别，不能据此推算实拍识别率。

## 进程协议

- 运行 `python -B -I tools/ocr/recognize.py`。标准输入只接受一张 PNG 或 JPEG 的原始字节，输入完毕后关闭流。每张图最多 5 MiB、1600 万像素，单边 32 至 8192 像素，长短边比例不超过 32。动图不受支持。
- 成功时退出码为 0，标准输出是 UTF-8 JSON。每一行文字附带模型原始分数和四角框，框坐标以按 EXIF 方向旋转后的图片左上角为原点。最多输出 128 个文字框。表格同一行可能包含多个框。内部得分仅供筛选待复核内容，不用于展示准确率。
- 模糊提示使用图像边缘强度，反光提示使用大块高亮区域与背景亮度。白底、插画或小字都有可能引起误报或漏报。没有提示也需要人工对照。
- 无有效文字时返回空数组并提示补拍。图片无效、环境缺少依赖、模型执行失败分别返回退出码 2、3、4，标准输出为空。

例如，以下内容演示一个文字框的结构。

```json
{"lines":[{"text":"能量","score":0.91,"box":[[12,36],[70,36],[70,65],[12,65]]}],"warnings":[]}
```

## 实拍评测记录

建议先用 10–20 款实物包装做小规模试验。两人独立抄录相同字段，分歧由交叉复核解决。用人工修改前的候选字段作为 `predicted`，记录有无补拍和两种流程各自耗时。照片和记录请放在仓库外，不要在记录中填写姓名、联系方式或密钥。

将每个样本写为一行 UTF-8 JSON。下面是演示数据格式的虚构记录。人工标注对无值字段使用空字符串，模型漏掉的字段可从 `predicted` 省略。两份标注不一致时，补交覆盖全部字段的 `adjudicated` 对象。

```json
{"id":"demo-01","reviewA":{"proteinG":"5.2","energyKj":"1380"},"reviewB":{"proteinG":"5.2","energyKj":"1380"},"predicted":{"proteinG":"5.2"},"retake":false,"manualSeconds":60,"assistedSeconds":45}
```

运行 `python -B tools/ocr/evaluate.py <记录文件路径>`。脚本统一全半角并去除空白后，统计有值且一致、漏填、填错、无值误填、双方为空五类字段数量，以及补拍比例与两种流程平均用时。它评估预填结果，不判断食品安全或法规符合性。
