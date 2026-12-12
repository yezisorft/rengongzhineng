<template>
  <button v-if="demo" class="roles" @click="visible=true">
    <el-icon><Switch /></el-icon>{{ store.token ? '切换角色' : '角色体验' }}
  </button>
  <el-dialog class="choose-role" modal-class="role-shade" v-model="visible" width="min(500px,92vw)" title="选择演示角色" append-to-body align-center>
    <p class="tip">以下账号共用本机的演示数据。所有交易均为模拟，不会产生真实扣款。</p>
    <button v-for="r in roles" :key="r[0]" class="role" :disabled="busy" @click="enter(r)">
      <el-icon><component :is="r[3]"/></el-icon><b>{{ r[1] }}</b><span>{{ r[2] }}</span><el-icon><ArrowRight/></el-icon>
    </button>
    <div class="other" v-if="$route.path !== '/'"><a href="/">返回食安护航首页</a></div>
  </el-dialog>
</template>
<script setup>
import {ref} from 'vue'
import {useUserStore} from '@/stores/user'
import {ElMessage} from 'element-plus'
const demo=import.meta.env.MODE==='demo'
const busy=ref(false), visible=ref(false),store=useUserStore()
const roles=[
 ['farmer','农户工坊','核对标签、发布商品、发货','Shop'],
 ['buyer','买家','看商品卡、下单、确认收货','ShoppingBag'],
 ['expert','专家','处理提问与预约、发布知识','Reading'],
 ['admin','管理员','审核账号、管理平台内容','Setting']
]
async function enter([role]){
  busy.value=true
  try {
    const result=await store.loginUser({userName:role==='admin'?'admin':role+'01',role,password:'ShianDemo26'})
    if(result.success) {
      localStorage.removeItem('agent_session_id')
      location.assign(store.getDashboardPath())
    }
    else ElMessage.error(result.message)
  } finally {busy.value=false}
}
</script>
<style scoped>
.roles,.role{display:flex;align-items:center;cursor:pointer;font:inherit;color:#225641}
.roles{gap:6px;padding:9px 15px;border:1px solid #b4cbbd;border-radius:8px;background:#f7fbf7;font-size:14px;font-weight:600;white-space:nowrap}
.roles:hover,.role:hover{background:#eef6ef;border-color:#59856c}
.tip{color:#687670;margin:0 0 18px;line-height:1.7}
.role{width:100%;padding:16px 13px;text-align:left;gap:12px;border-radius:10px;border:1px solid #dfe8df;margin:9px 0;background:#fff}
.role b{min-width:68px;font-size:15px}.role span{flex:1;color:#5a685e;font-size:13px}.role i:first-child{font-size:21px}
.other{display:flex;justify-content:center;padding-top:12px;font-size:13px;color:#32624b}
@media(max-width:600px){.roles{font-size:13px;padding:8px}.roles i{display:none}.role{gap:6px;padding:12px 8px}}
</style>
<style>
.role-shade{backdrop-filter:blur(7px);background:rgba(14,43,35,.52)}
.choose-role.el-dialog{background:var(--paper);border-radius:20px;box-shadow:0 30px 90px #03180e36;padding:clamp(19px,3vw,32px);max-height:92dvh;overflow:auto}
.choose-role .el-dialog__header{padding:0 25px 10px 0}
.choose-role .el-dialog__title{font:900 25px/1.4 var(--font-serif);color:var(--ink);letter-spacing:.06em}
.choose-role .el-dialog__headerbtn{top:14px;right:14px;border-radius:50%}
.choose-role .role{transition:transform .35s var(--ease-out),background .3s;border-color:#e2e4d9;background:#fffefb}
.choose-role .role b{color:var(--ink);font:900 17px var(--font-serif)}
.choose-role .role i:first-child{display:grid;place-items:center;flex-shrink:0;border-radius:50%;width:36px;height:36px;font-size:18px;background:#edf3e8}
.choose-role .role:nth-of-type(even) i:first-child{color:#955533;background:#f8ecdf}
.choose-role .role:hover{transform:translateY(-2px);background:#f0f4ea}
.choose-role .other a:hover{text-decoration:underline}
@media(max-width:460px){.choose-role .role{display:grid;grid-template-columns:auto 1fr auto;gap:4px 13px;padding:13px}.choose-role .role i{grid-row:1/3}.choose-role .role i:last-child{grid-column:3}.choose-role .role span{grid-column:2}.choose-role .role b{font-size:16px}}
</style>
