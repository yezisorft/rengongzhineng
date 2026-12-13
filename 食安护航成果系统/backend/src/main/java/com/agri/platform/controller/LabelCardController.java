package com.agri.platform.controller;

import com.agri.platform.common.Result;
import com.agri.platform.label.LabelCardService;
import com.agri.platform.util.JwtUtil;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@Profile("demo")
@RequiredArgsConstructor
public class LabelCardController {
    private final JwtUtil tokens;
    private final LabelCardService cards;

    @GetMapping("/home/cards")
    public Result<List<LabelCardService.PublishedCard>> publishedCards() {
        return Result.success(cards.publishedCards());
    }

    @GetMapping("/home/card/{id}")
    public Result<JsonNode> card(@PathVariable int id) {
        return Result.success(cards.card(id));
    }

    @PostMapping("/label/card/{id}/review")
    public Result<JsonNode> review(@RequestHeader("Authorization") String bearer, @PathVariable int id,
                                   @RequestBody String card) {
        return Result.success(cards.review(id, actor(bearer), card));
    }

    @PostMapping("/label/card/{id}")
    public Result<String> publish(@RequestHeader("Authorization") String bearer, @PathVariable int id,
                                  @RequestBody String card) {
        cards.publish(id, actor(bearer), card);
        return Result.success("商品卡已同步至本机商城");
    }

    @GetMapping("/label/card/{id}/history")
    public Result<List<LabelCardService.Revision>> history(@RequestHeader("Authorization") String bearer,
                                                          @PathVariable int id) {
        return Result.success(cards.history(id, actor(bearer)));
    }

    private String actor(String bearer) {
        // JwtInterceptor 已校验签名与有效期，身份始终来自令牌。
        return tokens.getUsernameFromToken(bearer.substring("Bearer ".length()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Result<Void> invalid(IllegalArgumentException problem) {
        return Result.error(400, problem.getMessage());
    }

    @ExceptionHandler(SecurityException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public Result<Void> forbidden(SecurityException problem) {
        return Result.error(403, problem.getMessage());
    }
}
