<template>
  <aside v-if="demo && (card || sample || owner)" class="summary">
    <div><strong>{{ card ? '工坊已核对' : sample ? '食安护航 · 教学示例' : '食安护航' }}</strong>
    <a v-if="card || sample" :href="url+'consumer'">查看完整商品卡 →</a></div>
    <template v-if="card">
      <p>每份 {{ card.pieceWeight }} g　约 {{ Math.round(card.nutrition.energyKj * card.pieceWeight / 100) }} kJ</p>
      <p>致敏提示　{{card.allergenExplicit || '请核对实物标签'}} </p>
      <p v-if="card.allergenMayContain">{{card.allergenMayContain}}</p>
    </template>
    <p v-else-if="sample">工坊尚未确认，当前可预览模拟卡片。</p>
    <a v-if="owner" :href="url+'workshop'+(sample?'&sample=1':'')">前往工坊核对包装 →</a>
  </aside>
</template>
<script setup>
import {ref,onMounted} from 'vue'
import { linkedSample } from '@/data/ichPortalData'
import request from '@/utils/request'
const props=defineProps({product:Object,owner:Boolean})
const demo=import.meta.env.MODE==='demo'
const card=ref(null), sample=linkedSample(props.product)
const url='/label/index.html?product='+props.product.productId+'&view='
onMounted(async()=>{if(demo)card.value=(await request.get('/home/card/'+props.product.productId)).data})
</script>
<style scoped>
.summary{background:#eef5ef;color:#395748;border-radius:12px;padding:15px 18px;margin-bottom:17px;line-height:1.7;font-size:14px}
.summary div{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:5px}
.summary a{font-weight:600;color:#205c41}.summary a:hover{text-decoration:underline}
</style>
