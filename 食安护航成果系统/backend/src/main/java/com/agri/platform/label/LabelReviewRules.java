package com.agri.platform.label;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;

/** 普通非豁免预包装糕点每 100 g 教学预审，不能代替检测或认定合规。 */
final class LabelReviewRules {
    private record Nutrient(String value, String percent, String label, int base) {}
    private static final List<Nutrient> COMMON = List.of(
            new Nutrient("energyKj", "energyNrv", "能量", 8400),
            new Nutrient("proteinG", "proteinNrv", "蛋白质", 60),
            new Nutrient("fatG", "fatNrv", "脂肪", 60),
            new Nutrient("carbG", "carbNrv", "碳水化合物", 300),
            new Nutrient("sodiumMg", "sodiumNrv", "钠", 2000));
    private static final Nutrient SATURATED_FAT =
            new Nutrient("saturatedFatG", "saturatedFatNrv", "饱和脂肪", 20);

    private LabelReviewRules() {}

    /** 仅允许公开卡字段。客户端提供的身份、版本、时间戳和额外数据不进入快照。 */
    static ObjectNode review(ObjectNode input, String productTitle) {
        // 旧客户端没有 standardVersion，原先的 plan2025Note 只控制提醒文案。
        String standard = input.has("standardVersion") ? input.get("standardVersion").textValue() : "2011";
        if (!"2011".equals(standard) && !"2025".equals(standard)) {
            throw new IllegalArgumentException("请选择 2011 或 2025 教学预审版本");
        }
        if (!input.path("missingPage").isBoolean() || input.path("missingPage").booleanValue()) {
            throw new IllegalArgumentException("请补齐包装版面并确认照片没有缺页");
        }
        if (!productTitle.equals(input.path("foodName").textValue())) {
            throw new IllegalArgumentException("食品名称与商城商品名称不一致");
        }
        ObjectNode card = input.objectNode().put("standardVersion", standard);
        for (String field : List.of("foodName", "ingredients", "netWeight", "producerInfo",
                "shelfLife", "storage", "standardCode", "scCode", "dateMode")) {
            String value = input.path(field).textValue();
            if (value == null || value.isBlank()) throw new IllegalArgumentException("请补齐食品标签基础信息");
            card.put(field, value);
        }
        if (!card.get("scCode").textValue().matches("(?i)SC[0-9]{14}")) {
            throw new IllegalArgumentException("请核对 SC 编号格式");
        }
        for (String field : List.of("id", "workshopName", "dateGuideText", "allergenExplicit",
                "allergenMayContain", "craftIntro", "sourceLabel")) {
            JsonNode value = input.path(field);
            if (!value.isMissingNode() && !value.isTextual()) throw new IllegalArgumentException("标签字段格式不正确");
            card.put(field, value.asText(""));
        }
        card.put("isSample", input.path("isSample").booleanValue());
        card.put("plan2025Note", input.path("plan2025Note").booleanValue());
        card.put("missingPage", false);

        ObjectNode report = card.putObject("review").put("ruleVersion", "demo-" + standard + "-v1");
        var warnings = report.putArray("warnings");
        switch (card.get("dateMode").textValue()) {
            case "see_pack" -> {
                if (card.get("dateGuideText").textValue().isBlank()) {
                    throw new IllegalArgumentException("请明确生产日期的标示位置");
                }
                warnings.add("请人工目检实际喷码与日期");
            }
            case "printed" -> { /* 日期直接印在包装上 */ }
            default -> throw new IllegalArgumentException("请核对生产日期标示方式");
        }

        BigDecimal weight = number(input.path("pieceWeight"), "每份参考重量");
        if (weight.signum() == 0) throw new IllegalArgumentException("平台换算要求每份参考重量大于 0 g");
        card.put("pieceWeight", weight);
        JsonNode source = input.path("nutrition");
        ObjectNode nutrition = card.putObject("nutrition");
        ObjectNode checks = report.putObject("nutrients");
        for (Nutrient nutrient : COMMON) {
            checkNrv(source, nutrition, checks, weight, nutrient);
        }
        if ("2025".equals(standard)) {
            confirmLayout(input, card);
            checkNrv(source, nutrition, checks, weight, SATURATED_FAT);
            // GB 28050—2025 附录 A 未定义糖的 NRV。只换算克数，不生成百分比。
            if (source.has("sugarNrv") || source.has("sugarNrvLabel")) {
                throw new IllegalArgumentException("糖没有 NRV 基准，仅填写糖含量（g）");
            }
            BigDecimal sugar = number(source.path("sugarG"), "糖");
            nutrition.put("sugarG", sugar);
            checks.putObject("sugarG").put("perServing", perServing(sugar, weight, "糖"));
            checkSubtotals(nutrition, warnings);
        }
        BigDecimal energy = nutrition.get("energyKj").decimalValue();
        BigDecimal estimate = nutrition.get("proteinG").decimalValue().add(nutrition.get("carbG").decimalValue())
                .multiply(BigDecimal.valueOf(17)).add(nutrition.get("fatG").decimalValue().multiply(BigDecimal.valueOf(37)));
        report.put("estimatedEnergyKj", estimate);
        if (estimate.subtract(energy).abs().compareTo(energy.multiply(new BigDecimal("0.15"))) > 0) {
            warnings.add("能量与宏量营养素估算偏差较大，请核对检测资料");
        }
        return card;
    }

