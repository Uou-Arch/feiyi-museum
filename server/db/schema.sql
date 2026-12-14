-- 非遗数字馆 数据库结构（MySQL 8.0 / utf8mb4）
-- 执行：mysql -u root -p < db/schema.sql
-- 说明：所有表 InnoDB；时间统一 DATETIME；删除项目采用软删除（deleted_at）。

CREATE DATABASE IF NOT EXISTS feiyi DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE feiyi;

-- 1. 用户
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(32)  NOT NULL COMMENT '登录名，4-20 位字母数字下划线',
  password_hash VARCHAR(100) NOT NULL COMMENT 'bcrypt 哈希，禁止明文',
  nickname      VARCHAR(32)  NOT NULL DEFAULT '',
  role          ENUM('user','admin') NOT NULL DEFAULT 'user',
  status        TINYINT      NOT NULL DEFAULT 1 COMMENT '1 正常 0 禁用',
  phone         VARCHAR(20)  DEFAULT NULL COMMENT '可选，返回时脱敏',
  last_login_at DATETIME     DEFAULT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_username (username),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户';

-- 2. 非遗项目
CREATE TABLE IF NOT EXISTS heritage_items (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_code      VARCHAR(16)  NOT NULL COMMENT '业务编号 H001',
  title          VARCHAR(80)  NOT NULL,
  category       VARCHAR(20)  NOT NULL COMMENT '传统舞蹈/民俗/传统技艺',
  level          VARCHAR(20)  NOT NULL DEFAULT '待核实',
  region         VARCHAR(60)  NOT NULL DEFAULT '广东中山',
  summary        VARCHAR(600) NOT NULL DEFAULT '',
  cover_path     VARCHAR(255) NOT NULL DEFAULT '',
  audio_path     VARCHAR(255) NOT NULL DEFAULT '',
  source_note    VARCHAR(600) NOT NULL DEFAULT '' COMMENT '资料来源说明，合规留痕',
  status         TINYINT      NOT NULL DEFAULT 0 COMMENT '1 上架 0 草稿/下架',
  view_count     INT UNSIGNED NOT NULL DEFAULT 0,
  favorite_count INT UNSIGNED NOT NULL DEFAULT 0,
  like_count     INT UNSIGNED NOT NULL DEFAULT 0,
  comment_count  INT UNSIGNED NOT NULL DEFAULT 0,
  sort_no        INT          NOT NULL DEFAULT 100,
  created_by     INT UNSIGNED DEFAULT NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     DATETIME     DEFAULT NULL COMMENT '软删除时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_items_code (item_code),
  KEY idx_items_status_sort (status, sort_no),
  KEY idx_items_category (category),
  CONSTRAINT fk_items_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='非遗项目';

-- 3. 时间轴节点
CREATE TABLE IF NOT EXISTS timeline_nodes (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_id     INT UNSIGNED NOT NULL,
  year_label  VARCHAR(40)  NOT NULL COMMENT '展示用年代，如“清代”“2008 年”',
  title       VARCHAR(80)  NOT NULL,
  description VARCHAR(600) NOT NULL DEFAULT '',
  media_path  VARCHAR(255) DEFAULT NULL COMMENT '关联图片，相对 uploads/heritage/',
  sort_no     INT          NOT NULL DEFAULT 10,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_timeline_item_sort (item_id, sort_no),
  CONSTRAINT fk_timeline_item FOREIGN KEY (item_id) REFERENCES heritage_items (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='时间轴节点';

-- 4. AI 提示词台账（素材可追溯到具体提示词）
CREATE TABLE IF NOT EXISTS ai_prompts (
  prompt_key  VARCHAR(40)  NOT NULL COMMENT '如 PR-H001-01',
  tool        VARCHAR(60)  NOT NULL,
  purpose     VARCHAR(60)  NOT NULL,
  prompt_text TEXT         NOT NULL,
  ratio       VARCHAR(10)  DEFAULT NULL,
  status      TINYINT      NOT NULL DEFAULT 1,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (prompt_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='AI 提示词台账';

-- 5. 素材
CREATE TABLE IF NOT EXISTS media_assets (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_id     INT UNSIGNED NOT NULL,
  file_path   VARCHAR(255) NOT NULL,
  file_type   ENUM('image','audio','video') NOT NULL,
  media_role  VARCHAR(20)  NOT NULL COMMENT 'cover/gallery/narration/avatar_frame/avatar_video',
  is_ai       TINYINT      NOT NULL DEFAULT 1 COMMENT '1 AI 生成，界面必须显示角标',
  ai_platform VARCHAR(60)  DEFAULT NULL,
  prompt_id   VARCHAR(40)  DEFAULT NULL,
  width       INT          DEFAULT NULL,
  height      INT          DEFAULT NULL,
  duration    VARCHAR(16)  DEFAULT NULL,
  sort_no     INT          NOT NULL DEFAULT 10,
  remark      VARCHAR(200) NOT NULL DEFAULT '',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_media_item_sort (item_id, sort_no),
  KEY idx_media_prompt (prompt_id),
  CONSTRAINT fk_media_item FOREIGN KEY (item_id) REFERENCES heritage_items (id) ON DELETE CASCADE,
  CONSTRAINT fk_media_prompt FOREIGN KEY (prompt_id) REFERENCES ai_prompts (prompt_key) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='素材登记';

-- 6. 收藏与点赞（同一张表，用 action_type 区分）
CREATE TABLE IF NOT EXISTS favorites (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  item_id     INT UNSIGNED NOT NULL,
  action_type ENUM('favorite','like') NOT NULL DEFAULT 'favorite',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_fav_user_item_type (user_id, item_id, action_type),
  KEY idx_fav_user_type (user_id, action_type),
  CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_fav_item FOREIGN KEY (item_id) REFERENCES heritage_items (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收藏与点赞';

-- 7. 评论（先审后发）
CREATE TABLE IF NOT EXISTS comments (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_id      INT UNSIGNED NOT NULL,
  user_id      INT UNSIGNED NOT NULL,
  content      VARCHAR(300) NOT NULL,
  status       TINYINT      NOT NULL DEFAULT 0 COMMENT '0 待审核 1 已通过 2 已驳回',
  audit_remark VARCHAR(200) NOT NULL DEFAULT '',
  audited_by   INT UNSIGNED DEFAULT NULL,
  audited_at   DATETIME     DEFAULT NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_comments_item_status (item_id, status, created_at),
  KEY idx_comments_status_time (status, created_at),
  KEY idx_comments_user (user_id),
  CONSTRAINT fk_comments_item FOREIGN KEY (item_id) REFERENCES heritage_items (id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论';

-- 8. 浏览记录
CREATE TABLE IF NOT EXISTS view_logs (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  item_id    INT UNSIGNED NOT NULL,
  view_date  DATE         NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_view_user_item_date (user_id, item_id, view_date),
  KEY idx_view_user_date (user_id, view_date),
  CONSTRAINT fk_view_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_view_item FOREIGN KEY (item_id) REFERENCES heritage_items (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='浏览记录';

-- 9. 操作日志
CREATE TABLE IF NOT EXISTS audit_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id    INT UNSIGNED NOT NULL,
  action      VARCHAR(40)  NOT NULL COMMENT 'item.create/item.status/comment.audit 等',
  target_type VARCHAR(20)  NOT NULL,
  target_id   VARCHAR(40)  NOT NULL,
  detail      VARCHAR(500) NOT NULL DEFAULT '',
  ip_hash     CHAR(64)     DEFAULT NULL COMMENT 'IP 加盐哈希，不存明文',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_admin_time (admin_id, created_at),
  KEY idx_audit_target (target_type, target_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员操作日志';
