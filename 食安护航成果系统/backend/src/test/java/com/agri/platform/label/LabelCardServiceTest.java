package com.agri.platform.label;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.transaction.annotation.EnableTransactionManagement;

import javax.sql.DataSource;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringJUnitConfig(LabelCardServiceTest.Config.class)
@ActiveProfiles("demo")
class LabelCardServiceTest {
    @Configuration
    @EnableTransactionManagement
    @Import(LabelCardService.class)
    static class Config {
        @Bean DataSource dataSource() {
            return new DriverManagerDataSource("jdbc:h2:mem:label_review;MODE=MySQL;DATABASE_TO_LOWER=TRUE;"
                    + "NON_KEYWORDS=VALUE,KEY,ROLE,USER,POSITION,COUNT,STATUS,TYPE,COMMENT,PERIOD;DB_CLOSE_DELAY=-1", "sa", "");
        }
        @Bean DataSourceTransactionManager transactionManager(DataSource ds) { return new DataSourceTransactionManager(ds); }
        @Bean JdbcTemplate jdbcTemplate(DataSource ds) { return new JdbcTemplate(ds); }
        @Bean ObjectMapper mapper() { return new ObjectMapper(); }
    }

    @Autowired LabelCardService service;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper json;
    private ObjectNode card;
    private final ResourceDatabasePopulator schema = new ResourceDatabasePopulator(new ClassPathResource("sql/demo-schema.sql"));

    @BeforeEach
    void setUp() throws Exception {
        schema.setSqlScriptEncoding("UTF-8");
        schema.execute(db.getDataSource());
        for (String table : List.of("tb_label_card_revision", "tb_label_card", "tb_product", "tb_user")) {
            db.update("DELETE FROM " + table);
        }
        db.update("""
                INSERT INTO tb_user(user_name, password, real_name, role) VALUES
                ('owner','test','工坊一','farmer'),('other','test','工坊二','farmer'),('buyer','test','买家','buyer')
                """);
        db.update("INSERT INTO tb_product(order_id,title,content,type,own_name) VALUES(1,'糕点','模拟','goods','工坊一')");
        card = (ObjectNode) json.readTree("""
                {"foodName":"糕点","ingredients":"米粉","pieceWeight":50,"netWeight":"200g","producerInfo":"工坊一",
                 "shelfLife":"5天","storage":"冷藏","standardCode":"示例","scCode":"SC00000000000001",
                 "dateMode":"see_pack","dateGuideText":"见袋底","humanConfirmed":true,"missingPage":false,
                 "nutrition":{"energyKj":1380,"energyNrv":16,"proteinG":5.2,"proteinNrv":9,"fatG":3.6,
                              "fatNrv":6,"carbG":68.5,"carbNrv":23,"sodiumMg":125,"sodiumNrv":6}}
                """);
    }

    @Test
    void standardIsExplicitAndVersionedInSnapshots() {
        card.put("plan2025Note", true);
        publish();
        assertThat(service.card(1).get("standardVersion").textValue()).isEqualTo("2011");
        card.put("plan2025Note", false);
        use2025();
        var review = service.review(1, "owner", card.toString());
        assertThat(review.get("ruleVersion").textValue()).isEqualTo("demo-2025-v1");
        assertThat(review.at("/nutrients/saturatedFatG/base").intValue()).isEqualTo(20);
        assertThat(review.at("/nutrients/saturatedFatG/nrvPer100g").intValue()).isEqualTo(5);
        assertThat(review.at("/nutrients/saturatedFatG/nrvPerServing").intValue()).isEqualTo(3);
        assertThat(review.at("/nutrients/sugarG/perServing").decimalValue()).isEqualByComparingTo("2.25");
        assertThat(review.at("/nutrients/sugarG").size()).isEqualTo(1);
        publish();
        var saved = service.card(1);
        assertThat(saved.get("standardVersion").textValue()).isEqualTo("2025");
        assertThat(saved.get("expiryDate").textValue()).isEqualTo("2028-02-29");
        assertThat(saved.get("layoutConfirmed").booleanValue()).isTrue();
        assertThat(saved.at("/nutrition/saturatedFatNrv").intValue()).isEqualTo(5);
        assertThat(saved.at("/nutrition/sugarG").decimalValue()).isEqualByComparingTo("4.5");
        assertThat(saved.at("/nutrition/sugarNrv").isMissingNode()).isTrue();
        card.put("standardVersion", "2011");
        publish();
        var current = service.card(1);
        assertThat(current.has("expiryDate") || current.has("layoutConfirmed")).isFalse();
        assertThat(current.at("/nutrition/sugarG").isMissingNode()).isTrue();
        var history = service.history(1, "owner");
        assertThat(history).extracting(LabelCardService.Revision::ruleVersion)
                .containsExactly("demo-2011-v1", "demo-2025-v1", "demo-2011-v1");
        assertThat(history.get(1).card()).isEqualTo(saved);
    }

    @Test
    void rejectsUnknownStandardsIncludingNumericYear() {
        card.put("standardVersion", "2024");
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        card.put("standardVersion", 2011);
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        card.putNull("standardVersion");
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        assertThat(service.history(1, "owner")).isEmpty();
    }

