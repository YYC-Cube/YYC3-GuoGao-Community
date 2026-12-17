import { APIError, type RequiredDataFromCollectionSlug, type Where } from 'payload'
import type { User } from '@/payload-types'
import { appAuth, getCommunityPayload } from '@/lib/app-auth'
import { activityStates, collections, type Domain, feedbackFields, feedbackStates, feedbackTypes, identities, participationStates, reviewStates, testState } from '@/lib/community-model'

const fail = (message:string,status=400) => { throw new APIError(message,status,undefined,true) }
const response = (data:unknown,status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const input = (v:unknown) => v && typeof v==='object' && !Array.isArray(v) ? v as Record<string,unknown> : {}
const str = (v:unknown,n=300) => typeof v==='string' && v.trim().length<=n ? v.trim() : ''
const required = (v:unknown, label:string,n=300) => str(v,n) || fail(`请填写${label}（最多 ${n} 字）。`)
const choice = (v:unknown, options:string[]) => typeof v==='string' && options.includes(v) ? v : fail('选项无效。')
const idOf = (v:unknown):string|number => typeof v==='number' && Number.isSafeInteger(v) ? v : (str(v,128) || fail('记录编号无效。'))
const same = (a:unknown,b:unknown) => String(a)===String(b)
const url = (value:unknown) => {
  const x = str(value)
  if (x && !/^https?:\/\/[^\s/]+/i.test(x)) fail('链接必须是有效的 HTTP 或 HTTPS 地址。')
  return x
}
const date = (value:unknown) => {
  if (!value) return null
  const n = Date.parse(str(value))
  if (!Number.isFinite(n)) fail('时间格式无效。')
  return new Date(n).toISOString()
}
const number = (v:unknown, fallback=0) => {
  const n = Number(v ?? fallback)
  return Number.isInteger(n) && n>=0 && n<=1000000 ? n : fail('请输入有效的非负整数。')
}
// The Figma/Payload backend env is injected by the Make runtime. When the app is
// started outside that runtime (e.g. a plain local `pnpm dev` with no Payload
// backend provisioned) buildFigmaConfig rejects with this error before any data
// can be read. Treat it as an expected "data service not configured" state
// rather than an unexpected server error so the UI can explain the situation
// without spamming the server/browser console on every request.
const platformUnconfigured = (err: unknown) =>
  err instanceof Error && /FigmaEnvironmentError|Environment ID could not be resolved|FIGMA_EID/i.test(`${err.name} ${err.message}`)

const problem = (err:unknown) => {
  if (err instanceof APIError) return response({error:err.isPublic || err.status===400 ? err.message : err.status===403 ? '没有权限执行此操作。' : err.status===404 ? '未找到该记录。' : '操作失败，请检查表单后重试。'},err.status)
  if (err instanceof Error && /^(该|请先|请选择|报名名额|回复对象|请按)/.test(err.message)) return response({error:err.message},400)
  if (platformUnconfigured(err)) return response({error:'数据服务尚未连接：当前运行环境缺少 Figma/Payload 平台配置（FIGMA_EID 等），请在 Figma Make 环境中运行并连接后端后重试。'},503)
  console.error('Community operation failed',err instanceof Error ? err.message : 'unknown')
  return response({error:'服务暂时不可用，请稍后重试。'},500)
}

export async function GET() {
  try {
    const [payload,user] = await Promise.all([getCommunityPayload(),appAuth.current()])
    const staff = user?.role==='staff'
    const queries = collections.filter(c=>!['users','notifications','reactions','memberships','applications'].includes(c) || user)
    const entries = await Promise.all(queries.map(async collection=>{
      const result = await payload.find({collection,limit:300,depth:0,sort:['categories','products','circles'].includes(collection)?'order':'-createdAt',user:user??undefined,overrideAccess:false,context:{communityRead:true},
        ...(collection==='users'?{select:{name:true,username:true,identity:true,institution:true,bio:true,role:true,disabled:true,createdAt:true}}:{}),
        ...(collection==='notifications'||collection==='reactions'?{where:{owner:{equals:user?.id}}}:{})})
      return [collection,result.docs] as const
    }))
    const records = Object.fromEntries(entries)
    const ids = (c:Domain) => new Set((records[c]??[]).map(d=>String(d.id)))
    if (!staff) {
      const posts=ids('posts'), feedback=ids('feedback')
      records.replies=records.replies?.filter(d=>'post' in d && posts.has(String(d.post)))??[]
      records['feedback-replies']=records['feedback-replies']?.filter(d=>'feedback' in d && feedback.has(String(d.feedback)))??[]
    }
    // Public aggregate counts expose no identifiers or application/contact data.
    const aggregate = async (collection:'memberships'|'applications'|'reactions',field:'circle'|'test'|'target',where?:Where) => {
      const counts:Record<string,number>={}
      let page=1
      do {
        const result=await payload.find({collection,where,depth:0,limit:250,page,overrideAccess:true, select:{[field]:true}})
        for (const doc of result.docs) {
          const key=String((doc as unknown as Record<string,unknown>)[field])
          counts[key]=(counts[key]??0)+1
        }
        if (!result.hasNextPage) break
        page++
      } while (page<=20)
      return counts
    }
    const [members,signups,likes,supports,replyLikes]=await Promise.all([
      aggregate('memberships','circle'),aggregate('applications','test',{review:{not_equals:'审核拒绝'}}),
      aggregate('reactions','target',{kind:{equals:'like'}}),aggregate('reactions','target',{kind:{equals:'support'}}),aggregate('reactions','target',{kind:{equals:'reply-like'}}),
    ])
    // Return only aggregates for records the caller can see.
    const filter = (counts:Record<string,number>,c:Domain) => Object.fromEntries(Object.entries(counts).filter(([key])=>ids(c).has(key)))
    return response({records,counts:{members:filter(members,'circles'),signups:filter(signups,'tests'),likes:filter(likes,'posts'),supports:filter(supports,'feedback'),replyLikes:filter(replyLikes,'replies')},me:user ? {id:user.id,name:user.name,role:user.role,identity:user.identity,institution:user.institution,bio:user.bio,createdAt:user.createdAt}:null})
  } catch (err) { return problem(err) }
}

export async function POST(request:Request) {
  try {
    if (request.headers.get('sec-fetch-site')==='cross-site' || !request.headers.get('content-type')?.startsWith('application/json') || Number(request.headers.get('content-length')??0)>100000) return response({error:'请求格式无效。'},400)
    const data=input(await request.json())
    const action=str(data.action,40)
    const payload=await getCommunityPayload()
    if (action==='login') {
      try {
        await appAuth.login(required(data.username,'账号',64).toLowerCase(),required(data.password,'密码',128),data.staff===true,request.headers.get('x-forwarded-proto')==='https'||new URL(request.url).protocol==='https:')
      } catch { return response({error:'账号或密码不正确，或账号无权访问此入口。'},401) }
      return response({ok:true})
    }
    if (action==='logout') { await appAuth.logout(); return response({ok:true}) }
    if (action==='register') {
      const username=required(data.username,'账号',40).toLowerCase()
      if (!/^[a-z0-9_]{3,40}$/.test(username)) fail('账号须为 3–40 位字母、数字或下划线。')
      if (required(data.password,'密码',128).length<8) fail('密码至少需要 8 位。')
      await payload.create({collection:'users',data:{username,password:str(data.password,128),name:required(data.name,'昵称',40),identity:'其他',role:'member'},overrideAccess:false,context:{communityRegister:true}})
      return response({ok:true})
    }
    const user=await appAuth.current() ?? fail('请先登录。',401)
    const staff=user.role==='staff'
    const onlyStaff=()=>{if(!staff) fail('此操作仅限社区管理员。',403)}
    const opts={depth:0,overrideAccess:false,user,context:{communityWrite:true}}
    // The action switch is the allowlist. No request supplies arbitrary field names or collection slugs.
    const get=async (collection:Domain,x:unknown)=>payload.findByID({...opts,collection,id:idOf(x)}) as unknown as Record<string,any>
    const write=async (collection:Domain, values:Record<string,unknown>,id?:unknown)=>{
      if(id) return payload.update({...opts,collection,id:idOf(id),data:values})
      return payload.create({...opts,collection,data:values as RequiredDataFromCollectionSlug<Domain>})
    }
    const remove=(collection:Domain,value:unknown)=>payload.delete({...opts,collection,id:idOf(value)})
    const notify=async (owner:User['id'],title:string,body:string,url:string,kind:'回复我的'|'点赞与支持'|'官方通知'|'内测通知'|'反馈进展')=>{
      if(!same(owner,user.id)) await payload.create({collection:'notifications',overrideAccess:true,data:{owner,title,body,url,kind}})
    }
    const actor={owner:user.id,author:user.name}
    const f=input(data.fields), id=data.id
    let result: {id:string|number}|undefined
    switch(action) {
      case 'profile':
        result=await write('users',{name:required(f.name,'昵称',40),identity:choice(f.identity,identities),institution:str(f.institution),bio:str(f.bio,500)},user.id)
        break
      case 'user-toggle': {
        onlyStaff()
        const target=await get('users',id)
        if(target.role==='staff') fail('不能停用管理员账号。')
        result=await write('users',{disabled:!target.disabled},id)
        break
      }
      case 'category': case 'product': case 'circle': {
        onlyStaff()
        const values:Record<string,unknown>={name:required(f.name,'名称',80),body:str(f.body,4000),active:f.active===true,order:number(f.order)}
        if(action==='product') Object.assign(values,{website:url(required(f.website,'官方网站')),icon:choice(f.icon,['spark','book','chart','layers','play'])})
        if(action==='circle') Object.assign(values,{product:idOf(f.product),kind:choice(f.kind,['产品圈子','兴趣圈子','场景圈子']),announcement:str(f.announcement,4000)})
        const taxonomy={product:'products',category:'categories',circle:'circles'} as const
        result=await write(taxonomy[action],values,id)
        break
      }
      case 'join': {
        const circle=await get('circles',id)
        result=await write('memberships',{...actor,circle:circle.id})
        break
      }
      case 'leave': await remove('memberships',id); break
      case 'post': {
        const previous=id?await get('posts',id):null
        if(previous?.status==='已删除' || (!staff && previous?.status==='隐藏')) fail('此帖子无法编辑。')
        const status=previous?.status==='隐藏'?'隐藏':choice(f.status,['公开','草稿'])
        result=await write('posts',{...(!id?{...actor,official:staff}:{}),circle:idOf(f.circle),category:idOf(f.category),title:required(f.title,'帖子标题',150),body:required(f.body,'正文',18000),status},id)
        break
      }
      case 'post-moderate': {
        const row=await get('posts',id)
        const mode=choice(f.mode,['delete','hide','restore','pin','feature'])
        if(mode!=='delete' || !same(row.owner,user.id)) onlyStaff()
        result=await write('posts',mode==='pin'?{pinned:!row.pinned}:mode==='feature'?{featured:!row.featured}:{status:mode==='delete'?'已删除':mode==='hide'?'隐藏':'公开'},id)
        break
      }
      case 'reply': {
        const post=await get('posts',id)
        const parent=f.parent?await get('replies',f.parent):null
        if(parent?.hidden) fail('不能回复已隐藏的内容。')
        const body=required(f.body,'回复内容',8000)
        result=await write('replies',{...actor,official:staff,post:post.id,parent:parent?.id,body})
        await notify(post.owner,`${user.name} 回复了你的帖子`,post.title,`/post/${post.id}`,'回复我的')
        if(parent && !same(parent.owner,post.owner)) await notify(parent.owner,`${user.name} 回复了你`,post.title,`/post/${post.id}`,'回复我的')
        break
      }
      case 'reply-moderate': {
        onlyStaff()
        const reply=await get('replies',id)
        if(f.mode==='delete') await remove('replies',id)
        else result=await write('replies',{hidden:!reply.hidden},id)
        break
      }
      case 'solution': {
        const post=await get('posts',id), reply=await get('replies',f.reply)
        const cat=await get('categories',post.category)
        if(!same(post.owner,user.id)||!same(reply.post,post.id)||reply.hidden||cat.name!=='使用求助') fail('只有求助帖作者可采纳该帖的可见回复。',403)
        result=await write('posts',{solution:reply.id},id)
        break
      }
      case 'reaction': {
        const kind=choice(f.kind,['like','save','support','reply-like','report'])
        const target=await get(kind==='support'?'feedback':kind==='reply-like'?'replies':'posts',id)
        if((kind==='support'&&target.visibility!=='公开') || (target.status && ['草稿','隐藏','已删除'].includes(target.status))||target.hidden) fail('此内容不接受互动。')
        if(kind==='reply-like' && (await get('posts',target.post)).status!=='公开') fail('此内容不接受互动。')
        const existing=await payload.find({...opts,collection:'reactions',limit:1,where:{owner:{equals:user.id},kind:{equals:kind},target:{equals:String(target.id)}}})
        if(existing.docs[0]) { if(kind!=='report') await remove('reactions',existing.docs[0].id); else fail('你已经举报过这条内容。') }
        else {
          result=await write('reactions',{owner:user.id,kind,target:String(target.id)})
          if(kind==='support'||kind==='like') await notify(target.owner,`${user.name}${kind==='like'?' 点赞了你的帖子':' 支持了你的反馈'}`,target.title,`/${kind==='like'?'post':'feedback'}/${target.id}`,'点赞与支持')
        }
        break
      }
      case 'test': {
        onlyStaff()
        result=await write('tests',{product:idOf(f.product),title:required(f.title,'活动名称',150),body:required(f.body,'活动简介',10000),goal:str(f.goal,4000),tasks:str(f.tasks,4000),requirements:str(f.requirements,4000),instructions:str(f.instructions,4000),website:url(f.website),openAt:date(f.openAt),closeAt:date(f.closeAt),startAt:date(f.startAt),endAt:date(f.endAt),capacity:Math.max(1,number(f.capacity,30)),requiresReview:f.requiresReview===true,status:choice(f.status,activityStates)},id)
        break
      }
      case 'test-status':
        onlyStaff()
        result=await write('tests',{status:choice(f.status,activityStates)},id)
        break
      case 'apply': {
        const test=await get('tests',id)
        result=await write('applications',{...actor,test:test.id,identity:choice(f.identity,identities),institution:required(f.institution,'所属机构'),contact:str(f.contact),used:f.used===true,body:required(f.body,'报名理由',4000)})
        break
      }
      case 'review': {
        onlyStaff()
        const row=await get('applications',id), test=await get('tests',row.test)
        const review=choice(f.review,reviewStates)
        result=await write('applications',{review,decision:required(f.decision,'审核说明',4000),...(review!=='审核通过'?{participation:'未开始',finishedAt:null}:{})},id)
        await notify(row.owner,`内测报名 · ${review}`,test.title,`/test/${test.id}`,'内测通知')
        break
      }
      case 'participate': {
        const row=await get('applications',id), test=await get('tests',row.test)
        const participation=choice(f.participation,participationStates)
        if(row.review!=='审核通过') fail('仅审核通过后才能开始测试。')
        if(!staff && (!same(row.owner,user.id)||!((participation==='测试中'&&row.participation==='未开始'&&['招募中','进行中'].includes(testState(test as Parameters<typeof testState>[0])))||(participation==='已完成'&&row.participation==='测试中')||(participation==='已退出'&&['未开始','测试中'].includes(row.participation))))) fail('当前不能执行该操作。')
        result=await write('applications',{participation,finishedAt:participation==='已完成'?new Date().toISOString():null},id)
        break
      }
      case 'feedback': {
        const type=choice(f.type,feedbackTypes)
        const details=feedbackFields[type].flatMap(key=>{const value=str(input(f.details)[key],2400);return value?[`${key}\n${value}`]:[]}).join('\n\n')
        result=await write('feedback',{...actor,product:idOf(f.product),title:required(f.title,'反馈标题',150),body:required(f.body,'详细描述',12000),type,visibility:choice(f.visibility,['公开','仅本人及官方可见']),test:f.test?idOf(f.test):undefined,details,number:`GG-${new Date().getFullYear()}-${crypto.randomUUID().slice(0,12).toUpperCase()}`,status:'待处理',history:[{status:'待处理',author:user.name,body:'反馈已提交，等待官方受理。',at:new Date().toISOString()}]})
        break
      }
      case 'progress': {
        onlyStaff()
        const row=await get('feedback',id), status=choice(f.status,feedbackStates)
        const body=required(f.body,'公开处理说明',8000), version=str(f.version,80)
        result=await write('feedback',{status,version,assignee:str(f.assignee,80),priority:choice(f.priority,['低','中','高']),targetAt:date(f.targetAt),notes:str(f.notes,8000),history:[...(row.history??[]),{status,author:user.name,body,at:new Date().toISOString(),version}]},id)
        await notify(row.owner,`反馈进展 · ${status}`,row.title,`/feedback/${row.id}`,'反馈进展')
        break
      }
      case 'feedback-reply': {
        const row=await get('feedback',id)
        if(!staff && !same(row.owner,user.id)) fail('仅提交者和官方可补充这条反馈。',403)
        result=await write('feedback-replies',{...actor,feedback:row.id,official:staff,recipient:row.owner,public:row.visibility==='公开',body:required(f.body,'沟通内容',8000)})
        if(staff) await notify(row.owner,'官方回复了你的反馈',row.title,`/feedback/${row.id}`,'反馈进展')
        break
      }
      case 'read': {
        const notification=await get('notifications',id)
        if(!same(notification.owner,user.id)) fail('只能标记自己的消息。',403)
        result=await write('notifications',{read:true},id)
        break
      }
      case 'read-all': {
        const {docs}=await payload.find({...opts,collection:'notifications',limit:300,where:{owner:{equals:user.id},read:{equals:false}}})
        await Promise.all(docs.map(d=>write('notifications',{read:true},d.id)))
        break
      }
      default: fail('未知操作。')
    }
    return response({ok:true,id:result?.id})
  } catch (err) { return problem(err) }
}
