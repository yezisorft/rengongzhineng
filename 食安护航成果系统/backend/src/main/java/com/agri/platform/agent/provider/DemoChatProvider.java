package com.agri.platform.agent.provider;

import cn.hutool.json.JSONUtil;
import com.agri.platform.agent.dto.*;
import com.agri.platform.config.SiliconFlowProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.*;
import org.springframework.stereotype.Component;
import java.util.*;
import java.util.regex.*;

/** 没有外部模型时，按关键词调度原有业务工具。所有写操作继续走原来的确认流程。 */
@Primary
@Profile("demo")
@Component
@RequiredArgsConstructor
public class DemoChatProvider implements ChatProvider {
    private final SiliconFlowChatProvider cloud;
    private final SiliconFlowProperties settings;

    @Override
    public ChatResponse chat(List<ChatMessage> messages, List<ToolSpec> tools, String model) {
        if (messages.get(messages.size()-1).getContent().matches(".*(融资|贷款|借贷|贷款匹配|银行).*")) {
            return answer("本机版未开放此服务。可以查询商品、订单或专家。");
        }
        if (settings.getApiKey() != null && !settings.getApiKey().isBlank()) {
            return cloud.chat(messages, tools, model);
        }
        ChatMessage last = messages.get(messages.size()-1);
        if ("tool".equals(last.getRole())) return answer(last.getContent());
        String q = last.getContent().trim();
        String tool;
        Map<String,Object> args = new LinkedHashMap<>();
        if (q.matches(".*(配料|致敏|营养|能量|标签|NRV|nrv).*")) {
            return answer("从首页打开「查看商品卡」，选择食品后即可查看配料和每份营养换算。工坊可在「工坊核对」里对照包装、复算 NRV% 并人工确认。示例只用于演示。");
        } else if (q.contains("信用") || q.contains("积分")) tool="query_credit";
        else if (q.contains("预约")) tool="reserve_expert";
        else if (q.matches(".*(提问|请教|问专家).*")) tool="ask_question";
        else if (q.contains("专家")) tool="list_experts";
        else if (q.matches(".*(新增|添加).{0,5}地址.*")) tool="add_address";
        else if (q.contains("地址") && !q.contains("下单")) tool="list_addresses";
        else if (q.contains("订单")) tool="list_my_orders";
        else {
            Matcher order = Pattern.compile("^下单商品#?([0-9]{1,8})[，, ]+([0-9]{1,3})件$").matcher(q);
            if (order.matches()) {
                tool="place_order";
                args.put("orderId", Integer.parseInt(order.group(1)));
                args.put("count", Integer.parseInt(order.group(2)));
                args.put("address","默认地址");
            } else {
                tool="search_market";
                String keyword = "";
                for (String term : List.of("定胜糕","米糕","芒果","水蜜桃","芋头","蜜柚","葡萄","地瓜粉","海棠果","土豆","蘑菇","苹果","大米")) {
                    if (q.contains(term)) { keyword = term; break; }
                }
                if (keyword.isEmpty() && q.startsWith("搜索")) keyword=q.substring(2).trim();
                if (keyword.isEmpty() && !q.matches(".*(市场|商品|行情|买什么).*")) {
                    return answer("本地助手可查询商城、专家和订单。试试“搜索芒果”“有哪些专家”或“查看配料”。买家也可以输入“下单商品#2 1件”，核对后再确认。");
                }
                args.put("keyword",keyword);
            }
        }
        if (tools.stream().noneMatch(spec -> spec.getName().equals(tool))) {
            return answer("当前角色没有此工具，请在「切换角色」中选择对应的买家或农户账号。");
        }
        ToolCall call = new ToolCall();
        call.setId(UUID.randomUUID().toString());
        call.setName(tool);
        call.setArguments(JSONUtil.toJsonStr(args));
        ChatResponse res = new ChatResponse();
        res.setToolCalls(List.of(call));
        return res;
    }

    private ChatResponse answer(String text) {
        ChatResponse res = new ChatResponse();
        res.setText(text);
        return res;
    }
}
