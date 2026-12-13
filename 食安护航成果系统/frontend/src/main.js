import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { ElLoading, ElMessage, ElMessageBox, provideGlobalConfig } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import {
  ArrowDown, ArrowLeft, ArrowRight, Avatar, Back, Bell, Calendar, ChatDotRound,
  Close, Coin, Connection, DataAnalysis, Document, DocumentChecked, EditPen,
  Expand, Fold, Goods, Lock, Menu, Picture, QuestionFilled, Search, ShoppingBag,
  ShoppingCart, Stamp, SwitchButton, Top, User, UserFilled, Wallet
} from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'

// 导入设计系统
import '@/styles/design-tokens.css'

const app = createApp(App)

// 这些图标还会被模板或菜单直接按名称查找，局部 import 的图标随各页面打包。
const namedIcons = {
  ArrowDown, ArrowLeft, ArrowRight, Avatar, Back, Bell, Calendar, ChatDotRound,
  Close, Coin, Connection, DataAnalysis, Document, DocumentChecked, EditPen,
  Expand, Fold, Goods, Lock, Menu, Picture, QuestionFilled, Search, ShoppingBag,
  ShoppingCart, Stamp, SwitchButton, Top, User, UserFilled, Wallet
}
for (const [name, icon] of Object.entries(namedIcons)) {
  app.component(name, icon)
}

provideGlobalConfig({ locale: zhCn }, app, true)
app.use(ElLoading)
app.use(ElMessage)
app.use(ElMessageBox)
app.use(createPinia())
app.use(router)

app.mount('#app')
