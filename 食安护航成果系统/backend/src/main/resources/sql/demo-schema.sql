CREATE TABLE IF NOT EXISTS `tb_user` (
  `user_name` varchar(64) NOT NULL,
  `password` varchar(255) NOT NULL,
  `real_name` varchar(64) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `identity_num` varchar(20) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `role` varchar(20) NOT NULL DEFAULT 'farmer',
  `avatar` varchar(255) DEFAULT NULL,
  `integral` int DEFAULT 500,
  `credit` int DEFAULT 5,
  `status` tinyint DEFAULT 1,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_name`)
);
CREATE TABLE IF NOT EXISTS `tb_address` (
  `id` int NOT NULL AUTO_INCREMENT,
  `own_name` varchar(64) NOT NULL,
  `consignee` varchar(64) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `address_detail` varchar(255) NOT NULL,
  `is_default` tinyint DEFAULT 0,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
CREATE TABLE IF NOT EXISTS `tb_product` (
  `order_id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `price` decimal(10,2) DEFAULT NULL,
  `content` varchar(500) NOT NULL,
  `picture` varchar(255) DEFAULT NULL,
  `type` varchar(20) NOT NULL,
  `order_status` tinyint DEFAULT 0,
  `own_name` varchar(64) NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`order_id`)
);
CREATE TABLE IF NOT EXISTS `tb_shoppingcart` (
  `shopping_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `count` int NOT NULL,
  `own_name` varchar(64) NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`shopping_id`)
);
CREATE TABLE IF NOT EXISTS `tb_purchase` (
  `purchase_id` int NOT NULL AUTO_INCREMENT,
  `own_name` varchar(64) NOT NULL,
  `total_price` decimal(10,2) NOT NULL,
  `address` varchar(255) NOT NULL,
  `purchase_status` tinyint DEFAULT 1,
  `purchase_type` tinyint NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`purchase_id`)
);
CREATE TABLE IF NOT EXISTS `tb_purchase_detail` (
  `detail_id` int NOT NULL AUTO_INCREMENT,
  `purchase_id` int NOT NULL,
  `order_id` int NOT NULL,
  `unin_price` decimal(10,2) NOT NULL,
  `count` int NOT NULL,
  `sum_price` decimal(10,2) NOT NULL,
  PRIMARY KEY (`detail_id`)
);
CREATE TABLE IF NOT EXISTS `tb_payment` (
  `payment_id` int NOT NULL AUTO_INCREMENT,
  `purchase_id` int NOT NULL,
  `out_trade_no` varchar(64) NOT NULL,
  `alipay_trade_no` varchar(64) DEFAULT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `trade_status` varchar(32) DEFAULT NULL,
  `pay_time` datetime DEFAULT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_id`),
  UNIQUE (`out_trade_no`)
);
CREATE TABLE IF NOT EXISTS `tb_finance_product` (
  `product_id` int NOT NULL AUTO_INCREMENT,
  `bank_name` varchar(100) NOT NULL,
  `bank_user_name` varchar(64) DEFAULT NULL,
  `introduce` varchar(500) NOT NULL,
  `bank_phone` varchar(20) NOT NULL,
  `money` decimal(12,2) NOT NULL,
  `rate` decimal(5,2) NOT NULL,
  `repayment` int NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`product_id`)
);
CREATE TABLE IF NOT EXISTS `tb_finance` (
  `finance_id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `bank_user_name` varchar(64) DEFAULT NULL,
  `own_name` varchar(64) NOT NULL,
  `real_name` varchar(64) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `id_num` varchar(20) DEFAULT NULL,
  `money` decimal(12,2) NOT NULL,
  `rate` decimal(5,2) DEFAULT NULL,
  `repayment` int DEFAULT NULL,
  `status` tinyint DEFAULT 0,
  `remark` varchar(255) DEFAULT NULL,
  `purpose` varchar(500) DEFAULT NULL,
  `repayment_source` varchar(500) DEFAULT NULL,
  `combination_name1` varchar(64) DEFAULT NULL,
  `combination_phone1` varchar(20) DEFAULT NULL,
  `combination_idnum1` varchar(20) DEFAULT NULL,
  `combination_name2` varchar(64) DEFAULT NULL,
  `combination_phone2` varchar(20) DEFAULT NULL,
  `combination_idnum2` varchar(20) DEFAULT NULL,
  `file_info` text,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`finance_id`)
);
CREATE TABLE IF NOT EXISTS `tb_financing_intention` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_name` varchar(64) NOT NULL,
  `real_name` varchar(64) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `address` varchar(255) NOT NULL,
  `amount` int NOT NULL,
  `application` varchar(255) NOT NULL,
  `item` varchar(100) NOT NULL,
  `area` int DEFAULT NULL,
  `repayment_period` int NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
CREATE TABLE IF NOT EXISTS `tb_expert` (
  `user_name` varchar(64) NOT NULL,
  `real_name` varchar(64) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `profession` varchar(100) NOT NULL,
  `position` varchar(100) DEFAULT NULL,
  `belong` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`user_name`)
);
CREATE TABLE IF NOT EXISTS `tb_knowledge` (
  `knowledge_id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `pic_path` varchar(255) DEFAULT NULL,
  `own_name` varchar(64) NOT NULL,
  `status` tinyint DEFAULT 1,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`knowledge_id`)
);
CREATE TABLE IF NOT EXISTS `tb_discuss` (
  `discuss_id` int NOT NULL AUTO_INCREMENT,
  `knowledge_id` int NOT NULL,
  `own_name` varchar(64) NOT NULL,
  `content` varchar(500) NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`discuss_id`)
);
CREATE TABLE IF NOT EXISTS `tb_question` (
  `id` int NOT NULL AUTO_INCREMENT,
  `expert_name` varchar(64) NOT NULL,
  `expert_real_name` varchar(64) DEFAULT NULL,
  `questioner` varchar(64) NOT NULL,
  `questioner_real_name` varchar(64) DEFAULT NULL,
  `phone` varchar(20) NOT NULL,
  `plant_name` varchar(64) NOT NULL,
  `title` varchar(255) NOT NULL,
  `question` text,
  `answer` text,
  `status` tinyint DEFAULT 0,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
CREATE TABLE IF NOT EXISTS `tb_reserve` (
  `id` int NOT NULL AUTO_INCREMENT,
  `expert_name` varchar(64) NOT NULL,
  `expert_real_name` varchar(64) DEFAULT NULL,
  `questioner` varchar(64) NOT NULL,
  `questioner_real_name` varchar(64) DEFAULT NULL,
  `phone` varchar(20) NOT NULL,
  `address` varchar(255) NOT NULL,
  `area` varchar(64) NOT NULL,
  `plant_name` varchar(64) NOT NULL,
  `soil_condition` varchar(255) NOT NULL,
  `plant_condition` varchar(255) NOT NULL,
  `plant_detail` varchar(500) NOT NULL,
  `message` varchar(255) DEFAULT NULL,
  `preferred_time` varchar(64) DEFAULT NULL,
  `answer` varchar(255) DEFAULT NULL,
  `status` tinyint DEFAULT 0,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
CREATE TABLE IF NOT EXISTS `tb_question_reply` (
  `id` int NOT NULL AUTO_INCREMENT,
  `question_id` int NOT NULL,
  `author_user_name` varchar(64) NOT NULL,
  `author_real_name` varchar(64) DEFAULT NULL,
  `author_role` varchar(16) NOT NULL,
  `content` text NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
CREATE TABLE IF NOT EXISTS `tb_banner` (
  `banner_id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(100) DEFAULT NULL,
  `pic_path` varchar(255) NOT NULL,
  `link_url` varchar(255) DEFAULT NULL,
  `sort_order` int DEFAULT 0,
  `status` tinyint DEFAULT 1,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`banner_id`)
);
CREATE TABLE IF NOT EXISTS tb_role_application (
  id            INT          NOT NULL AUTO_INCREMENT,
  user_name     VARCHAR(64)  NOT NULL,
  target_role   VARCHAR(20)  NOT NULL,
  real_name     VARCHAR(64)  DEFAULT NULL,
  phone         VARCHAR(20)  DEFAULT NULL,
  profession    VARCHAR(100) DEFAULT NULL,
  position      VARCHAR(100) DEFAULT NULL,
  belong        VARCHAR(100) DEFAULT NULL,
  reason        VARCHAR(255) DEFAULT NULL,
  status        TINYINT      NOT NULL DEFAULT 0,
  review_remark VARCHAR(255) DEFAULT NULL,
  reviewer      VARCHAR(64)  DEFAULT NULL,
  create_time   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS tb_label_card (
 product_id INT PRIMARY KEY, payload TEXT NOT NULL, confirmed_by VARCHAR(64) NOT NULL,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(product_id) REFERENCES tb_product(order_id) ON DELETE CASCADE
);
-- 只追加发布快照。当前卡仍供消费者读取，旧版历史不伪造新规则或人工确认信息。
CREATE TABLE IF NOT EXISTS tb_label_card_revision (
 product_id INT NOT NULL, version_no INT NOT NULL, confirmed_by VARCHAR(64) NOT NULL,
 confirmed_at TIMESTAMP NOT NULL, rule_version VARCHAR(32) NOT NULL, payload TEXT NOT NULL,
 PRIMARY KEY(product_id, version_no)
);
INSERT INTO tb_label_card_revision(product_id, version_no, confirmed_by, confirmed_at, rule_version, payload)
SELECT c.product_id, 1, c.confirmed_by, COALESCE(c.updated_at,CURRENT_TIMESTAMP), 'legacy', c.payload
FROM tb_label_card c
WHERE NOT EXISTS (SELECT 1 FROM tb_label_card_revision r WHERE r.product_id=c.product_id);
CREATE TABLE IF NOT EXISTS demo_version (version INT PRIMARY KEY);
