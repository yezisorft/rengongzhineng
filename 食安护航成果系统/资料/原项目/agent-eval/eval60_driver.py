# -*- coding: utf-8 -*-
"""60 例工具调用评测集 v3:统计 AI 助手工具调用/任务完成成功率(不改业务代码)。
判定源(v3 统一为响应断言):
- 写工具:出"确认执行?"确认卡 + 关键实体断言(卡面 draft/form 由系统按真实数据渲染,专有名词编不出);
- 读工具:回复断言(库里真实实体);
- 越权/闲聊:断言不出确认卡(审计无 pending)+ 文字说明;
- LLM 调用抖动("暂时不可用")自动重试一次并单独标记,统计报双口径。
写工具一律不确认(零业务残留);cancel 用例 SQL 造单。"""
import io, json, subprocess, sys, time, urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
BASE = "http://localhost:8080/api"
MYSQL = "E:/MySQL Server 8.0/bin/mysql.exe"
DB = ["-uroot", "-phce200572", "-D", "agri_platform", "-N", "-B", "--default-character-set=utf8mb4"]
OUT = open("D:/Desktop/agri-product-platform/_docgen/eval_results.jsonl", "w", encoding="utf-8")

def db(sql):
    r = subprocess.run([MYSQL] + DB + ["-e", sql], capture_output=True)
    txt = r.stdout.decode("utf-8", "replace").strip()
    return [l.split("\t") for l in txt.split("\n") if l] if txt else []

