import type { CaseId } from './cases'

export type Suspect = {
  name: string
  look: string
  emoji: string
}

export type CaseStory = {
  emoji: string
  reporter: string
  reporterLine: string
  brief: string
  opening: string
  suspects: Suspect[]
  culprit: number
  clues: string[]
  solved: string
  perfect: string
  failed: string
}

export const CASE_STORIES: Record<CaseId, CaseStory> = {
  case1: {
    emoji: '🎩',
    reporter: '声音幼儿园 · 王园长',
    reporterLine: '园长办公室的六顶声调帽子，一夜之间全不见了！',
    brief:
      'a、o、e、i、u、ü 各有一顶属于自己的声调帽子。帽子丢了，小朋友读声调全都平了。请侦探在案发现场留下线索，找回来。',
    opening: '现场只有一排空空的衣帽架，和一小串毛茸茸的脚印。',
    suspects: [
      { name: '花猫花花', look: '爱把东西塞进耳朵里', emoji: '🐱' },
      { name: '白兔跳跳', look: '走路一蹦就是一整天', emoji: '🐰' },
      { name: '猫头鹰咕咕', look: '只在夜里值班', emoji: '🦉' }
    ],
    culprit: 0,
    clues: [
      '衣帽架上留着一根花花的花色毛。',
      '脚印软软的，是猫爪不是兔掌。',
      '花园沙地里压出一条小尾巴痕。',
      '花花耳朵上正戴着那顶 ā 的平帽子。'
    ],
    solved: '花花把帽子当成小窝，一顶一顶套在耳朵上试睡觉。六顶帽子全部收回，声调又回来了。',
    perfect: '你一次就找齐六顶帽子！王园长把「单韵母之耳」别在你的侦探徽章上。',
    failed: '帽子还在找。别急，先跟着线索再听一遍，下次一定能听见。'
  },

  case2: {
    emoji: '🧱',
    reporter: '声母工程队 · 包工头 b',
    reporterLine: '砌声调城墙的八块声母砖，被人偷偷搬走了！',
    brief:
      'b、p、m、f、d、t、n、l 是城墙最底下的八块砖。砖一少，城墙说话就漏风。侦探要靠耳朵把搬砖的家伙找出来。',
    opening: '城墙缺了八个口，地上拖着一条长长的泥痕。',
    suspects: [
      { name: '小猴蹦蹦', look: '力气大，爱搬东西', emoji: '🐵' },
      { name: '河马阿宽', look: '一张嘴就什么都忘了', emoji: '🦛' },
      { name: '松鼠吱吱', look: '喜欢把东西埋起来', emoji: '🐿️' }
    ],
    culprit: 0,
    clues: [
      '泥痕旁掉落一颗蹦蹦的香蕉皮。',
      '砖上有小手的五指印，不是蹄印。',
      '城墙后面荡着一根绑过的藤蔓。',
      '蹦蹦正坐在 p 砖上啃早餐。'
    ],
    solved: '蹦蹦想用砖块搭一座更大的树屋。八块砖归还，城墙重新开口说话，包工头 b 请吃了香蕉。',
    perfect: '八题全中！工程队把「第一块砖」的荣誉刻在你名字旁边。',
    failed: '还有砖没找回来。听清 b 和 p 的那口气，下次就锁定了。'
  },

  case3: {
    emoji: '📻',
    reporter: '森林广播站 · 站长 g',
    reporterLine: '早上要播的六只口哨，声音被人调换过了！',
    brief:
      'g、k、h、j、q、x 六只口哨是广播站的调音器。哨音一乱，全森林的声调都跑调。侦探得听出哪只被换了。',
    opening: '广播室地上散落六只一模一样的银哨子。',
    suspects: [
      { name: '小狐狸阿狸', look: '爱收集亮亮的东西', emoji: '🦊' },
      { name: '啄木鸟咚咚', look: '敲木头比说话多', emoji: '🐦' },
      { name: '青蛙呱呱', look: '嗓门比谁都响', emoji: '🐸' }
    ],
    culprit: 1,
    clues: [
      '哨子上有一小片树皮屑。',
      '窗台留着两点的啄痕。',
      '咚咚的口袋里塞着一只银哨。',
      '广播记录显示换哨时只有翅膀声。'
    ],
    solved: '咚咚想学口哨当伴奏，把六只哨子全啄了一遍。哨音复位，广播站恢复正常播出。',
    perfect: '一次不差！站长 g 把广播站的「金耳朵」称号送给你。',
    failed: 'j、q、x 还在打转。它们是尖尖团音，耳朵贴轻一点再听。'
  },

  case4: {
    emoji: '💈',
    reporter: '平翘舌理发店 · 店长 zh',
    reporterLine: '我的平翘舌专用梳子，被人拉直了！',
    brief:
      'zh、ch、sh、r 是翘舌，z、c、s 是平舌，全靠这把梳子分行。梳子一被拉直，客人读得全乱套。',
    opening: '理发店地上躺着一把被掰平的梳子，还有一圈湿泥。',
    suspects: [
      { name: '蚯蚓直直', look: '天生一身笔直', emoji: '🪱' },
      { name: '螃蟹夹夹', look: '走路横着来', emoji: '🦀' },
      { name: '蜗牛慢慢', look: '一句话要说三遍', emoji: '🐌' }
    ],
    culprit: 0,
    clues: [
      '梳齿缝里卡着一点湿泥土。',
      '地上留下没有脚的蜿蜒痕迹。',
      '门口泥坑正对着直直的家。',
      '直直抱歉地说：我一伸直就没忍住。'
    ],
    solved: '直直只是想试试翘起来是什么感觉，结果一使劲就拉直了。梳子重新弯回翘舌，理发店开张。',
    perfect: '七个音全听对！店长 zh 送你一张「平翘分明」烫金会员卡。',
    failed: '平翘舌最难分。先把 zh 和 z 各听三遍，线索会自己浮上来。'
  },

  case5: {
    emoji: '🪁',
    reporter: '风筝俱乐部 · 会长 ai',
    reporterLine: '九只复韵母风筝的线，全被人偷偷解开了！',
    brief:
      'ai、ei、ui、ao、ou、iu、ie、üe、er 各牵一只风筝。线一断，风筝飞散，韵母连不成音。侦探要把解线的人找出来。',
    opening: '草地上九根风筝线整齐地打着活结，天上飘着九只乱串的风筝。',
    suspects: [
      { name: '小燕子小小', look: '爪子最会打活结', emoji: '🕊️' },
      { name: '绵羊卷卷', look: '毛里总缠着线头', emoji: '🐑' },
      { name: '布谷鸟谷谷', look: '只会数别人的东西', emoji: '🐦' }
    ],
    culprit: 0,
    clues: [
      '每个线头都是活结，不是扯断的。',
      '草地上落了几根黑色小羽毛。',
      '小小翅膀上缠着一段 ou 的红线。',
      '风筝架旁有小小的爪印排成两行。'
    ],
    solved: '小小觉得活结好玩，一只一只解开又忘记系上。九根线重新系好，风筝排着队飞回来了。',
    perfect: '十题全对！俱乐部把「最稳的手」绣在你的侦探披风上。',
    failed: '线还没系全。留意 ei 和 ui 的差别，它们只差一个开头。'
  },

  case6: {
    emoji: '🔔',
    reporter: '鼻韵钟楼 · 守钟人 an',
    reporterLine: '钟楼十口大钟忽然全不响啦，好像被什么捂住了！',
    brief:
      'an、en、in、un、ün、ang、eng、ing、ong 全靠共鸣才响得亮。钟一闷，前鼻音和后鼻音就分不出。侦探要听出是谁捂了钟。',
    opening: '钟楼里静得可怕，每口钟上都蒙着一层软软的绒毛。',
    suspects: [
      { name: '小熊抱抱', look: '最爱用熊掌抱东西', emoji: '🐻' },
      { name: '蝙蝠滴滴', look: '靠耳朵不用眼睛', emoji: '🦇' },
      { name: '灰鼠吱吱', look: '钻进钻出找吃的', emoji: '🐭' }
    ],
    culprit: 0,
    clues: [
      '钟壁上留着毛茸茸的掌印。',
      '钟锤上沾着蜂蜜的痕迹。',
      '抱抱的毛里卡着一根 ang 的红绳。',
      '钟楼门从里面被抱住了。'
    ],
    solved: '抱抱怕大钟半夜吵，用熊掌一口一口捂住。爪子一拿开，前后鼻音立刻分得清清楚楚。',
    perfect: '一题没错！守钟人 an 让你敲响「共鸣之钟」，钟声传遍整个山谷。',
    failed: '钟还没全响。前鼻音收在 n，后鼻音收在 ng，多听一次就分得出。'
  },

  special_a: {
    emoji: '🎨',
    reporter: '声调画板馆 · 讲解员 二声',
    reporterLine: '展墙上的声调曲线，被人擦成一片空白！',
    brief:
      '一声平、二声扬、三声拐弯、四声降。曲线一被擦掉，最容易混的二声和三声就分不清上下了。',
    opening: '画板馆地上全是橡皮屑，四张曲线图只剩框。',
    suspects: [
      { name: '橡皮擦擦', look: '一生见不得写错', emoji: '🧽' },
      { name: '铅笔尖尖', look: '走路带出一条直线', emoji: '✏️' },
      { name: '颜料点点', look: '手上永远有颜色', emoji: '🖌️' }
    ],
    culprit: 0,
    clues: [
      '框边留下一圈干净的擦痕。',
      '地上橡皮屑堆成小山。',
      '擦擦口袋里装着半块新的橡皮。',
      '它说：二声和三声太像了，我一着急就擦掉了。'
    ],
    solved: '擦擦本想重画得更标准。四条曲线重新挂上墙，二声和三声又分开了。',
    perfect: '易混音全对上！画板馆为你留了一张「永不擦错」的空画板。',
    failed: '曲线还在重画。三声是先下去再上来，听到落点就找到了。'
  },

  special_b: {
    emoji: '📮',
    reporter: '整体认读邮局 · 局长 yi',
    reporterLine: '不用拼的整读卡片，被人剪成一片片碎纸！',
    brief:
      'zhi、chi、shi、ri、zi、ci、si、yi、wu、yu 这些卡片不用拼，看一眼就要读出来。卡片一碎，读信就卡住。',
    opening: '邮局满地碎卡片，剪口整整齐齐。',
    suspects: [
      { name: '剪刀咔咔', look: '看见长条就想剪', emoji: '✂️' },
      { name: '胶水黏黏', look: '什么都想粘回去', emoji: '🧴' },
      { name: '回形针扣扣', look: '只爱把两张夹一起', emoji: '📎' }
    ],
    culprit: 0,
    clues: [
      '碎边是剪刀口，不是撕开的。',
      '咔咔的刀刃上卡着 yi 的一角。',
      '地上有一条整齐的剪痕路线。',
      '咔咔说：我以为它们在排队，就一人剪一刀。'
    ],
    solved: '咔咔把卡片当成排队的小朋友。局长 yi 用金胶把卡片补好，整读速度反而更快了。',
    perfect: '一眼全读对！邮局发给你一张不用拼的「闪电认读卡」。',
    failed: '卡片还没拼完。整体认读是看一眼就读，别去声母韵母那儿绕。'
  },

  special_c: {
    emoji: '🎭',
    reporter: '三拼剧院 · 场记 ia',
    reporterLine: '三拼座位被人搬走了，声母、介母、韵母坐不到一起！',
    brief:
      'j-i-a、q-i-ao、zh-u-ang 这类三拼要三个座位连成一排。座位一乱，音节就散架，零声母也无处可坐。',
    opening: '剧院里三张椅子东倒西歪，票根掉了一地。',
    suspects: [
      { name: '大象长长', look: '鼻子一伸就搬三张椅', emoji: '🐘' },
      { name: '猴子跳跳', look: '坐哪儿都要挪一下', emoji: '🐵' },
      { name: '仙鹤独立', look: '只留一个座位给自己', emoji: '🦢' }
    ],
    culprit: 0,
    clues: [
      '椅腿上有长长的鼻子压痕。',
      '三张椅子被搬到了同一排。',
      '长长的耳朵上挂着 ia 的票根。',
      '它说：我想让它们挨着坐，听得更清楚。'
    ],
    solved: '长长把三张椅子卷到了一起。座位复位，三拼剧院今晚照常开演。',
    perfect: '拼得一个不错！场记 ia 把你的名字写在「三拼第一排」的座上。',
    failed: '座位还没排好。三拼按声母、介母、韵母的顺序一位一位听。'
  }
}

export function storyFor(id: string | undefined | null): CaseStory | null {
  if (!id) return null
  return CASE_STORIES[id as CaseId] ?? null
}

export function cluesEarned(correctFirstTry: number, total: number, clueCount: number): number {
  if (total <= 0 || clueCount <= 0 || correctFirstTry < 0) return 0
  if (correctFirstTry >= total) return clueCount
  return Math.min(clueCount - 1, Math.floor((correctFirstTry * clueCount) / total))
}

export function clueProgress(
  caseId: string | undefined | null,
  correctFirstTry: number,
  total: number
): { found: number; total: number } | null {
  const story = storyFor(caseId)
  if (!story) return null
  return { found: cluesEarned(correctFirstTry, total, story.clues.length), total: story.clues.length }
}
