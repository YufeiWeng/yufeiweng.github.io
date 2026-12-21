# OCR 响应头

GitHub Pages 只发布静态文件，不会自动应用 [ocr-csp.json](ocr-csp.json)。这是给 yweng.dev 的单条 Cloudflare 响应头修改规则，适用于 `http_response_headers_transform` 阶段。仅在获准更新正式环境时应用。

1. 先核对线上 `/chongming/ocr.html` 的 `Content-Security-Policy`。本规则以现有策略为基础，只在 `script-src` 增加 `'wasm-unsafe-eval'`。若全站策略有更新，同步保留其余限制。
2. 在全站规则之后，仅对该主机和路径设置这一个响应头。使用覆盖操作 `set`，保留其他规则。追加第二条 CSP 或只改 HTML 的 meta 标签都无法放宽原响应头。勿开启 `'unsafe-eval'`。页面自身仍限制 `connect-src 'none'`，识别在本机执行。
3. 在 chongming 目录运行 `node tests/ocr-csp.cjs` 验证修改前后行为。部署后再运行 `node tests/ocr-csp.cjs --live` 验证公开页面、实际响应头和三种语言的识别。回滚时仅停用本条规则。
