package com.agri.platform.label;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.ObjectReader;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;

@Service
@Profile("demo")
public class LabelCardService {
    public record PublishedCard(int id, String title) {}
    public record Revision(int version, LocalDateTime confirmedAt, String ruleVersion, JsonNode card) {}
    private record Product(String title, String owner) {}
    private static final String PUBLISHED = """
            SELECT c.product_id, c.payload, p.title
              FROM tb_label_card c
              JOIN tb_product p ON p.order_id=c.product_id AND p.type='goods'
              JOIN tb_user u ON u.user_name=c.confirmed_by AND u.role='farmer' AND u.status=1
                            AND p.own_name=COALESCE(u.real_name, u.user_name)
            """;

    private final JdbcTemplate db;
    private final ObjectReader reader;

    public LabelCardService(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.reader = json.reader().with(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS,
                DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY, DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    }

    public List<PublishedCard> publishedCards() {
        return db.query(PUBLISHED + " ORDER BY c.updated_at DESC, c.product_id",
                (rs, row) -> matchesTitle(rs.getString("payload"), rs.getString("title")) == null
                        ? null : new PublishedCard(rs.getInt("product_id"), rs.getString("title")))
                .stream().filter(Objects::nonNull).toList();
    }

    public JsonNode card(int id) {
        return db.query(PUBLISHED + " WHERE c.product_id=?", rs ->
                rs.next() ? matchesTitle(rs.getString("payload"), rs.getString("title")) : null, id);
    }

    private JsonNode matchesTitle(String payload, String title) {
        JsonNode value = read(payload);
        return title.equals(value.path("foodName").textValue()) ? value : null;
    }

    /** 预审与发布共用检查规则，预审不写库，也不能代替发布时的再次核验。 */
    @Transactional(readOnly = true)
    public JsonNode review(int productId, String actor, String input) {
        String title = requireOwner(productId, actor, false);
        return LabelReviewRules.review(parse(input), title).get("review");
    }

    @Transactional
    public void publish(int productId, String actor, String input) {
        // 同一商品先锁商品行，再读取当前卡并分配版本号，包括首次发布。
        String title = requireOwner(productId, actor, true);
        ObjectNode request = parse(input);
        if (!request.path("humanConfirmed").booleanValue()) {
            throw new IllegalArgumentException("请人工核对并确认后再发布");
        }
        ObjectNode card = LabelReviewRules.review(request, title);
        int version = db.queryForObject("""
                SELECT COALESCE(MAX(version_no), 0) + 1 FROM tb_label_card_revision WHERE product_id=?
                """, Integer.class, productId);
        LocalDateTime now = LocalDateTime.now().truncatedTo(ChronoUnit.MILLIS);
        card.put("humanConfirmed", true).put("confirmedAt", now.toString()).put("version", version);
        String payload = card.toString();

        int updated = db.update("""
                UPDATE tb_label_card SET payload=?, updated_at=? WHERE product_id=? AND confirmed_by=?
                """, payload, now, productId, actor);
        if (updated == 0) {
            db.update("INSERT INTO tb_label_card(product_id, payload, confirmed_by, updated_at) VALUES(?,?,?,?)",
                    productId, payload, actor, now);
        }
        db.update("""
                INSERT INTO tb_label_card_revision(product_id, version_no, confirmed_by, confirmed_at, rule_version, payload)
                VALUES(?,?,?,?,?,?)
                """, productId, version, actor, now, card.at("/review/ruleVersion").textValue(), payload);
    }

    @Transactional(readOnly = true)
    public List<Revision> history(int productId, String actor) {
        requireOwner(productId, actor, false);
        return db.query("""
                SELECT version_no, confirmed_at, rule_version, payload FROM tb_label_card_revision
                 WHERE product_id=? AND confirmed_by=? ORDER BY version_no DESC LIMIT 20
                """, (rs, row) -> new Revision(rs.getInt("version_no"),
                rs.getTimestamp("confirmed_at").toLocalDateTime(), rs.getString("rule_version"),
                read(rs.getString("payload"))), productId, actor);
    }

    private String requireOwner(int productId, String actor, boolean lock) {
        List<Product> items = db.query("SELECT title, own_name FROM tb_product WHERE order_id=? AND type='goods'"
                        + (lock ? " FOR UPDATE" : ""),
                (rs, row) -> new Product(rs.getString("title"), rs.getString("own_name")), productId);
        if (items.isEmpty() || items.get(0).owner().isBlank()) throw denied();
        Product item = items.get(0);
        // 旧商品只存实名，不能按同名任意匹配。已有确认记录还必须匹配原账号。
        Integer active = db.queryForObject("""
                SELECT COUNT(*) FROM tb_user u WHERE u.user_name=? AND u.status=1 AND u.role='farmer'
                  AND COALESCE(u.real_name,u.user_name)=?
                  AND NOT EXISTS (SELECT 1 FROM tb_user other_user
                                   WHERE COALESCE(other_user.real_name,other_user.user_name)=?
                                     AND other_user.user_name<>u.user_name)
                  AND NOT EXISTS (SELECT 1 FROM tb_label_card c WHERE c.product_id=? AND c.confirmed_by<>u.user_name)
                """, Integer.class, actor, item.owner(), item.owner(), productId);
        if (active == null || active != 1) throw denied();
        return item.title();
    }

    private static SecurityException denied() {
        return new SecurityException("请使用该商品唯一所属的已启用工坊账号");
    }

    private ObjectNode parse(String value) {
        if (value == null || value.length() > 20_000) throw new IllegalArgumentException("商品卡内容为空或过长");
        try {
            if (reader.readTree(value) instanceof ObjectNode node) return node;
        } catch (JsonProcessingException ignored) {
            // 统一返回简明的字段错误，不将请求原文写入响应。
        }
        throw new IllegalArgumentException("商品卡需为有效的 JSON 对象");
    }

    private JsonNode read(String value) {
        try {
            return reader.readTree(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("已保存的商品卡数据异常", e);
        }
    }
}
