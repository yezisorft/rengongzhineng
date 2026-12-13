<template>
  <aside v-if="demo && (card || sample || owner)" class="summary">
    <div><strong>{{ card ? '工坊已核对' : sample ? '教学示例' : '食安护航' }}</strong>
    <a v-if="card || sample" :href="url+'consumer'">查看完整商品卡</a></div>
    <template v-if="card">
      <p v-if="energy !== null">每份 {{ card.pieceWeight }} g　约 {{ energy }} kJ</p>
      <p>致敏提示　{{card.allergenExplicit || '请核对实物标签'}} </p>
      <p v-if="card.allergenMayContain">{{card.allergenMayContain}}</p>
    </template>
    <p v-else-if="readFailed">暂时无法读取商品卡，请稍后重试。</p>
    <p v-else-if="sample && loaded">工坊尚未确认，当前可预览模拟卡片。</p>
    <a v-if="owner" :href="url+'workshop'+(sample?'&sample=1':'')">前往工坊核对包装</a>
  </aside>
</template>
<script setup>
import {computed, ref, onMounted} from 'vue'
import { linkedSample } from '@/data/ichPortalData'
import request from '@/utils/request'
const props=defineProps({product:Object,owner:Boolean})
const demo=import.meta.env.MODE==='demo'
const loaded=ref(false), readFailed=ref(false)
const energy=computed(() => {
  const label = card.value
  const weight = Number(label?.pieceWeight)
  if (!(weight > 0 && Number.isFinite(weight))) return null
  const base = label.nutrition?.energyKj
  const amount = label.review?.nutrients?.energyKj?.perServing ??
    (base != null && String(base).trim() ? Number(base) * weight / 100 : NaN)
  return Number.isFinite(amount) && amount >= 0 ? Number(amount.toPrecision(12)) : null
})
const card=ref(null), sample=linkedSample(props.product)
const url='/label/index.html?product='+props.product.productId+'&view='
onMounted(async()=>{
  if (!demo) return
  try {
    card.value=(await request.get('/home/card/'+props.product.productId)).data
    loaded.value=true
  } catch {
    readFailed.value=true
  }
})
</script>
<style scoped>
.summary{background:#ecf1ea;color:#395748;border-radius:2px;padding:16px 18px;margin-bottom:18px;line-height:1.8;font-size:14px}
.summary div{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:5px}
.summary strong{font-family:var(--font-serif);letter-spacing:.08em}
.summary a{color:#205c41;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}.summary a:hover{color:var(--seal)}
</style>
