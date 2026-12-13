# 食安护航前端

[桌面版](../资料/新版首页.png)　[手机视口](../资料/新版手机首页.png)　[插画、版式和交互](../资料/新版插画与动效.md)

## 运行和调试

先按[启动说明](../后端架构与验收.md)启动默认端口的演示服务。另开终端，在本目录执行 `npm ci` 和 `npm run dev`。Vite 默认在 3000 端口提供热更新，`/api` 会转发到 `127.0.0.1:17658`。如果改了后端端口，请同步调整 [Vite 代理](./vite.config.js)，或用构建后的页面测试。

执行 `npm run build` 后，后端从 `frontend/dist` 读取静态资源。浏览器测试针对打包后的页面，见[验证命令](../tests/README.md)。修改 Vite 依赖时一起更新 `package-lock.json`。

## 首次加载

- Vite 在编译模板时按需导入 Element Plus 组件。全局保留中文配置、服务、现用的命名图标和完整样式表。新增通过字符串解析的动态图标时，更新 `src/main.js` 的注册。页面内使用的其他图标优先局部导入。[Element Plus 按需导入说明](https://element-plus.org/en-US/guide/quickstart.html#on-demand-import)
- 业务助手在农户或买家登录后加载。游客和其他角色不会下载它及地区选择数据。用户存储在账号变化时同步清除旧会话，刷新同一账号时可继续读取历史。
- 直接打开首页时，浏览器提前请求杭州画卷。三幅画卷仍用原图，专题首图和大厅头像通过浏览器按可视距离安排加载。共享标签数据以 `defer` 提前下载，保持在 Vue 入口前执行。工坊和消费者标签页继续直接使用同一份数据。
- Spring Boot 的 `demo` 配置可压缩 HTML、CSS 和 JavaScript。实际传输量取决于浏览器支持及部署环境。

## 入口和数据

| 路径 | 维护位置 | 交互约定 |
|---|---|---|
| `/` | [门户](src/views/PortalHome.vue)、[画卷](src/components/ScenicHero.vue) | 地名换景，题款进入技艺档案。键盘可连续切换，减少动态效果时默认暂停 |
| `/ich-foods` | [非遗图册](src/views/IchFoods.vue) | 地区和示例筛选影响翻页范围，退出档案时返回目录 |
| `/hub` | [大厅](src/views/Home.vue) | 保留 `#reserved` 留白。游客可阅读公开文章，返回后保留来源 |
| `/label/index.html` | [标签逻辑](public/label/app.js)、[识别与预填](public/label/ocr.js) | 单独的静态页面。识别只填空项，切版、改值或换图后重新复核 |
| `/login` | [登录](src/views/Login.vue)、[角色体验](src/components/DemoRoles.vue) | 登录后仅返回当前角色可用的站内页面，保留所选商品或专家 |

[教学数据](public/label/data.js)维护技艺和示例标签。[门户资料](src/data/ichPortalData.js)依据原有素材重建，包含专题和问答资料。新增路由时同时检查 [Vue 路由](src/router/index.js) 和后端 `DemoConfiguration.java` 的刷新转发配置。

[AI 问答](src/components/AiExpertWidget.vue)默认离线。切换账号时丢弃旧会话，云端密钥只保存在本页内存。更换接口后需重新提供密钥，未应用的设置在关闭时丢弃。营养公式由[本地引擎](src/utils/aiExpertEngine.js)计算，整数 NRV% 直接从原始输入修约，不能用界面显示的近似百分比再取整。
