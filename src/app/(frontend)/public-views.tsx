'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { feedbackFields, feedbackStates, feedbackTypes, identities, testState } from '@/lib/community-model'
import { Avatar, Badge, Btn, displayDate, Empty, eq, field, Form, type FormField, Head, Modal, opts, panel, Pick, ProductIcon, Rich, type Row, SectionTitle, Tabs } from './community-ui'
import { PostList, ProgressRail, Side, useCommunity } from './community'
import { HeroArt, Icon } from './visuals'

function useQuery() {
  return useSearchParams()
}
const statusOf=(p:Row)=>testState({status:p.status,openAt:p.openAt,closeAt:p.closeAt,startAt:p.startAt,endAt:p.endAt})
const filterOpts=(label:string,rows:Row[])=>[{value:'',label},...opts(rows)]
const match=(r:Row,q:string)=>[r.title,r.name,r.body,r.author,r.number].some(x=>String(x??'').toLowerCase().includes(q.trim().toLowerCase()))
const area=(name:string,label:string,initial?:string,required=false):FormField=>({name,label,initial,required,type:'textarea'})
const back=(href:string,label:string)=><Link href={href} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-muted hover:text-brand"><Icon name="back" size={16}/>{label}</Link>
const box=(children:ReactNode)=><div className={`${panel} p-5 sm:p-7`}>{children}</div>

export function PublicView({route,id}:{route:string;id?:string}) {
  const {get,me}=useCommunity()
  const detail=(key:'posts'|'circles'|'tests'|'feedback',render:(r:Row)=>ReactNode)=>{
    const row=get(key,id)
    return row?render(row):<div className={panel}><Empty title="找不到这条记录" text="内容可能已隐藏、删除，或仅对指定账号可见。"><Btn href="https://www.guogaogroup.com/index.html">国高集团</Btn><Btn href="/">返回社区</Btn></Empty></div>
  }
  if(['profile','messages','compose','suggest'].includes(route)&&!me)return <Login protectedPath={`/${route}${id?`/${id}`:''}`}/>
  switch(route) {
    case 'square': return <Square/>
    case 'circles': return <CircleList/>
    case 'circle': return detail('circles',row=><Circle row={row}/>)
    case 'post': return detail('posts',row=><Post row={row}/>)
    case 'compose': return <Compose edit={get('posts',id)}/>
    case 'tests': return <Tests/>
    case 'test': return detail('tests',row=><Test row={row}/>)
    case 'feedback': return id?detail('feedback',row=><FeedbackDetail row={row}/>):<FeedbackList/>
    case 'suggest': return <Suggest/>
    case 'messages': return <Messages/>
    case 'profile': return <Profile id={id}/>
    case 'login': return <Login/>
    case 'search': return <Search/>
    default:return <Empty/>
  }
}

export function Login({protectedPath,staffOnly}:{protectedPath?:string;staffOnly?:boolean}) {
  const {save,go,me,flash}=useCommunity()
  const q=useQuery()
  const admin=staffOnly||q.get('mode')==='staff'
  const [reg,setReg]=useState(false),[account,setAccount]=useState('')
  const next=protectedPath??q.get('next')??'/'
  const target=admin?'/manage':next.startsWith('/')&&!next.startsWith('//')&&!next.includes('\\')?next:'/'
  return <div className="mx-auto mt-5 grid max-w-[920px] overflow-hidden rounded-[14px] border border-line bg-white shadow-[0_10px_36px_#22345b10] md:grid-cols-[.85fr_1fr]">
    <div className="relative isolate overflow-hidden bg-[#edf4ff] p-7 sm:p-10"><span className="grid size-11 place-items-center rounded-xl bg-brand text-white"><Icon name="logo" size={27}/></span><p className="mt-5 font-mono text-xs font-bold tracking-[.14em] text-brand">GUOGAO COMMUNITY</p><h1 className="mt-2 text-3xl font-black">{admin?'社区管理后台':'与科研伙伴一起共创'}</h1><p className="mt-3 text-sm leading-7 text-muted">{admin?'此入口仅面向拥有社区管理权限的账号。':'用真实的科研体验推动产品进步。登录即可发帖、参与内测和跟进产品反馈。'}</p><div className="mt-5 hidden h-48 md:block"><HeroArt mini/></div></div>
    <div className="p-6 sm:p-9"><h2 className="text-xl font-extrabold">{reg?'创建社区账号':admin?'管理员登录':'社区账号登录'}</h2>{me&&<p className="mt-2 text-sm text-muted">当前账号：{me.name}，下方可切换身份。</p>}<div className="mt-4">
      <Form key={`${reg}-${account}`} fields={[...(reg?[{name:'name',label:'昵称',required:true}]:[]),{name:'username',label:'账号',required:true,initial:account,placeholder:'请输入账号'},{name:'password',label:'密码',type:'password',required:true,initial:account?'Demo1234':'',placeholder:'请输入密码'}]} submit={reg?'注册并登录':'登录'} onSave={async fields=>{if(reg)await save('register',undefined,fields);await save('login',undefined,{...fields,staff:admin});flash('登录成功');go(target)}}/>
    </div><div className="mt-5 rounded-lg border border-line bg-canvas px-3 py-2"><p className="text-sm font-bold">比赛演示账号 <span className="font-normal text-muted">· 统一密码 Demo1234</span></p><div className="mt-1 flex flex-wrap gap-1">{(admin?['admin']:['user01','user02','admin']).map(u=><Btn key={u} kind="plain" pressed={account===u} onClick={()=>{setReg(false);setAccount(u)}}>{u}</Btn>)}</div></div><div className="mt-3 flex flex-wrap gap-3">{!admin&&<Btn kind="plain" onClick={()=>{setAccount('');setReg(!reg)}}>{reg?'返回登录':'创建账号'}</Btn>}<Btn kind="plain" href={admin?'/login':'/login?mode=staff'}>{admin?'用户登录入口':'管理后台入口'}</Btn></div></div>
  </div>
}

