package com.agri.platform.controller;

import com.agri.platform.common.Result;
import com.agri.platform.entity.Purchase;
import com.agri.platform.service.OrderService;
import com.agri.platform.util.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("demo")
@RequiredArgsConstructor
public class DemoController {
    private final JwtUtil tokens;
    private final OrderService orders;

    @PostMapping("/demo/pay/{id}")
    @Transactional
    public Result<String> simulate(@RequestHeader("Authorization") String bearer, @PathVariable Integer id) {
        String buyer = tokens.getUsernameFromToken(bearer.substring(7));
        Purchase order = orders.getOrderDetail(id, buyer);
        if (!Integer.valueOf(1).equals(order.getPurchaseStatus())) return Result.error("该订单当前无需付款");
        orders.markOrderPaid(id);
        return Result.success("已模拟付款，未扣款");
    }
}
