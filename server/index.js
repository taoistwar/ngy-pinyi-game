import { createApp } from './app.js'
import { npcConfigured } from './npc.js'

const port = Number(process.env.PORT) || 7860
const host = process.env.HOST || '0.0.0.0'

const app = createApp()

app.listen(port, host, () => {
  console.log(`声调侦探已启动：http://${host}:${port}`)
  console.log(`AI 陪练：${npcConfigured() ? '已配置模型' : '未配置，使用本地提示'}`)
})