    private static void checkNrv(JsonNode source, ObjectNode nutrition, ObjectNode checks,
                                 BigDecimal weight, Nutrient nutrient) {
        BigDecimal value = number(source.path(nutrient.value()), nutrient.label());
        BigDecimal shown = number(source.path(nutrient.percent()), nutrient.label() + " NRV%");
        BigDecimal base = BigDecimal.valueOf(nutrient.base());
        BigDecimal numerator = value.movePointRight(2);
        BigDecimal rounded = numerator.divide(base, 0, RoundingMode.HALF_UP);
        // 沿用页面对 (0, 1)% 区间的 0%/1% 写法兼容，恰好 1% 时不适用。
        boolean tiny = numerator.signum() > 0 && numerator.compareTo(base) < 0
                && (shown.signum() == 0 || shown.compareTo(BigDecimal.ONE) == 0);
        if (!tiny && shown.compareTo(rounded) != 0) {
            throw new IllegalArgumentException(nutrient.label() + " NRV% 复算应为 " + rounded + "%，请核对");
        }
        nutrition.put(nutrient.value(), value);
        nutrition.put(nutrient.percent(), shown);
        // 每份 NRV% 从未经展示修约的每份含量计算。
        BigDecimal amount = perServing(value, weight, nutrient.label());
        checks.putObject(nutrient.value())
                .put("base", nutrient.base()).put("nrvPer100g", rounded)
                .put("perServing", amount)
                .put("nrvPerServing", amount.movePointRight(2).divide(base, 0, RoundingMode.HALF_UP));
    }

    private static BigDecimal perServing(BigDecimal value, BigDecimal weight, String label) {
        BigDecimal product = value.multiply(weight);
        BigDecimal amount = product.movePointLeft(2);
        if (!Double.isFinite(product.doubleValue()) || (amount.signum() != 0 && amount.doubleValue() == 0)) {
            throw new IllegalArgumentException(label + "每份换算超出可显示范围");
        }
        return amount;
    }

    private static void confirmLayout(ObjectNode input, ObjectNode card) {
        // ISO 日期仅是表单传输格式，不据此判断包装原图的日期排版。
        String date = input.path("expiryDate").textValue();
        if (date == null || !date.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}") || date.startsWith("0000")) {
            throw new IllegalArgumentException("请填写保质期到期日（年-月-日）");
        }
        try {
            LocalDate.parse(date);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("请核对保质期到期日是否为有效日期");
        }
        if (!input.path("layoutConfirmed").booleanValue()) {
            throw new IllegalArgumentException("请人工核对原图日期、致敏物质提示及儿童青少年提示语");
        }
        card.put("expiryDate", date).put("layoutConfirmed", true);
    }

    private static void checkSubtotals(ObjectNode nutrition, ArrayNode warnings) {
        if (nutrition.get("saturatedFatG").decimalValue().compareTo(nutrition.get("fatG").decimalValue()) > 0) {
            warnings.add("饱和脂肪高于脂肪总量，请人工核对");
        }
        if (nutrition.get("sugarG").decimalValue().compareTo(nutrition.get("carbG").decimalValue()) > 0) {
            warnings.add("糖高于碳水化合物总量，请人工核对");
        }
    }

    private static BigDecimal number(JsonNode node, String label) {
        // 不使用 asDouble，避免将空白、布尔值和缺失项当成 0。
        if (!node.isNumber() || !Double.isFinite(node.doubleValue())) {
            throw new IllegalArgumentException(label + "需填写有效数字");
        }
        BigDecimal value = node.decimalValue();
        if (value.signum() < 0 || (value.signum() != 0 && node.doubleValue() == 0)) {
            throw new IllegalArgumentException(label + "需为可表示的非负数");
        }
        return value;
    }
}
