# aisclab · AI 素材管理系统

AI 驱动的电商素材全生命周期管理平台。

## 项目结构

```
aisclab/
├── web-admin/          # Vue 3 + ElementPlus 运营管理后台
│   ├── src/            # 源码
│   ├── cloudfunctions/ # CloudBase 云函数
│   └── tests/          # E2E 测试
└── miniprogram/        # UniApp 小程序前端
    ├── src/            # 源码
    └── cloudfunctions/ # CloudBase 云函数
```

## 技术栈

- **Web 管理后台**: Vue 3, TypeScript, ElementPlus, Vite, Pinia, Vue Router
- **小程序**: UniApp, Vue, JavaScript
- **后端**: CloudBase 云函数 (Node.js), 腾讯云 CloudBase
- **测试**: Playwright E2E