    @Test
    void requiresLayoutConfirmationAndRealCalendarDateFor2025() {
        use2025();
        card.remove("layoutConfirmed");
        assertThatThrownBy(this::publish).hasMessageContaining("人工");
        card.put("layoutConfirmed", "true");
        assertThatThrownBy(this::publish).hasMessageContaining("人工");
        card.put("layoutConfirmed", false);
        assertThatThrownBy(() -> service.review(1, "owner", card.toString())).hasMessageContaining("人工");
        card.put("layoutConfirmed", true).remove("expiryDate");
        assertThatThrownBy(this::publish).hasMessageContaining("到期日");
        for (String date : List.of("2027-02-29", "2027-04-31", "2027-2-01", "0000-01-01", "2027-01-01T00:00:00")) {
            card.put("expiryDate", date);
            assertThatThrownBy(this::publish).hasMessageContaining("到期日");
        }
        assertThat(service.history(1, "owner")).isEmpty();
    }

    @Test
    void requiresBothAdditionalNutrientsButNeverAcceptsSugarNrv() {
        for (String field : List.of("saturatedFatG", "saturatedFatNrv", "sugarG")) {
            use2025().remove(field);
            assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
            use2025().put(field, -1);
            assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        }
        use2025().put("saturatedFatNrv", 4);
        assertThatThrownBy(this::publish).hasMessageContaining("5%");
        use2025().put("sugarNrv", 0);
        assertThatThrownBy(this::publish).hasMessageContaining("糖没有 NRV");
        card.withObject("/nutrition").remove("sugarNrv");
        use2025().put("saturatedFatG", 0).put("saturatedFatNrv", 0).put("sugarG", 0);
        publish();
        assertThat(service.card(1).at("/nutrition/sugarG").decimalValue()).isEqualByComparingTo("0");
    }

    @Test
    void subtotalWarningsDoNotDoubleCountEnergyOrBlockManualReview() {
        var previous = service.review(1, "owner", card.toString());
        use2025().put("saturatedFatG", 4).put("saturatedFatNrv", 20).put("sugarG", 69);
        publish();
        var review = service.card(1).get("review");
        assertThat(review.get("estimatedEnergyKj").decimalValue())
                .isEqualByComparingTo(previous.get("estimatedEnergyKj").decimalValue());
        assertThat(review.get("warnings").toString()).contains("饱和脂肪高于", "糖高于");
    }

    private ObjectNode use2025() {
        card.put("standardVersion", "2025").put("expiryDate", "2028-02-29").put("layoutConfirmed", true);
        return card.withObject("/nutrition").put("saturatedFatG", 1).put("saturatedFatNrv", 5).put("sugarG", 4.5);
    }

    @Test
    void reviewWithoutConfirmationDoesNotPublish() {
        card.remove("humanConfirmed");
        var review = service.review(1, "owner", card.toString());
        assertThat(review.at("/nutrients/energyKj/perServing").decimalValue()).isEqualByComparingTo("690");
        assertThat(review.at("/nutrients/energyKj/nrvPerServing").intValue()).isEqualTo(8);
        assertThat(service.publishedCards()).isEmpty();
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        card.put("humanConfirmed", "true");
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        card.put("humanConfirmed", true).put("missingPage", true);
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        assertThat(service.history(1, "owner")).isEmpty();
    }

