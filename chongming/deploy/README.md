# OCR 发布与复测

当前版本无需更改 Cloudflare。将构建生成的 `ocr.html` 和 `ocr-worker.js` 一起发布到 `https://yweng.dev/chongming/`。页面加载时由浏览器读取同站脚本。三种语言共用该线程，每次识别单独创建引擎，照片和文字只在本机处理。下载的 HTML 保留了同一份内嵌引擎，可以单独离线使用。

运行 `node tests/ocr-csp.cjs`，检查正式站策略下的同站脚本、内嵌引擎和策略受限提示。发布后用 `node tests/ocr-csp.cjs --live` 拉取线上文件和策略，断网复测三种语言。

## 仅供内嵌引擎单独部署时参考

GitHub Pages 只发布静态文件，不会自动应用 [ocr-csp.json](ocr-csp.json)。这是给 yweng.dev 的单条 Cloudflare 响应头修改规则，适用于 `http_response_headers_transform` 阶段。仅在获准更新正式环境时应用。

1. 先核对线上 `/chongming/ocr.html` 的 `Content-Security-Policy`。本规则以现有策略为基础，只在 `script-src` 增加 `'wasm-unsafe-eval'`。若全站策略有更新，同步保留其余限制。
2. 在全站规则之后，仅对该主机和路径设置这一个响应头。使用覆盖操作 `set`，保留其他规则。追加第二条 CSP 或只改 HTML 的 meta 标签都无法放宽原响应头。勿开启 `'unsafe-eval'`。页面自身仍限制 `connect-src 'none'`，识别在本机执行。
3. 在 chongming 目录运行 `node tests/ocr-csp.cjs` 验证修改前后行为。部署后再运行 `node tests/ocr-csp.cjs --live` 验证公开页面、实际响应头和三种语言的识别。回滚时仅停用本条规则。
