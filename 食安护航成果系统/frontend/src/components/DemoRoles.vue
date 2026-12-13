<template>
  <button v-if="demo" type="button" class="roles" @click="visible=true">{{ store.token ? '切换角色' : '角色体验' }}</button>
  <el-dialog class="choose-role" modal-class="role-shade" v-model="visible" width="min(460px,92vw)" title="选择演示角色" append-to-body align-center>
    <p class="tip">演示账号共用本机数据，交易均为模拟，不会产生真实扣款。</p>
    <button v-for="r in roles" :key="r[0]" type="button" class="role" :disabled="busy" @click="enter(r)">
      <b>{{ r[1] }}</b><span>{{ r[2] }}</span>
    </button>
  </el-dialog>
</template>
<script setup>
import {ref} from 'vue'
import {useRoute} from 'vue-router'
import {useUserStore} from '@/stores/user'
import {ElMessage} from 'element-plus'
const props=defineProps({afterLogin:Function})
const route=useRoute()
const demo=import.meta.env.MODE==='demo'
const busy=ref(false), visible=ref(false),store=useUserStore()
const roles=[
 ['farmer','农户工坊','核对标签、发布商品、发货'],
 ['buyer','买家','看商品卡、下单、确认收货'],
 ['expert','专家','处理提问与预约、发布知识'],
 ['admin','管理员','审核账号、管理平台内容']
]
async function enter([role]){
  if (busy.value) return
  busy.value=true
  try {
    const result=await store.loginUser({userName:role==='admin'?'admin':role+'01',role,password:'ShianDemo26'})
    if(result.success) {
      localStorage.removeItem('agent_session_id')
      visible.value=false
      if (props.afterLogin) await props.afterLogin()
      else if (route.name==='ProductDetail' && store.role==='buyer') location.reload()
      else location.assign(store.getDashboardPath())
    }
    else ElMessage.error(result.message)
  } finally {busy.value=false}
}
</script>
<style scoped>
.roles{padding:6px 0;border:0;background:none;font:inherit;color:inherit;letter-spacing:.1em;cursor:pointer;white-space:nowrap;background-image:linear-gradient(currentColor,currentColor);background-size:0 1px;background-position:0 100%;background-repeat:no-repeat;transition:background-size .5s var(--ease-soft),color .3s}
.roles:hover{color:var(--seal);background-size:100% 1px}
.tip{color:var(--muted);margin:0 0 14px;line-height:1.8;font-size:14px}
.role{display:grid;grid-template-columns:6.5em 1fr;align-items:baseline;gap:12px;width:100%;padding:18px 4px;border:0;border-top:1px solid var(--rule);background:none;text-align:left;font:inherit;color:var(--text);cursor:pointer;transition:background-color .3s,padding .45s var(--ease-soft)}
.role:last-child{border-bottom:1px solid var(--rule)}
.role b{font:600 17px/1.4 var(--font-serif);color:var(--ink);letter-spacing:.08em}
.role span{color:var(--muted);font-size:14px}
.role:hover:not(:disabled){background:#efeadf;padding-left:14px}
.role:disabled{cursor:progress;opacity:.6}
@media(max-width:600px){.role{grid-template-columns:1fr;gap:2px;padding:14px 4px}}
</style>
<style>
.role-shade{backdrop-filter:blur(6px);background:rgba(14,40,33,.45)}
.choose-role.el-dialog{background:var(--paper);border-radius:4px;box-shadow:0 30px 80px #03180e30;padding:clamp(22px,3vw,34px);max-height:92dvh;overflow:auto}
.choose-role .el-dialog__header{padding:0 25px 8px 0}
.choose-role .el-dialog__title{font:600 24px/1.4 var(--font-serif);color:var(--ink);letter-spacing:.1em}
.choose-role .el-dialog__headerbtn{top:16px;right:16px}
</style>