function Square() {
  const {rows,gate}=useCommunity()
  const [q,setQ]=useState(''),[cat,setCat]=useState(''),[circle,setCircle]=useState(''),[sort,setSort]=useState('最新发布'),[official,setOfficial]=useState(false),[replied,setReplied]=useState(false)
  const cats=rows('categories')
  let posts=rows('posts').filter(r=>r.status==='公开'&&match(r,q)&&(!cat||eq(r.category,cat))&&(!circle||eq(r.circle,circle))&&(!official||r.official)&&(!replied||rows('replies').some(x=>eq(x.post,r.id)&&x.official&&!x.hidden)))
  if(sort==='最热讨论')posts=[...posts].sort((a,b)=>b.views-a.views)
  return <><Head eyebrow="DISCUSSION HUB" title="社区广场" text="分享真实科研体验，找到同路人的建议与解法。"><Btn href={gate('/compose')} icon="pen" kind="primary">发布帖子</Btn></Head>
    <section className={panel}><div className="flex flex-wrap items-center gap-2 border-b border-line p-4"><input aria-label="搜索帖子" className={`${field} !w-auto max-w-full`} value={q} onChange={e=>setQ(e.target.value)} placeholder="搜索标题或内容"/><Pick label="内容分类" value={cat} onChange={setCat} options={filterOpts('全部分类',cats.filter(c=>c.active))}/><Pick label="产品圈子" value={circle} onChange={setCircle} options={filterOpts('全部圈子',rows('circles').filter(c=>c.active))}/><Pick label="排序" value={sort} onChange={setSort} options={['最新发布','最热讨论']}/><Btn pressed={official} onClick={()=>setOfficial(!official)}>仅官方发布</Btn><Btn pressed={replied} onClick={()=>setReplied(!replied)}>仅官方已回复</Btn></div><PostList posts={posts}/></section>
  </>
}
function CircleList({mine=false}:{mine?:boolean}) {
  const {rows,get,me,count,gate}=useCommunity()
  const [tab,setTab]=useState(mine?'我的圈子':'全部圈子')
  const circles=rows('circles').filter(c=>c.active&&(tab!=='我的圈子'||rows('memberships').some(m=>eq(m.owner,me?.id)&&eq(m.circle,c.id))))
  return <>{!mine&&<Head eyebrow="PRODUCT CIRCLES" title="产品圈子" text="找到与你使用相同科研工具的伙伴，分享方法，也分享遇到的问题。"/>}<div className={`${panel} mb-4`}><Tabs values={['全部圈子','我的圈子']} value={tab} onChange={setTab}/></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{circles.map(c=><article key={c.id} className={`${panel} p-5`}><div className="flex items-center gap-3"><ProductIcon icon={get('products',c.product)?.icon}/><h2 className="text-lg font-extrabold">{c.name}</h2><Badge>{c.kind}</Badge></div><p className="mt-3 text-sm leading-6 text-muted">{c.body}</p><p className="my-3 text-sm text-muted">{count('members',c.id)} 位成员 · {rows('posts').filter(p=>p.status==='公开'&&eq(p.circle,c.id)).length} 篇帖子</p><Btn href={`/circle/${c.id}`} icon="arrow">进入圈子</Btn></article>)}</div>{!circles.length&&<div className={panel}><Empty title="暂无圈子" text="加入感兴趣的圈子，就能在这里查看。">{!me&&<Btn href={gate('/circles')}>登录</Btn>}</Empty></div>}</>
}
function Circle({row:c}:{row:Row}) {
  const {rows,get,count,gate,me,act}=useCommunity()
  const [cat,setCat]=useState('全部讨论'),[confirm,setConfirm]=useState(false)
  const product=get('products',c.product)
  const membership=rows('memberships').find(m=>eq(m.circle,c.id)&&eq(m.owner,me?.id))
  const posts=rows('posts').filter(p=>p.status==='公开'&&eq(p.circle,c.id)&&(cat==='全部讨论'||get('categories',p.category)?.name===cat))
  return <>{back('/circles','返回全部圈子')}<Head eyebrow="CIRCLE / RESEARCH TOOLS" title={c.name} text={`${c.body??''}　·　${count('members',c.id)} 位成员　·　${rows('posts').filter(p=>p.status==='公开'&&eq(p.circle,c.id)).length} 篇帖子`}>
    <div className="flex flex-wrap gap-2">{product?.website&&<a href={product.website} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-bold"><Icon name="link" size={16}/>访问官网</a>}<Btn href={gate(`/compose?circle=${c.id}`)} icon="pen">在此发帖</Btn>{me?<Btn kind={membership?'secondary':'primary'} icon={membership?'check':'plus'} onClick={()=>membership?setConfirm(true):void act('join',c.id,{},'已加入圈子')}>{membership?'已加入 · 退出':'加入圈子'}</Btn>:<Btn kind="primary" href={gate(`/circle/${c.id}`)} icon="plus">加入圈子</Btn>}</div>
  </Head><div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_304px]"><section className={panel}><Tabs values={['全部讨论',...rows('categories').filter(k=>k.active).map(k=>k.name)]} value={cat} onChange={setCat}/><PostList posts={posts}/></section><aside className="grid content-start gap-4"><Side icon="megaphone" title="圈子公告"><p className="pb-3 text-sm leading-6 text-muted">{c.announcement||'还没有圈子公告。'}</p></Side><Side icon="flask" title="相关产品内测">{rows('tests').filter(t=>eq(t.product,c.product)).map(t=><Link key={t.id} className="block py-2 text-sm font-bold hover:text-brand" href={`/test/${t.id}`}>{t.title}</Link>)}</Side><ProgressRail/></aside></div>
  {confirm&&<Modal title="退出圈子？" onClose={()=>setConfirm(false)}><p className="mb-4 text-sm text-muted">你发布的讨论会保留，但此圈子将不再出现在「我的圈子」。</p><Btn kind="danger" onClick={async()=>{if(await act('leave',membership?.id,{},'已退出圈子'))setConfirm(false)}}>确认退出</Btn></Modal>}
  </>
}

