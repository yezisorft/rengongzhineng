import request from './request'
import {ElMessageBox, ElMessage} from 'element-plus'
export const demo = import.meta.env.MODE === 'demo'
export async function demoPay(order, reload) {
  try {
    await ElMessageBox.confirm('订单 #' + order.purchaseId + '，合计 ¥' + Number(order.totalPrice).toFixed(2) + '。本机只更新订单状态，不会扣款。','确认模拟付款',{confirmButtonText:'确认模拟付款',cancelButtonText:'返回'})
    await request.post('/demo/pay/'+order.purchaseId)
    ElMessage.success('模拟付款成功，等待农户发货')
    await reload()
  } catch(e) {
    if(e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '模拟付款未完成')
  }
}
