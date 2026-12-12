package com.agri.platform.controller;

import com.agri.platform.common.Result;
import com.agri.platform.entity.*;
import com.agri.platform.mapper.*;
import com.agri.platform.service.OrderService;
import com.agri.platform.util.JwtUtil;
import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("demo")
@RequiredArgsConstructor
public class DemoController {
    private final JwtUtil tokens;
    private final OrderService orders;
    private final ProductMapper products;
    private final UserMapper users;
    private final JdbcTemplate db;
    private final ObjectMapper json;

    @PostMapping("/demo/pay/{id}")
    @Transactional
    public Result<String> simulate(@RequestHeader("Authorization") String bearer, @PathVariable Integer id) {
        String buyer = tokens.getUsernameFromToken(bearer.substring(7));
        Purchase order = orders.getOrderDetail(id, buyer);
        if (!Integer.valueOf(1).equals(order.getPurchaseStatus())) return Result.error("该订单当前无需付款");
        orders.markOrderPaid(id);
        return Result.success("已模拟付款，未扣款");
    }

    // 仅展示仍与商品名称匹配、已经确认的商品卡。教学示例独立于这个列表。
    @GetMapping("/home/cards")
    public Result<java.util.List<ObjectNode>> publishedCards() throws Exception {
        var result = new java.util.ArrayList<ObjectNode>();
        var rows = db.queryForList("SELECT c.product_id, c.payload, p.title FROM tb_label_card c "
                + "JOIN tb_product p ON p.order_id=c.product_id WHERE p.type='goods' ORDER BY c.updated_at DESC");
        for (var row : rows) {
            JsonNode card = json.readTree((String)row.get("payload"));
            String title = (String) row.get("title");
            if (card.path("foodName").asText().equals(title)) {
                result.add(json.createObjectNode().put("id", ((Number)row.get("product_id")).intValue()).put("title", title));
            }
        }
        return Result.success(result);
    }

    @GetMapping("/home/card/{id}")
    public Result<JsonNode> card(@PathVariable Integer id) throws Exception {
        var cards = db.queryForList("SELECT payload FROM tb_label_card WHERE product_id=?", String.class, id);
        JsonNode value = cards.isEmpty() ? null : json.readTree(cards.get(0));
        Product product = products.selectById(id);
        if (value != null && (product == null || !value.path("foodName").asText().equals(product.getTitle()))) value = null;
        return Result.success(value);
    }

    @PostMapping("/label/card/{id}")
    @Transactional
    public Result<String> publish(@RequestHeader("Authorization") String bearer, @PathVariable Integer id,
                                  @RequestBody JsonNode card) throws Exception {
        String name = tokens.getUsernameFromToken(bearer.substring(7));
        User farmer = users.selectById(name);
        Product item = products.selectById(id);
        if (farmer == null || !"farmer".equals(farmer.getRole()) || item == null ||
                !"goods".equals(item.getType()) || !item.getOwnName().equals(farmer.getRealName())) {
            return Result.error("请使用该商品所属的工坊账号");
        }
        if (!item.getTitle().equals(card.path("foodName").asText()) || card.path("ingredients").asText().isBlank()
                || card.toString().length() > 20000 || card.path("pieceWeight").asDouble() <= 0) {
            return Result.error("请核对商品名称、配料与每份重量");
        }
        var n = card.path("nutrition");
        String[] keys = {"energyKj","proteinG","fatG","carbG","sodiumMg"};
        String[] percent = {"energyNrv","proteinNrv","fatNrv","carbNrv","sodiumNrv"};
        int[] bases = {8400,60,60,300,2000};
        for (int i=0; i<keys.length; i++) {
            double value = n.path(keys[i]).asDouble(-1);
            double raw = value/bases[i]*100;
            double shown = n.path(percent[i]).asDouble(-1);
            boolean small = raw>0 && raw<1 && (shown==0 || shown==1);
            if (value<0 || (!small && Math.round(raw)!=shown)) {
                return Result.error("营养数据与示例参考值复算不符，请检查后重试");
            }
        }
        db.update("MERGE INTO tb_label_card(product_id, payload, confirmed_by, updated_at) KEY(product_id) VALUES(?,?,?,CURRENT_TIMESTAMP)",
                id, json.writeValueAsString(card), name);
        return Result.success("商品卡已同步至本机商城");
    }
}