function Compose({edit}:{edit?:Row}) {
  const {rows,me,save,go,flash}=useCommunity()
  const q=useQuery()
  const circles=rows('circles').filter(r=>r.active),cats=rows('categories').filter(r=>r.active&&(r.name!=='官方公告'||me?.role==='staff'))
  if(edit&&!eq(edit.owner,me?.id)&&me?.role!=='staff')return <Empty title="没有编辑权限"/>
  return <div className="mx-auto max-w-3xl">{back('/square','返回社区广场')}<Head eyebrow="NEW DISCUSSION" title={edit?'编辑帖子':'发布帖子'} text="选择一个适合的圈子与分类，让其他科研伙伴更容易找到你的内容。"/>{box(<Form key={q.toString()} fields={[
    {name:'circle',label:'所属产品圈子',options:opts(circles),required:true,initial:edit?.circle??q.get('circle')??''},{name:'category',label:'内容分类',options:opts(cats),required:true,initial:edit?.category},{name:'title',label:'帖子标题',initial:edit?.title,required:true,placeholder:'一句话概括你的话题'},{name:'body',label:'正文',type:'editor',required:true,initial:edit?.body,placeholder:'介绍你的使用场景、研究方法或遇到的问题…'},
  ]} submit={edit?'保存并发布':'发布帖子'} alternate="保存草稿" cancel={()=>go(edit?`/post/${edit.id}`:'/square')} onSave={async(fields,draft)=>{const r=await save('post',edit?.id,{...fields,status:draft?'草稿':'公开'});flash(draft?'草稿已保存':'帖子已发布');go(draft?'/profile/posts':`/post/${r.id}`)}}/>)}</div>
}
function Post({row:p}:{row:Row}) {
  const {rows,get,me,count,gate,save,act,reacted,flash,go}=useCommunity()
  const [reply,setReply]=useState<Row|null>(null),[sort,setSort]=useState('最早回复'),[confirm,setConfirm]=useState(''),[revision,setRevision]=useState(0)
  const circle=get('circles',p.circle),category=get('categories',p.category)
  const replies=rows('replies').filter(r=>eq(r.post,p.id)&&!r.hidden)
  if(sort==='最早回复')replies.reverse()
  const canEdit=eq(p.owner,me?.id)||me?.role==='staff'
  return <>{back('/square','社区广场 / 帖子详情')}<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_288px]"><div className="space-y-4"><article className={`${panel} p-5 sm:p-8`}>
    <div className="flex flex-wrap gap-2">{circle&&<Link href={`/circle/${circle.id}`} className="text-sm font-bold text-brand">{circle.name}</Link>}{category&&<Badge>{category.name}</Badge>}{p.solution&&<Badge>已解决</Badge>}{p.pinned&&<Badge>置顶</Badge>}{p.status!=='公开'&&<Badge>{p.status}</Badge>}</div>
    <h1 className="mt-3 text-[27px] font-black tracking-tight sm:text-4xl">{p.title}</h1><div className="my-5 flex flex-wrap items-center gap-2 border-b border-line pb-4 text-sm text-muted"><Avatar name={p.author} official={p.official}/><b className="text-ink">{p.author}</b>{p.official&&<Badge>官方</Badge>}<span>· {displayDate(p.createdAt)} · {p.views??0} 次浏览</span></div><Rich body={p.body??''}/>
    <div className="mt-5 flex flex-wrap gap-2">{[['like','heart',`点赞 ${count('likes',p.id)}`],['save','mark','收藏']].map(([kind,icon,label])=>me?<Btn key={kind} pressed={reacted(kind,p.id)} icon={icon} onClick={()=>void act('reaction',p.id,{kind})}>{label}</Btn>:<Btn key={kind} icon={icon} href={gate(`/post/${p.id}`)}>{label}</Btn>)}<Btn icon="link" onClick={()=>void navigator.clipboard.writeText(location.href).then(()=>flash('链接已复制')).catch(()=>flash('请从浏览器地址栏复制链接'))}>分享</Btn>{me&&<Btn kind="plain" onClick={()=>setConfirm('report')}>举报</Btn>}{canEdit&&p.status!=='已删除'&&<><Btn href={`/compose/${p.id}`}>编辑</Btn><Btn kind="danger" onClick={()=>setConfirm('delete')}>删除</Btn></>}</div>
  </article><section id="discussion" className={`${panel} scroll-mt-32 p-5 sm:p-7`}><div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-lg font-extrabold">讨论与回复 · {replies.length}</h2><Pick label="回复排序" value={sort} onChange={setSort} options={['最早回复','最新回复']}/></div>
    {replies.map(r=><div key={r.id} className={`mb-3 rounded-lg border border-line p-4 ${r.official?'bg-[#eef5ff]':''} ${r.parent?'sm:ml-6':''}`}><div className="mb-2 flex flex-wrap items-center gap-2 text-sm"><Avatar name={r.author} official={r.official}/><b>{r.author}</b>{r.official&&<Badge>官方</Badge>}{eq(p.solution,r.id)&&<Badge>已解决</Badge>}<span className="text-muted">{displayDate(r.createdAt)}</span></div>{r.parent&&<p className="mb-1 text-sm text-muted">回复 @{get('replies',r.parent)?.author??'社区用户'}</p>}<Rich body={r.body}/><div className="flex flex-wrap gap-1"><Btn kind="plain" icon="heart" pressed={reacted('reply-like',r.id)} onClick={()=>me?void act('reaction',r.id,{kind:'reply-like'}):go(gate(`/post/${p.id}`))}>{count('replyLikes',r.id)}</Btn><Btn kind="plain" onClick={()=>setReply(r)}>回复</Btn>{eq(p.owner,me?.id)&&category?.name==='使用求助'&&!eq(p.solution,r.id)&&<Btn kind="plain" onClick={()=>void act('solution',p.id,{reply:r.id},'已标记为解决方案')}>采纳为解决方案</Btn>}</div></div>)}
    {p.status==='公开'&&(me?<Form key={`${reply?.id??'root'}-${revision}`} fields={[area('body',reply?`回复 @${reply.author}`:'发表回复',undefined,true)]} submit="发送回复" cancel={reply?()=>setReply(null):undefined} onSave={async(fields)=>{await save('reply',p.id,{...fields,parent:reply?.id});flash('回复已发送');setReply(null);setRevision(revision+1)}}/>:<Btn kind="primary" href={gate(`/post/${p.id}`)}>登录后回复</Btn>)}
  </section></div><aside className="grid content-start gap-4"><Side title="相关讨论" icon="message">{rows('posts').filter(x=>x.status==='公开'&&eq(x.circle,p.circle)&&!eq(x.id,p.id)).slice(0,5).map(x=><Link className="block py-2 text-sm font-bold hover:text-brand" key={x.id} href={`/post/${x.id}`}>{x.title}</Link>)}</Side><ProgressRail/></aside></div>
  {confirm&&<Modal title={confirm==='delete'?'删除帖子？':'举报这条帖子？'} onClose={()=>setConfirm('')}><p className="mb-4 text-sm text-muted">{confirm==='delete'?'帖子将从社区隐藏，历史记录仍保留供管理员处理。':'举报将记录在管理后台。'}</p><Btn kind="danger" onClick={async()=>{if(await act(confirm==='delete'?'post-moderate':'reaction',p.id,confirm==='delete'?{mode:'delete'}:{kind:'report'},'操作成功')){setConfirm('');if(confirm==='delete')go('/square')}}}>确认</Btn></Modal>}</>
}