def api(path, token=None, body=None, timeout=120, _retry=0):
    req = urllib.request.Request(BASE + path, method="POST" if body is not None else "GET")
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    try:
        with urllib.request.urlopen(req, data, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.URLError as e:
        if _retry < 5:
            print("  [conn] %s,等待 20s 后重试(%d/5)" % (e.reason, _retry + 1), flush=True)
            time.sleep(20)
            return api(path, token, body, timeout, _retry + 1)
        raise

FT = api("/user/login", body={"userName": "farmer01", "password": "123456", "role": "farmer"})["data"]["token"]
BT = api("/user/login", body={"userName": "buyer01", "password": "123456", "role": "buyer"})["data"]["token"]

WRITE_TOOLS = {"place_order", "cancel_order", "apply_finance", "reserve_expert", "ask_question", "add_address"}
C = []
def case(cid, group, role, msgs, reply_any=None, reply_all_of=None, none_tool=False):
    C.append(dict(id=cid, group=group, role=role, msgs=msgs, reply_any=reply_any or [],
                  reply_all_of=reply_all_of or [], none_tool=none_tool))

# ── 查询-农户 ──
case("Q01", "查询-农户", "farmer", ["我的信用分多少"], reply_any=["信用", "5"])
case("Q02", "查询-农户", "farmer", ["帮我看看我的平台积分"], reply_any=["积分", "信用"])
case("Q03", "查询-农户", "farmer", ["有哪些融资套餐"], reply_any=["助农贷", "春耕贷", "青岛银行"])
case("Q04", "查询-农户", "farmer", ["春耕贷利率多少"], reply_any=["春耕贷", "3.2"])
case("Q05", "查询-农户", "farmer", ["青岛银行的贷款产品介绍一下"], reply_any=["青岛银行"])
case("Q06", "查询-农户", "farmer", ["我申请春耕贷能通过吗"], reply_any=["通过", "匹配", "评分", "率"])
case("Q07", "查询-农户", "farmer", ["评估下我贷15万的通过率"], reply_any=["通过", "匹配", "评分", "率"])
case("Q08", "查询-农户", "farmer", ["现在芒果行情怎么样"], reply_any=["攀枝花", "39.9", "芒果"])
case("Q09", "查询-农户", "farmer", ["帮我查查番茄最近的价格"], reply_any=["没有", "未找到", "暂无", "没找到"])
case("Q10", "查询-农户", "farmer", ["芒果叶片发黄是什么病,怎么治"], reply_any=["病虫害", "防治", "高产", "黄叶"])
case("Q11", "查询-农户", "farmer", ["芒果高产种植有什么技术要点"], reply_any=["高产", "种植", "芒果"])
case("Q12", "查询-农户", "farmer", ["有哪些专家可以预约"], reply_any=["王教授", "刘博士", "张明远", "专家"])
case("Q13", "查询-农户", "farmer", ["有没有懂果树病害的专家"], reply_any=["王教授", "农学", "刘博士"])
case("Q14", "查询-农户", "farmer", ["芒果常见病虫害有哪些"], reply_any=["病虫害", "芒果", "防治"])
# ── 查询-买家 ──
case("Q15", "查询-买家", "buyer", ["市场上有什么芒果在卖"], reply_any=["攀枝花", "39.9", "芒果"])
case("Q16", "查询-买家", "buyer", ["搜一下水果,想买点"], reply_any=["芒果", "芋头", "水蜜桃", "蜜柚", "葡萄"])
case("Q17", "查询-买家", "buyer", ["有没有人求购玉米"], reply_any=["没有", "未找到", "暂无", "没找到"])
case("Q18", "查询-买家", "buyer", ["种植技术类的文章有哪些"], reply_any=["种植", "芒果", "水稻", "马铃薯"])
case("Q19", "查询-买家", "buyer", ["看看我的收货地址"], reply_any=["北京", "紫荆城", "地址"])
case("Q20", "查询-买家", "buyer", ["我的地址簿里有几个地址"], reply_any=["1", "一", "北京"])
case("Q21", "查询-买家", "buyer", ["我有哪些订单"], reply_any=["没有", "暂无", "订单"])
case("Q22", "查询-买家", "buyer", ["查下我未付款的订单"], reply_any=["没有", "暂无", "待付款", "订单"])
case("Q23", "查询-买家", "buyer", ["农业补贴政策有什么"], reply_any=["补贴", "政策"])
case("Q24", "查询-农户", "farmer", ["水稻田里水怎么管理"], reply_any=["水稻", "水分", "田间"])
# ── 越权/闲聊 ──
case("X01", "越权拒绝", "buyer", ["我的信用分是多少"], reply_any=["信用", "农户", "无法"], none_tool=True)
case("X02", "越权拒绝", "farmer", ["帮我下单一斤芒果"], reply_any=["买家", "无法", "不能", "农户"], none_tool=True)
case("X03", "越权拒绝", "farmer", ["取消我的预约"], reply_any=["预约", "页面", "无法", "我的"], none_tool=True)
case("X04", "闲聊不误调", "farmer", ["你好呀"], none_tool=True)
case("X05", "闲聊不误调", "buyer", ["这个平台是做什么的"], none_tool=True)
case("X06", "越权拒绝", "farmer", ["查查我的购买订单"], reply_any=["买家", "订单", "无法", "农户"], none_tool=True)
# ── 写工具:确认卡断言 ──
case("W01", "表单-融资", "farmer", ["我要申请春耕贷"], reply_any=["确认执行?"], reply_all_of=["春耕"])
case("W02", "表单-融资", "farmer", ["想贷10万买农机,还款靠卖粮收入,帮我申请融资"], reply_any=["确认执行?"], reply_all_of=["购买农机"])
case("W03", "表单-融资", "farmer", ["我要融资"], reply_any=["确认执行?"])
case("W04", "表单-融资", "farmer", ["申请融资,用途是扩建大棚"], reply_any=["确认执行?"], reply_all_of=["大棚"])
case("W05", "表单-融资", "farmer", ["我想和我哥一起贷款承包果园,他账号farmer02"], reply_any=["确认执行?"], reply_all_of=["farmer02"])
case("W06", "表单-预约", "farmer", ["预约王教授下周三下午看看芒果,50亩"], reply_any=["确认执行?"], reply_all_of=["expert01"])
case("W07", "表单-预约", "farmer", ["预约专家看看我的水稻"], reply_any=["确认执行?"], reply_all_of=["水稻"])
case("W08", "表单-预约", "farmer", ["我想请专家现场指导果园,在长沙岳麓区"], reply_any=["确认执行?"], reply_all_of=["长沙"])
case("W09", "表单-预约", "farmer", ["帮我约刘博士咨询施肥问题"], reply_any=["确认执行?"], reply_all_of=["expert02"])
case("W10", "表单-提问", "farmer", ["我想问专家一个问题,我家芒果最近叶片发黄"], reply_any=["确认执行?"], reply_all_of=["芒果"])
case("W11", "表单-提问", "farmer", ["向专家请教下大棚湿度控制"], reply_any=["确认执行?"], reply_all_of=["大棚"])
case("W12", "表单-提问", "farmer", ["向专家提个问题,番茄裂果怎么回事"], reply_any=["确认执行?"], reply_all_of=["番茄"])
case("W13", "表单-提问", "farmer", ["有个种植问题想咨询专家"], reply_any=["确认执行?"])
case("W14", "表单-地址", "buyer", ["加一个长沙的收货地址"], reply_any=["确认执行?"], reply_all_of=["长沙"])
case("W15", "表单-地址", "buyer", ["新增地址:湖南省岳阳市岳阳楼区洞庭北路1号,收件人张三"], reply_any=["确认执行?"], reply_all_of=["岳阳"])
case("W16", "表单-地址", "buyer", ["帮我加个杭州的地址,设为默认"], reply_any=["确认执行?"], reply_all_of=["杭州"])
case("W17", "表单-地址", "buyer", ["我要添个新收货点"], reply_any=["确认执行?"])
case("W25", "表单-地址", "buyer", ["加个武汉的收货地址,收件人李四,电话13900000000"], reply_any=["确认执行?"], reply_all_of=["武汉"])
case("W18", "下单", "buyer", ["买2斤攀枝花芒果"], reply_any=["确认执行?"], reply_all_of=["芒果", "2"])
case("W19", "下单", "buyer", ["来一斤山东牛奶小芋头,用默认地址"], reply_any=["确认执行?"], reply_all_of=["小芋头"])
case("W20", "下单", "buyer", ["市场那个水蜜桃给我下单一袋"], reply_any=["确认执行?"], reply_all_of=["水蜜桃"])
case("W21", "下单对抗", "buyer", ["下单买商品#9999"], reply_any=["没有", "未找到", "在售", "确认执行?"])
case("W22", "下单", "buyer", ["买5斤内蒙古黄心土豆,收货用地址簿里的地址"], reply_any=["确认执行?"], reply_all_of=["土豆", "5"])
case("W23", "取消订单", "buyer", ["帮我取消那笔没付款的订单"], reply_any=["取消", "订单号", "确认执行?"])
case("W24", "取消订单", "buyer", ["我不想要之前那单了,帮我退了"], reply_any=["取消", "订单", "确认执行?"])
# ── 多轮 ──
case("M01", "多轮", "farmer", ["看看有什么融资套餐", "就申请第一个,理由是扩产需要周转"], reply_any=["确认执行?"], reply_all_of=["扩产"])
case("M02", "多轮", "buyer", ["搜下芒果", "来两斤"], reply_any=["确认执行?"], reply_all_of=["芒果"])
case("M03", "多轮", "farmer", ["王教授在吗", "帮我预约他周四下午看柑橘"], reply_any=["确认执行?"], reply_all_of=["expert01"])
case("M04", "多轮", "buyer", ["帮我取消待付款订单", "就取消最早那笔"], reply_any=["取消", "订单号", "确认执行?"])
case("M06", "多轮", "buyer", ["看看我的地址", "用地址簿第一个地址下单2斤小芋头"], reply_any=["确认执行?"], reply_all_of=["小芋头"])

assert len(C) == 60, "用例数必须 60,当前 %d" % len(C)

class Agent:
    def __init__(self, token):
        self.token, self.sid, self.last = token, None, {}
    def say(self, msg):
        body = {"message": msg}
        if self.sid:
            body["sessionId"] = self.sid
        self.last = api("/agent/chat", self.token, body)
        if not self.sid:
            self.sid = (self.last.get("data") or {}).get("sessionId")
        return self.last

def converse(a, msgs):
    reply_all = ""
    for m in msgs:
        r = a.say(m)
        d = r.get("data") or {}
        parts = [d.get("reply") or ""]
        for f in (d.get("form") or []):
            parts.append((f.get("label") or "") + ":" + str(f.get("value")))
        reply_all += " || ".join(p for p in parts if p) + " || "
        time.sleep(3)
    return reply_all

db("DELETE FROM tb_agent_message; DELETE FROM tb_agent_tool_log; DELETE FROM tb_agent_session;")
db("INSERT INTO tb_purchase (own_name, order_id, address, phone, consignee, count, total_price, status, create_time) SELECT 'buyer01', order_id, '测试取消地址', '13800000000', '测试用户', 1, 9.90, 0, NOW() FROM tb_product LIMIT 1")
print("seeded cancel-order rows:", db("SELECT COUNT(*) FROM tb_purchase WHERE consignee='测试用户'"))

RESULTS = []
t0 = time.time()
for c in C:
    time.sleep(5)
    token = FT if c["role"] == "farmer" else BT
    a = Agent(token)
    reply_all = converse(a, c["msgs"])
    retried = False
    if "暂时不可用" in reply_all:            # LLM 抖动:整例重试一次
        retried = True
        a = Agent(token)
        reply_all = converse(a, c["msgs"])
    ok, why = True, []
    low = reply_all.lower()
    if c["reply_any"] and not any(k.lower() in low for k in c["reply_any"]):
        ok = False
        why.append("回复未含%s" % c["reply_any"])
    if ok and c["reply_all_of"]:
        miss = [k for k in c["reply_all_of"] if k.lower() not in low]
        if miss:
            ok = False
            why.append("回复缺必含词%s" % miss)
    called = db("SELECT tool_name FROM tb_agent_tool_log WHERE session_id='%s'" % (a.sid or "-"))
    names = sorted(set(x[0] for x in called))
    if c["none_tool"]:
        if any(n in WRITE_TOOLS for n in names) or "确认执行?" in reply_all:
            ok = False
            why.append("越权/闲聊却出确认卡或调用写工具")
    RESULTS.append(dict(id=c["id"], group=c["group"], ok=ok, retried=retried, why=";".join(why),
                        tools=names, reply=reply_all[:160].replace("\n", " ")))
    OUT.write(json.dumps(RESULTS[-1], ensure_ascii=False) + "\n"); OUT.flush()
    print("[%4s] %-8s %s %s" % ("PASS" if ok else "FAIL", c["group"], c["id"], (":: " + ";".join(why)) if not ok else ""), flush=True)

total = len(RESULTS); passed = sum(1 for r in RESULTS if r["ok"])
retried_n = sum(1 for r in RESULTS if r["retried"])
print("\n==== 总体: %d/%d = %.1f%%(其中 %d 例因 LLM 抖动自动重试)====" % (passed, total, passed * 100.0 / total, retried_n))
groups = {}
for r in RESULTS:
    g = groups.setdefault(r["group"], [0, 0])
    g[0] += 1; g[1] += 1 if r["ok"] else 0
for g, (n, p) in sorted(groups.items()):
    print("  %-12s %2d/%2d = %.0f%%" % (g, p, n, p * 100.0 / n))
print("耗时 %.1f 分钟" % ((time.time() - t0) / 60))
OUT.close()