    @Test
    void invalidSavesLeavePublishedSnapshotUnchanged() {
        card.put("confirmedBy", "other").put("version", 8).put("confirmedAt", "client").put("secret", "remove");
        publish();
        var saved = service.card(1);
        assertThat(saved.path("version").intValue()).isEqualTo(1);
        assertThat(saved.path("confirmedAt").textValue()).isNotEqualTo("client");
        assertThat(saved.has("secret") || saved.has("confirmedBy")).isFalse();
        card.withObject("/nutrition").put("energyNrv", 18);
        assertThatThrownBy(this::publish).hasMessageContaining("16%");
        card.withObject("/nutrition").remove("energyKj");
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        assertThat(service.card(1)).isEqualTo(saved);
        assertThat(service.history(1, "owner")).hasSize(1);
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-1", "true", "null", "\"\"", "\"NaN\"", "\"Infinity\""})
    void rejectsInvalidWeightAndMissingWeight(String input) throws Exception {
        card.set("pieceWeight", json.readTree(input));
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        card.remove("pieceWeight");
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        assertThat(service.card(1)).isNull();
    }

    @Test
    void missingFieldsAndUnclearDatesBlockPublication() {
        card.put("scCode", "SC123");
        assertThatThrownBy(this::publish).hasMessageContaining("SC");
        card.put("scCode", "SC00000000000001").put("dateGuideText", " ");
        assertThatThrownBy(this::publish).hasMessageContaining("日期");
        card.put("dateMode", "missing");
        assertThatThrownBy(this::publish).hasMessageContaining("日期");
        card.put("dateMode", "printed").put("ingredients", "");
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        card.put("ingredients", "米粉").remove("missingPage");
        assertThatThrownBy(this::publish).hasMessageContaining("缺页");
        assertThat(service.publishedCards()).isEmpty();
    }

    @Test
    void preciseDecimalsAndMinorPercentages() {
        card.put("pieceWeight", 30);
        card.withObject("/nutrition").put("energyKj", 139).put("energyNrv", 2);
        publish();
        var first = service.card(1).at("/review/nutrients/energyKj");
        assertThat(first.path("perServing").decimalValue()).isEqualByComparingTo("41.7");
        assertThat(first.path("nrvPerServing").intValue()).isZero();
        card.withObject("/nutrition").put("energyKj", 0.5).put("energyNrv", 1);
        publish();
        assertThat(service.card(1).at("/review/nutrients/energyKj/perServing").decimalValue()).isEqualByComparingTo("0.15");
        card.withObject("/nutrition").put("energyKj", 84).put("energyNrv", 0);
        assertThatThrownBy(this::publish).hasMessageContaining("1%");
        assertThat(service.history(1, "owner")).extracting(LabelCardService.Revision::version).containsExactly(2, 1);
    }

    @Test
    void deniesOtherFarmersDuplicateNamesDisabledAccountsAndChangedProduct() {
        publish();
        for (String actor : List.of("other", "buyer", "guest")) {
            assertThatThrownBy(() -> service.publish(1, actor, card.toString())).isInstanceOf(SecurityException.class);
            assertThatThrownBy(() -> service.history(1, actor)).isInstanceOf(SecurityException.class);
            assertThatThrownBy(() -> service.review(1, actor, card.toString())).isInstanceOf(SecurityException.class);
        }
        db.update("UPDATE tb_user SET real_name='工坊一' WHERE user_name='other'");
        assertThatThrownBy(() -> service.publish(1, "other", card.toString())).isInstanceOf(SecurityException.class);
        assertThatThrownBy(this::publish).isInstanceOf(SecurityException.class);
        db.update("UPDATE tb_user SET real_name='工坊二' WHERE user_name='other'");
        db.update("UPDATE tb_user SET real_name='工坊一' WHERE user_name='buyer'");
        assertThatThrownBy(this::publish).isInstanceOf(SecurityException.class);
        db.update("UPDATE tb_user SET real_name='买家' WHERE user_name='buyer'");
        db.update("UPDATE tb_user SET status=0 WHERE user_name='owner'");
        assertThatThrownBy(this::publish).isInstanceOf(SecurityException.class);
        assertThat(service.card(1)).isNull();
        db.update("UPDATE tb_user SET status=1 WHERE user_name='owner'");
        db.update("UPDATE tb_product SET title='改名' WHERE order_id=1");
        assertThatThrownBy(this::publish).isInstanceOf(IllegalArgumentException.class);
        assertThat(service.card(1)).isNull();
        assertThat(service.publishedCards()).isEmpty();
        db.update("UPDATE tb_product SET title='糕点',own_name='工坊二' WHERE order_id=1");
        assertThatThrownBy(() -> service.history(1, "other")).isInstanceOf(SecurityException.class);
        assertThat(service.card(1)).isNull();
    }

    @Test
    void failedAuditWriteRollsBackCurrentCard() {
        publish();
        db.execute("ALTER TABLE tb_label_card_revision ADD CONSTRAINT test_rollback CHECK(version_no < 2)");
        try {
            card.put("pieceWeight", 20);
            assertThatThrownBy(this::publish).isInstanceOf(DataAccessException.class);
            assertThat(service.card(1).path("pieceWeight").intValue()).isEqualTo(50);
            assertThat(service.history(1, "owner")).hasSize(1);
        } finally {
            db.execute("ALTER TABLE tb_label_card_revision DROP CONSTRAINT test_rollback");
        }
    }

    @Test
    void concurrentFirstPublishesSerializePerProduct() throws Exception {
        var executor = Executors.newFixedThreadPool(2);
        try {
            var latch = new CountDownLatch(1);
            var a = executor.submit(() -> { latch.await(); publish(); return true; });
            var b = executor.submit(() -> { latch.await(); publish(); return true; });
            latch.countDown();
            assertThat(a.get(5, TimeUnit.SECONDS) && b.get(5, TimeUnit.SECONDS)).isTrue();
        } finally {
            executor.shutdownNow();
        }
        assertThat(service.history(1, "owner")).extracting(LabelCardService.Revision::version).containsExactly(2, 1);
        assertThat(service.publishedCards()).containsExactly(new LabelCardService.PublishedCard(1, "糕点"));
    }

    @Test
    void existingCardsAreMigratedOnlyOnce() {
        db.update("INSERT INTO tb_label_card(product_id, payload, confirmed_by) VALUES(1,?,'owner')", card.toString());
        schema.execute(db.getDataSource());
        schema.execute(db.getDataSource());
        publish();
        assertThat(service.history(1, "owner")).extracting(LabelCardService.Revision::ruleVersion)
                .containsExactly("demo-2011-v1", "legacy");
    }

    private void publish() {
        service.publish(1, "owner", card.toString());
    }
}