function Tests({mine=false}:{mine?:boolean}) {
  const {rows,get,me,count,gate}=useCommunity()
  const [tab,setTab]=useState(mine?'我的测试':'全部活动'),[product,setProduct]=useState('')
  const own=(t:Row)=>rows('applications').find(a=>eq(a.test,t.id)&&eq(a.owner,me?.id))
  const tests=rows('tests').filter(t=>!['草稿','已取消'].includes(statusOf(t))&&(!product||eq(t.product,product))&&(tab==='全部活动'||(tab==='我的测试'?own(t):statusOf(t)===tab)))
  return <>{!mine&&<Head eyebrow="PRODUCT BETA PROGRAM" title="产品内测" text="提前体验科研工具的新功能，用实际使用结果帮助产品团队改进。"/>}<div className={`${panel} mb-4`}><Tabs values={['全部活动','招募中','进行中','已结束','我的测试']} value={tab} onChange={setTab}/><div className="p-3"><Pick label="所属产品" value={product} onChange={setProduct} options={filterOpts('全部产品',rows('products').filter(p=>p.active))}/></div></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{tests.map(t=>{const p=get('products',t.product),a=own(t);return <article key={t.id} className={`${panel} overflow-hidden`}><div className="flex items-center justify-between border-b border-line bg-[#edf4ff] px-5 py-4"><ProductIcon icon={p?.icon}/><Badge>{statusOf(t)}</Badge></div><div className="p-5"><p className="text-sm font-bold text-brand">{p?.name}</p><Link href={`/test/${t.id}`} className="mt-1 block text-lg font-extrabold hover:text-brand">{t.title}</Link><p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{t.body}</p><dl className="my-3 space-y-1.5 text-sm text-muted"><div>报名截止：{displayDate(t.closeAt)}</div><div>测试时间：{displayDate(t.startAt)} — {displayDate(t.endAt)}</div><div>招募人数：{count('signups',t.id)} / {t.capacity}</div>{a&&<div>已提交反馈：{rows('feedback').filter(f=>eq(f.test,t.id)&&eq(f.owner,me?.id)).length} 条</div>}</dl>{a&&<div className="mb-3 flex flex-wrap gap-2"><Badge>{a.review}</Badge><Badge>{a.participation}</Badge></div>}<Btn href={`/test/${t.id}`} icon="arrow">查看详情</Btn></div></article>})}</div>{!tests.length&&<div className={panel}><Empty title="暂时没有符合条件的活动">{tab==='我的测试'&&!me&&<Btn href={gate('/tests')}>登录</Btn>}</Empty></div>}</>
}
function Test({row:t}:{row:Row}) {
  const {rows,get,me,count,gate,save,act,flash}=useCommunity()
  const [apply,setApply]=useState(false)
  const p=get('products',t.product), status=statusOf(t), a=rows('applications').find(r=>eq(r.test,t.id)&&eq(r.owner,me?.id))
  const mine=rows('feedback').filter(f=>eq(f.test,t.id)&&eq(f.owner,me?.id))
  const steps=['报名申请','报名审核','参与测试','提交反馈','完成测试']
  const stage=a?.participation==='已完成'?4:mine.length?3:a?.participation==='测试中'?2:a?.review==='审核通过'?2:a?1:0
  const approved=a?.review==='审核通过', running=a?.participation==='测试中', finished=a?.participation==='已完成'
  return <>{back('/tests','产品内测 / 活动详情')}<div className="relative isolate mb-5 overflow-hidden rounded-xl border border-[#d8e5fb] bg-[#edf4ff] px-5 py-7 sm:px-8 sm:py-9"><div className="absolute inset-y-0 right-0 -z-10 hidden w-[49%] md:block"><HeroArt/></div><div className="max-w-[700px]"><div className="mb-3 flex items-center gap-2"><ProductIcon icon={p?.icon}/><b className="text-sm text-brand">{p?.name}</b><Badge>{status}</Badge></div><h1 className="text-3xl font-black tracking-tight sm:text-[38px]">{t.title}</h1><p className="mt-3 text-sm leading-7 text-muted">{t.body}</p><div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted"><Badge>官方</Badge> 国高产品团队（演示） · {displayDate(t.createdAt)}</div></div></div>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_328px]"><div className="space-y-4"><section className={`${panel} p-5 sm:p-7`}><SectionTitle title="内测参与流程" english="BETA JOURNEY"/><ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">{steps.map((s,i)=><li key={s} aria-current={stage===i?'step':undefined} className={`grid gap-2 rounded-lg border p-3 text-sm font-bold ${i<=stage?'border-[#cbdffc] bg-[#f0f6ff] text-brand':'border-line bg-canvas text-muted'}`}><span className="font-mono text-xs">{i<stage?'✓':`0${i+1}`}</span>{s}</li>)}</ol></section>
    <section className={`${panel} p-5 sm:p-7`}><h2 className="mb-4 text-xl font-extrabold">测试内容与任务</h2>{[['活动背景',t.body],['测试目标',t.goal],['参与要求',t.requirements],['任务清单',t.tasks],['使用说明及反馈要求',t.instructions]].map(([l,text])=>text&&<div key={l} className="mb-5 border-b border-line pb-4 last:mb-0 last:border-0"><h3 className="mb-2 text-base font-extrabold">{l}</h3><Rich body={text}/></div>)}</section>
    {mine.length>0&&<section className={`${panel} p-5`}><h2 className="font-extrabold">我的测试反馈</h2>{mine.map(f=><Link key={f.id} href={`/feedback/${f.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 text-sm font-bold hover:text-brand">{f.title}<Badge>{f.status}</Badge></Link>)}</section>}</div>
    <aside className={`${panel} p-5`}><h2 className="mb-4 text-lg font-extrabold">活动信息</h2><div className="space-y-3 text-sm text-muted"><p><b className="text-ink">报名时间</b><br/>{displayDate(t.openAt)} — {displayDate(t.closeAt)}</p><p><b className="text-ink">测试时间</b><br/>{displayDate(t.startAt)} — {displayDate(t.endAt)}</p><p><b className="text-ink">已报名 / 计划招募</b><br/>{count('signups',t.id)} / {t.capacity} 人</p><progress aria-label="报名进度" className="h-2 w-full accent-brand" value={Math.min(count('signups',t.id),t.capacity)} max={t.capacity}/></div>
      <div className="mt-4 grid gap-2 border-t border-line pt-4">{!a&&status==='招募中'&&(me?<Btn kind="primary" onClick={()=>setApply(true)} icon="plus">立即报名</Btn>:<Btn kind="primary" href={gate(`/test/${t.id}`)}>登录后报名</Btn>)}{!a&&status!=='招募中'&&<Badge>报名已截止</Badge>}
      {a&&<><div className="flex flex-wrap gap-2"><Badge>{a.review}</Badge><Badge>{a.participation}</Badge></div>{a.decision&&<p className="text-sm leading-6 text-muted">审核说明：{a.decision}</p>}{approved&&a.participation==='未开始'&&['招募中','进行中'].includes(status)&&<Btn kind="primary" icon="flask" onClick={()=>void act('participate',a.id,{participation:'测试中'},'测试已开始')}>开始测试</Btn>}{(running||finished)&&<>{t.website&&<a href={t.website} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line text-sm font-bold"><Icon name="link" size={16}/>打开测试入口</a>}<Btn kind="primary" href={`/suggest?test=${t.id}`} icon="message">提交测试反馈</Btn>{running&&mine.length>0&&<Btn onClick={()=>void act('participate',a.id,{participation:'已完成'},'测试已完成')}>标记为完成</Btn>}</>}</>}</div>
    </aside></div>
    {apply&&<Modal title="报名参与内测" onClose={()=>setApply(false)}><p className="mb-4 text-sm text-muted">报名账号：{me?.name} · {t.requiresReview?'提交后等待官方审核':'无需人工审核'}</p><Form fields={[{name:'identity',label:'用户身份',options:identities,required:true,initial:me?.identity},{name:'institution',label:'院校或机构',required:true,initial:me?.institution},{name:'used',label:'使用过该产品',type:'checkbox'},{name:'contact',label:'联系方式（选填，仅官方可见）'},area('body','报名理由',undefined,true)]} submit="提交报名" cancel={()=>setApply(false)} onSave={async f=>{await save('apply',t.id,f);flash('报名已提交');setApply(false)}}/></Modal>}
  </>
}

function FeedbackList({mine=false}:{mine?:boolean}) {
  const {rows,me,gate,count}=useCommunity()
  const [tab,setTab]=useState('全部反馈'),[prod,setProd]=useState(''),[status,setStatus]=useState(''),[test,setTest]=useState(''),[q,setQ]=useState(''),[sort,setSort]=useState('最新提交')
  let cases=rows('feedback').filter(f=>(mine?eq(f.owner,me?.id):f.visibility==='公开')&&(tab==='全部反馈'||f.type===tab)&&(!prod||eq(f.product,prod))&&(!status||f.status===status)&&(!test||eq(f.test,test))&&match(f,q))
  if(sort==='最多支持')cases=[...cases].sort((a,b)=>count('supports',b.id)-count('supports',a.id))
  return <>{!mine&&<Head eyebrow="PRODUCT CO-CREATION" title="产品反馈" text="从问题受理到方案上线，每一个公开处理节点都来自真实的反馈记录。"><div className="flex flex-wrap gap-2"><Btn href={gate('/profile/feedback')}>我的反馈</Btn><Btn kind="primary" icon="plus" href={gate('/suggest')}>提交反馈</Btn></div></Head>}<div className={`grid gap-4 ${mine?'':'lg:grid-cols-[minmax(0,1fr)_304px]'}`}><section className={panel}><Tabs values={['全部反馈',...feedbackTypes]} value={tab} onChange={setTab}/><div className="flex flex-wrap gap-2 border-b border-line p-3"><input aria-label="搜索反馈" className={`${field} !w-auto max-w-full`} value={q} onChange={e=>setQ(e.target.value)} placeholder="搜索标题或编号"/><Pick label="所属产品" value={prod} onChange={setProd} options={filterOpts('全部产品',rows('products'))}/><Pick label="处理状态" value={status} onChange={setStatus} options={[{value:'',label:'全部状态'},...feedbackStates]}/><Pick label="关联活动" value={test} onChange={setTest} options={filterOpts('全部活动',rows('tests').filter(t=>t.status!=='草稿'))}/><Pick label="排序" value={sort} onChange={setSort} options={['最新提交','最多支持']}/></div>
  {cases.length?<div className="divide-y divide-line">{cases.map(f=><FeedbackRow key={f.id} row={f}/>)}</div>:<Empty title="暂无相关反馈"/>}</section>{!mine&&<aside><ProgressRail/></aside>}</div></>
}
function FeedbackRow({row:f}:{row:Row}) {
  const {me,get,rows,count,act,gate,reacted}=useCommunity()
  const voted=reacted('support',f.id), official=rows('feedback-replies').some(r=>eq(r.feedback,f.id)&&r.official)
  return <article className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 text-sm text-muted"><Badge>{f.status}</Badge><Badge tone="violet">{f.type}</Badge><span>{get('products',f.product)?.name}</span>{official&&<Badge>官方已回复</Badge>}</div><Link href={`/feedback/${f.id}`} className="mt-2 block text-base font-extrabold hover:text-brand">{f.title}</Link><p className="mt-1 line-clamp-1 text-sm leading-6 text-muted">{f.body}</p><p className="mt-2 text-sm text-muted">{f.author} · {displayDate(f.createdAt)} · 更新于 {displayDate(f.updatedAt)}</p></div>{f.visibility==='公开'&&(me?<Btn icon="heart" pressed={voted} onClick={()=>void act('reaction',f.id,{kind:'support'})}>{count('supports',f.id)} 支持</Btn>:<Btn icon="heart" href={gate(`/feedback/${f.id}`)}>{count('supports',f.id)} 支持</Btn>)}</article>
}
function Suggest() {
  const {rows,get,me,save,go,flash}=useCommunity()
  const q=useQuery()
  const t=get('tests',q.get('test'))
  const [picked,setPicked]=useState('')
  const type=picked||(t?'测试反馈':'功能建议')
  const tests=rows('tests').filter(r=>rows('applications').some(a=>eq(a.test,r.id)&&eq(a.owner,me?.id)&&a.review==='审核通过'&&['测试中','已完成'].includes(a.participation)))
  return <div className="mx-auto max-w-3xl">{back('/feedback','返回反馈广场')}<Head eyebrow="SHARE PRODUCT FEEDBACK" title="提交产品反馈" text="提供清楚的场景、预期和实际结果，帮助官方更快判断问题与下一步。"/>{box(<Form key={q.toString()} fields={[
    {name:'type',label:'反馈类型',options:feedbackTypes,required:true,initial:type},{name:'product',label:'所属产品',options:opts(rows('products').filter(p=>p.active)),required:true,initial:t?.product},
    {name:'title',label:'反馈标题',required:true},{name:'visibility',label:'可见范围',options:['公开','仅本人及官方可见'],initial:'公开',required:true},
    {name:'test',label:'关联测试活动',options:opts(tests),initial:t?.id,required:type==='测试反馈'},area('body','详细描述',undefined,true),
    ...feedbackFields[type].map((label,index)=>({name:`${type}-${index}`,label})),
  ]} onValue={(name,value)=>{if(name==='type'&&value)setPicked(value)}} submit="提交反馈" cancel={()=>go('/feedback')} onSave={async f=>{const details=Object.fromEntries(feedbackFields[type].map((label,i)=>[label,f[`${type}-${i}`]]));const r=await save('feedback',undefined,{...f,details});flash('反馈已提交');go(`/feedback/${r.id}`)}}/>)}</div>
}

export function FeedbackDetail({row:f,staffView=false}:{row:Row;staffView?:boolean}) {
  const {rows,me,get,save,act,flash,gate,count,reacted}=useCommunity()
  const [revision,setRevision]=useState(0)
  const replies=rows('feedback-replies').filter(r=>eq(r.feedback,f.id)).reverse()
  const visibleHistory=f.history??[]
  const voted=reacted('support',f.id)
  return <>{back(staffView?'/manage/feedback':'/feedback',staffView?'反馈管理 / 处理详情':'产品反馈 / 反馈详情')}
  <section className={`${panel} mb-4 p-5 sm:p-8`}><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-sm font-bold text-brand">{f.number}</span><Badge>{f.status}</Badge><Badge tone="violet">{f.type}</Badge></div><h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{f.title}</h1><div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted"><Avatar name={f.author}/><b className="text-ink">{f.author}</b><span>· {get('products',f.product)?.name} · {displayDate(f.createdAt)}</span><span>· {f.visibility}</span></div>{f.status==='已完成'&&<div className="mt-4 flex gap-2 rounded-lg border border-[#bfe4d6] bg-[#eaf9f2] p-3 text-sm font-bold text-[#14654c]"><Icon name="check"/>{f.version?`这份反馈已推动 ${f.version} 的优化。`:'这份反馈已完成处理，感谢参与产品共创。'}</div>}</section>
  <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_310px]"><div className="space-y-4">
    <section className={`${panel} p-5 sm:p-7`}><h2 className="mb-3 text-xl font-extrabold">用户反馈内容</h2><Rich body={f.body??''}/>{f.details&&<div className="mt-4 rounded-lg bg-canvas p-4"><Rich body={f.details}/></div>}{f.test&&<Link href={`/test/${f.test}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand"><Icon name="flask" size={16}/>{get('tests',f.test)?.title??'关联内测活动'}</Link>}</section>
    <section className={`${panel} p-5 sm:p-7`}><SectionTitle title="官方处理进度" english="PROGRESS TIMELINE"/><ol className="mt-5 ml-2 border-l-2 border-[#d6e4ff] pl-5">{visibleHistory.map((h:Row,i:number)=><li key={h.id??i} className="relative pb-5 last:pb-0"><span className={`absolute top-2 -left-[27px] size-3 rounded-full border-2 border-white ring-1 ring-[#a9c4fa] ${i===visibleHistory.length-1?'bg-brand':'bg-[#9dbbf1]'}`}/><div className="flex flex-wrap items-center gap-2 text-sm text-muted"><Badge>{h.status}</Badge>{h.status!=='待处理'&&<Badge tone="blue">官方</Badge>}<span>{h.author} · {displayDate(h.at)}</span>{h.version&&<Badge>{h.version}</Badge>}</div><div className="mt-2"><Rich body={h.body??''}/></div></li>)}</ol></section>
    <section className={`${panel} p-5 sm:p-7`}><h2 className="mb-4 text-xl font-extrabold">后续沟通</h2>{replies.map(r=><div key={r.id} className={`mb-2 rounded-lg border border-line p-3 ${r.official?'bg-[#edf4ff]':''}`}><p className="mb-2 flex flex-wrap items-center gap-2 text-sm"><b>{r.author}</b>{r.official&&<Badge>官方</Badge>}<span className="text-muted">{displayDate(r.createdAt)}</span></p><Rich body={r.body}/></div>)}{!replies.length&&<p className="mb-4 text-sm text-muted">暂无补充说明。</p>}{(staffView||eq(f.owner,me?.id))&&<Form key={revision} fields={[area('body',staffView?'官方回复':'补充说明',undefined,true)]} submit={staffView?'发送官方回复':'发送补充说明'} onSave={async fields=>{await save('feedback-reply',f.id,fields);setRevision(revision+1);flash('回复已发送')}}/>}</section>
  </div><aside className="space-y-4"><section className={`${panel} p-5`}><h2 className="mb-3 text-lg font-extrabold">{staffView?'更新处理进度':'共创详情'}</h2><p className="mb-2 text-sm text-muted">更新日期：{displayDate(f.updatedAt)}</p>{staffView?<Form key={`${f.id}-${f.updatedAt}`} fields={[{name:'status',label:'处理状态',options:feedbackStates,initial:f.status,required:true},{name:'priority',label:'优先级',options:['低','中','高'],initial:f.priority,required:true},{name:'assignee',label:'负责人',initial:f.assignee},{name:'version',label:'关联版本',initial:f.version},{name:'targetAt',label:'计划解决时间',type:'datetime-local',initial:f.targetAt},area('body','公开处理说明',undefined,true),area('notes','内部备注 · 仅后台可见',f.notes)]} submit="发布处理进度" onSave={async fields=>{await save('progress',f.id,fields);flash('进度已发布并通知提交者')}}/>:f.visibility==='公开'&&(me?<Btn kind={voted?'secondary':'primary'} icon="heart" pressed={voted} onClick={()=>void act('reaction',f.id,{kind:'support'})}>{voted?'已支持':f.type==='产品问题'?'我也遇到了':'支持该建议'} · {count('supports',f.id)}</Btn>:<Btn kind="primary" icon="heart" href={gate(`/feedback/${f.id}`)}>登录后支持 · {count('supports',f.id)}</Btn>)}</section>{!staffView&&<ProgressRail/>}</aside></div></>
}

function Messages() {
  const {rows,act,go}=useCommunity()
  const [tab,setTab]=useState('全部消息')
  const records=rows('notifications').filter(n=>tab==='全部消息'||n.kind===tab)
  return <><Head eyebrow="INBOX" title="消息中心" text="查看讨论回复、内测审核结果和官方反馈进度。"><Btn onClick={()=>void act('read-all',undefined,{},'已全部标记为已读')}>全部标为已读</Btn></Head><section className={panel}><Tabs values={['全部消息','回复我的','点赞与支持','官方通知','内测通知','反馈进展']} value={tab} onChange={setTab}/>{records.length?records.map(n=><div key={n.id} className={`flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 last:border-b-0 ${n.read?'':'bg-[#f3f7ff]'}`}><button className="min-h-11 text-left" onClick={async()=>{if(!n.read)await act('read',n.id);go(n.url)}}><div className="flex flex-wrap items-center gap-2"><b className="text-sm">{n.title}</b>{!n.read&&<Badge tone="blue">未读</Badge>}<span className="text-sm text-muted">{displayDate(n.createdAt)}</span></div><p className="mt-1 text-sm text-muted">{n.body}</p></button>{!n.read&&<Btn kind="plain" onClick={()=>void act('read',n.id)}>标为已读</Btn>}</div>):<Empty title="暂无消息" text="新的社区动态会在这里出现。"/>}</section></>
}

function Profile({id}:{id?:string}) {
  const {rows,me,save,flash,count}=useCommunity()
  const links=[['我的帖子','posts'],['我的回复','replies'],['我的收藏','saved'],['我的圈子','circles'],['我的测试','tests'],['我的反馈','feedback'],['个人资料','info']]
  const active=id??'posts'
  const myPosts=rows('posts').filter(r=>eq(r.owner,me?.id)&&r.status!=='已删除')
  const myReplies=rows('replies').filter(r=>eq(r.owner,me?.id)&&!r.hidden)
  const saved=rows('posts').filter(r=>rows('reactions').some(a=>eq(a.owner,me?.id)&&a.kind==='save'&&eq(a.target,r.id)))
  const stats=[['帖子',myPosts.length],['回复',myReplies.length],['获赞',myPosts.reduce((s,r)=>s+count('likes',r.id),0)],['圈子',rows('memberships').filter(r=>eq(r.owner,me?.id)).length],['内测',rows('applications').filter(r=>eq(r.owner,me?.id)).length],['反馈',rows('feedback').filter(r=>eq(r.owner,me?.id)).length]]
  return <><Head eyebrow="RESEARCH PROFILE" title={me?.name??'个人中心'} text={`${me?.identity??''} · ${me?.institution||'暂无机构'} · 加入于 ${displayDate(me?.createdAt)}${me?.bio?` · ${me.bio}`:''}`}><Avatar name={me?.name} official={me?.role==='staff'}/></Head><div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-6">{stats.map(([title,n])=><div className={`${panel} p-3 text-center text-sm text-muted`} key={title}><b className="block text-xl text-ink">{n}</b>{title}</div>)}</div><nav aria-label="个人中心菜单" className={`${panel} mb-4 flex flex-wrap gap-1 px-3`}>{links.map(([l,v])=><Link key={v} href={`/profile/${v}`} aria-current={v===active?'page':undefined} className={`inline-flex min-h-11 items-center border-b-2 px-2 text-sm font-bold ${v===active?'border-brand text-brand':'border-transparent text-muted'}`}>{l}</Link>)}</nav>
    {active==='feedback'?<FeedbackList mine/>:active==='circles'?<CircleList mine/>:active==='tests'?<Tests mine/>:active==='info'?box(<Form fields={[{name:'name',label:'昵称',initial:me?.name,required:true},{name:'identity',label:'身份',options:identities,initial:me?.identity,required:true},{name:'institution',label:'所属机构',initial:me?.institution},area('bio','个人简介',me?.bio)]} submit="保存资料" onSave={async f=>{await save('profile',undefined,f);flash('个人资料已保存')}}/>):active==='replies'?<section className={panel}>{myReplies.length?myReplies.map(r=><Link key={r.id} href={`/post/${r.post}#discussion`} className="block border-b border-line p-4 text-sm hover:text-brand">{r.body} · {displayDate(r.createdAt)}</Link>):<Empty title="还没有回复"/>}</section>:<div className={panel}><PostList posts={active==='saved'?saved:myPosts}/></div>}</>
}
function Search() {
  const params=useQuery()
  return <SearchResults key={params.get('q')??''} initial={params.get('q')??''}/>
}
function SearchResults({initial}:{initial:string}) {
  const {rows}=useCommunity()
  const [keyword,setKeyword]=useState(initial)
  const q=keyword.trim()
  const groups=[['讨论','posts','post'],['产品圈子','circles','circle'],['内测活动','tests','test'],['反馈','feedback','feedback']] as const
  return <><Head eyebrow="COMMUNITY SEARCH" title="全站搜索" text="在公开的讨论、圈子、内测及反馈中查找关键词。"/><input aria-label="搜索关键词" className={`${field} mb-4`} value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="输入关键词，例如：文献"/>{!q?<div className={panel}><Empty title="输入关键词开始搜索"/></div>:<div className="grid gap-4 md:grid-cols-2">{groups.map(([label,key,path])=>{const found=rows(key).filter(r=>match(r,q)&&(key==='posts'?r.status==='公开':key==='tests'?!['草稿','已取消'].includes(r.status):key==='feedback'?r.visibility==='公开':r.active));return <section className={`${panel} p-4`} key={key}><SectionTitle title={`${label} · ${found.length}`}/>{found.length?found.map(r=><Link className="flex min-h-11 items-center border-b border-line text-sm font-bold last:border-0 hover:text-brand" key={r.id} href={`/${path}/${r.id}`}>{r.title??r.name}</Link>):<p className="mt-3 text-sm text-muted">未找到匹配结果。</p>}</section>})}</div>}</>
}
