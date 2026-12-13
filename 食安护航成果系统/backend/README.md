# 食安护航后端

项目使用 Java 17、Spring Boot 3.2 和 MyBatis-Plus。本次验收覆盖 [demo 配置](src/main/resources/application-demo.yml)下的 H2 数据库。Windows 演示建议从上级目录执行 `.\启动食安护航.cmd -Build -InMemory`，由启动脚本准备前端和临时会话密钥。端口默认为 17658，仅监听本机。只验证后端时，在本目录运行 `mvn clean package`。

## 一张商品卡如何发布

1. 工坊可手工录入，也可由 [OCR 控制器](src/main/java/com/agri/platform/controller/LabelOcrController.java)调用本机识别。候选项保留原图位置，识别进程无权发布商品。
2. 农户通过自己的商品进入核对页。[预审规则](src/main/java/com/agri/platform/label/LabelReviewRules.java)校验版本和字段，按原始数值复算营养占比。预审接口不写入商品卡。
3. 确认发布时，[商品卡服务](src/main/java/com/agri/platform/label/LabelCardService.java)检查登录身份、商品归属、缺页状态和人工确认，锁定商品并复核，在一个事务中保存当前卡与历史快照。
4. 消费者可读已发布版本，历史仅向所属农户开放。旧表依赖实名关联，同名无法区分时拒绝修改。真实试点前需引入稳定的归属 ID 与租户隔离。

[接口、版本范围和限制](../后端架构与验收.md)　[H2 初始表及升级逻辑](src/main/resources/sql/demo-schema.sql)　[本地 OCR 环境](../tools/ocr/README.md)　[测试步骤](../tests/README.md)
