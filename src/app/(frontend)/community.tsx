'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Domain } from '@/lib/community-model'
import { testState } from '@/lib/community-model'
import { Avatar, Badge, Btn, Empty, field, panel, ProductIcon, SectionTitle, Tabs, eq, displayDate, type Row, type Snapshot } from './community-ui'
import { HeroArt, Icon } from './visuals'
import { PublicView } from './public-views'
import { Manage } from './manage'

type Env = {
  me:Row|null; data:Snapshot|null; rows:(key:Domain)=>Row[]; get:(key:Domain,id:unknown)=>Row|undefined; count:(key:string,id:unknown)=>number;
  save:(action:string,id?:unknown,fields?:Record<string,any>)=>Promise<{id?:string}>; act:(action:string,id?:unknown,fields?:Record<string,any>,message?:string)=>Promise<boolean>;
  gate:(path:string)=>string; go:(path:string)=>void; reacted:(kind:string,id:unknown)=>boolean; flash:(message:string)=>void
}
const EnvContext=createContext<Env|null>(null)
export const useCommunity=()=>useContext(EnvContext)!
export const nav=[['首页','/'],['社区广场','/square'],['产品圈子','/circles'],['产品内测','/tests'],['产品反馈','/feedback']]
const catIcons:Record<string,string>={'使用求助':'help','经验分享':'book','产品讨论':'message','产品建议':'light','官方公告':'megaphone'}

export default function Community({initial, snapshot=null}:{initial:string[];snapshot?:Snapshot|null}) {
  const router=useRouter()
  const [data,setData]=useState<Snapshot|null>(snapshot),[error,setError]=useState(snapshot?.error??''),[notice,setNotice]=useState('')
  const route=initial[0]??'home'
  const refresh=useCallback(async()=>{
    const response=await fetch('/api/community',{cache:'no-store'})
    const next=await response.json()
    if(!response.ok)throw new Error(next.error??'无法连接社区服务。')
    setData(next);setError('')
    return next as Snapshot
  },[])
  useEffect(()=>{
    let live=true
    const load=()=>refresh().catch(e=>{if(live)setError(e.message)})
    if(!snapshot||snapshot.error) void load()
    const visit=()=>{if(document.visibilityState==='visible')void load()}
    document.addEventListener('visibilitychange',visit)
    return()=>{live=false;document.removeEventListener('visibilitychange',visit)}
  },[refresh,snapshot])
  useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),3600);return()=>clearTimeout(t)},[notice])
  const rows=(key:Domain)=>data?.records?.[key]??[]
  const me=data?.me??null
  const save:Env['save']=async(action,id,fields={})=>{
    const payload=['login','register'].includes(action)?{action,...fields}:{action,id,fields}
    const r=await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
    const result=await r.json()
    if(!r.ok)throw new Error(result.error??'操作失败。')
    await refresh().catch(e=>setError(e.message))
    return result
  }
  const env:Env={data,me,rows,get:(key,id)=>rows(key).find(r=>eq(r.id,id)),count:(key,id)=>data?.counts?.[key]?.[String(id)]??0,save,
    act:async(action,id,fields,message)=>{try{await save(action,id,fields);if(message)setNotice(message);return true}catch(e){setNotice(e instanceof Error?e.message:'操作失败。');return false}},
    gate:path=>me?path:`/login?next=${encodeURIComponent(path)}`,go:path=>router.push(path),
    reacted:(kind,id)=>rows('reactions').some(r=>eq(r.owner,me?.id)&&r.kind===kind&&eq(r.target,id)),flash:setNotice}
  return <EnvContext.Provider value={env}><div className="min-h-screen bg-canvas text-ink">
    {route==='manage'?null:<Header route={route}/>}
    {error&&<div role="alert" className="mx-auto mt-4 flex max-w-[1280px] flex-wrap items-center gap-3 rounded-lg border border-[#f7c9c9] bg-[#fff3f3] px-4 py-2 text-sm text-[#8f2332]">{error}<Btn onClick={()=>void refresh().catch(e=>setError(e.message))}>重试</Btn></div>}
    {route==='manage'?<Manage id={initial[1]}/>:<main className="mx-auto w-full max-w-[1312px] px-4 pb-12 pt-5 sm:px-6 sm:pt-6 2xl:px-4">
      {!data&&!error&&route!=='home'&&route!=='login'?<div className={panel}><Empty title="正在连接科研社区" text="正在读取共享数据，请稍候。"/></div>:route==='home'?<Home/>:<PublicView key={initial.join('/')} route={route} id={initial[1]}/>}
    </main>}
    {route!=='manage'&&<footer className="border-t border-line bg-white"><div className="mx-auto flex max-w-[1312px] flex-wrap items-center justify-between gap-3 px-6 py-6 text-sm text-muted"><span>国高 · 科研用户社区　/　比赛演示环境</span><Link href="/manage" className="inline-flex min-h-11 items-center gap-2 font-bold hover:text-brand"><Icon name="lock" size={15}/> 社区管理后台</Link></div></footer>}
    {notice&&<div role="status" className="fixed bottom-5 right-5 z-50 max-w-[calc(100%-2.5rem)] rounded-lg bg-[#162544] px-5 py-3 text-sm font-bold text-white shadow-lg">{notice}</div>}
  </div></EnvContext.Provider>
}

function Header({route}:{route:string}) {
  const {me,rows,gate,act,go}=useCommunity()
  const [menu,setMenu]=useState('')
  const [q,setQ]=useState('')
  const unread=rows('notifications').filter(r=>!r.read).length
  const active=({home:'/',square:'/square',post:'/square',compose:'/square',circles:'/circles',circle:'/circles',tests:'/tests',test:'/tests',feedback:'/feedback',suggest:'/feedback'} as Record<string,string>)[route]
  function search(e:FormEvent){e.preventDefault(); if(q.trim()){setMenu('');go(`/search?q=${encodeURIComponent(q.trim())}`)}}
  const items=(kind:string,content:ReactNode)=><div onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.parentElement?.querySelector('button')?.focus();setMenu('')}}} className={`absolute right-0 top-[calc(100%+.5rem)] z-40 w-56 p-2 ${panel} ${menu===kind?'':'hidden'}`}>{content}</div>
  const menuLink='flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold hover:bg-[#edf4ff] hover:text-brand'
  return <header className="sticky top-0 z-30 border-b border-line bg-white">
    <div className="mx-auto flex min-h-[66px] max-w-[1312px] items-center gap-4 px-4 sm:px-6 lg:gap-8 2xl:px-4">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="国高科研用户社区首页"><span className="grid size-9 place-items-center rounded-[10px] bg-brand text-white"><Icon name="logo" size={23}/></span><span><strong className="block whitespace-nowrap text-[15px] leading-5 font-extrabold">国高<span className="mx-0.5 text-brand">·</span>科研用户社区</strong><span className="hidden font-mono text-xs leading-4 font-bold tracking-[.11em] text-muted min-[360px]:block">GUOGAO COMMUNITY</span></span></Link>
      <nav aria-label="主导航" className="hidden min-h-[66px] items-stretch gap-5 lg:flex xl:gap-7">{nav.map(([label,href])=><Link key={href} href={href} aria-current={active===href?'page':undefined} className={`inline-flex items-center border-b-2 pt-[2px] text-sm font-bold whitespace-nowrap ${active===href?'border-brand text-brand':'border-transparent text-muted hover:text-brand'}`}>{label}</Link>)}</nav>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <form onSubmit={search} className="hidden h-10 w-37 items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 text-muted md:flex xl:w-43"><Icon name="search" size={16}/><input aria-label="全站搜索" value={q} onChange={e=>setQ(e.target.value)} placeholder="搜索社区内容" className="w-full min-w-0 text-sm outline-none"/></form>
        <Link href="/search" aria-label="搜索" className="grid size-11 place-items-center text-muted md:hidden"><Icon name="search"/></Link>
        <div className="relative hidden sm:block"><button aria-label="国高产品矩阵" aria-expanded={menu==='matrix'} onClick={()=>setMenu(menu==='matrix'?'':'matrix')} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-canvas"><Icon name="grid"/></button>{items('matrix',rows('products').filter(r=>r.active).map(r=><a key={r.id} href={r.website} target="_blank" rel="noreferrer" className={menuLink}><Icon name={r.icon} size={16}/>{r.name}<Icon name="link" size={14}/></a>))}</div>
        <Link href={gate('/messages')} aria-label={`消息，${unread} 条未读`} className="relative grid size-11 place-items-center rounded-lg text-muted hover:bg-canvas"><Icon name="bell"/>{unread>0&&<span className="absolute top-1 right-1 min-w-4 rounded-full bg-[#c52747] px-1 text-center text-xs font-bold text-white">{unread}</span>}</Link>
        {me?<div className="relative"><button aria-label="用户菜单" aria-expanded={menu==='user'} onClick={()=>setMenu(menu==='user'?'':'user')} className="flex min-h-11 min-w-11 items-center justify-center gap-1"><Avatar name={me.name} official={me.role==='staff'}/><span className="hidden sm:block"><Icon name="down" size={13}/></span></button>{items('user',<><Link href="/profile" onClick={()=>setMenu('')} className={menuLink}>个人中心</Link>{me.role==='staff'&&<Link href="/manage" className={menuLink}>管理后台</Link>}<button className={`w-full ${menuLink}`} onClick={async()=>{setMenu('');if(await act('logout'))go('/')}}>退出登录</button></>)}</div>:<Link href="/login" className="inline-flex min-h-11 items-center px-1 text-sm font-bold whitespace-nowrap text-muted hover:text-brand sm:px-2">登录</Link>}
        <div className="relative hidden min-[520px]:block"><button aria-expanded={menu==='publish'} onClick={()=>setMenu(menu==='publish'?'':'publish')} className="flex min-h-10 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-bold text-white hover:bg-[#1247b6]"><Icon name="plus" size={16}/>发布<Icon name="down" size={13}/></button>{items('publish',<><Link href={gate('/compose')} onClick={()=>setMenu('')} className={menuLink}><Icon name="pen"/>发布帖子</Link><Link href={gate('/suggest')} onClick={()=>setMenu('')} className={menuLink}><Icon name="message"/>提交产品反馈</Link></>)}</div>
      </div>
    </div>
    <nav aria-label="移动端主导航" className="flex flex-wrap justify-around gap-x-2 border-t border-line px-2 lg:hidden">{nav.map(([label,href])=><Link aria-current={active===href?'page':undefined} key={href} href={href} className={`inline-flex min-h-11 items-center border-b-2 px-0.5 text-sm font-bold ${active===href?'border-brand text-brand':'border-transparent text-muted'}`}>{label}</Link>)}</nav>
  </header>
}

function Home() {
  const { rows,get,count,gate }=useCommunity()
  const [cat,setCat]=useState(''),[tab,setTab]=useState('推荐')
  const circles=rows('circles').filter(c=>c.active)
  const categories=rows('categories').filter(c=>c.active)
  const subscribed=rows('memberships')
  let posts=rows('posts').filter(p=>p.status==='公开'&&(!cat||eq(p.category,cat)))
  if(tab==='官方回复')posts=posts.filter(p=>rows('replies').some(r=>eq(r.post,p.id)&&r.official&&!r.hidden))
  if(tab==='关注圈子')posts=posts.filter(p=>subscribed.some(m=>eq(m.circle,p.circle)))
  if(tab==='热门讨论')posts=[...posts].sort((a,b)=>(b.views??0)-(a.views??0))
  if(tab==='推荐')posts=[...posts].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||Number(b.featured)-Number(a.featured))
  return <>
    <section className="relative isolate min-h-[254px] overflow-hidden rounded-[14px] border border-[#d9e6fc] bg-[#edf4ff]">
      <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[58%] sm:block"><HeroArt/></div>
      <div className="max-w-[680px] px-5 py-7 sm:px-10 lg:px-11 lg:py-8">
        <div className="mb-3 flex items-center gap-2.5 font-mono text-xs font-bold tracking-[.18em] text-[#2057be]"><span className="h-px w-6 bg-[#6e9af0]"/>GUOGAO COMMUNITY <span className="tracking-normal text-muted">/</span> 科研共创空间</div>
        <h1 className="text-[32px] leading-tight font-black tracking-[-.045em] sm:text-[42px] lg:text-[47px]">国高<span className="mx-0.5 text-brand">·</span>科研用户社区</h1>
        <p className="mt-2 text-lg font-extrabold tracking-tight text-[#2553a4]">让每一份反馈，推动产品进步。</p>
        <p className="mt-2 text-sm leading-6 text-muted">交流科研实践，参与产品内测，与我们一起把科研工具做得更好。</p>
        <div className="mt-5 flex flex-wrap items-center gap-2 sm:gap-3"><Btn kind="primary" icon="pen" href={gate('/compose')}>发布帖子</Btn><Btn icon="message" href={gate('/suggest')}>提交反馈</Btn><Link href="/tests" className="inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold text-brand hover:underline"><Icon name="flask" size={17}/>参与产品内测 <Icon name="arrow" size={16}/></Link></div>
      </div>
      <div className="pointer-events-none absolute right-4 bottom-3 hidden rounded-full border border-[#c1d3f5] bg-[#f4f8ff] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#466492] xl:block">01 / RESEARCH IN PRACTICE</div>
    </section>

    <section className="mt-6 space-y-3">
      <SectionTitle title="产品圈子" english="PRODUCT CIRCLES"><Link href="/circles" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-muted hover:text-brand">全部圈子 <Icon name="arrow" size={16}/></Link></SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{circles.slice(0,5).map(c=><Link key={c.id} href={`/circle/${c.id}`} className={`group min-w-0 p-3.5 transition-colors hover:border-[#a9c5fa] ${panel}`}>
        <div className="flex items-center gap-2.5"><ProductIcon icon={get('products',c.product)?.icon}/><div className="min-w-0"><h3 className="truncate text-sm font-extrabold sm:text-[15px]">{c.name}</h3><p className="mt-0.5 truncate text-sm text-muted">{c.body}</p></div></div>
        <div className="mt-3 flex items-center justify-between gap-1 border-t border-line pt-2.5 text-sm text-muted"><span className="inline-flex items-center gap-1.5"><Icon name="users" size={15}/>{count('members',c.id)} 位成员</span><Icon name="arrow" size={16}/></div>
      </Link>)}</div>
    </section>

    <div className="mt-6 grid items-start gap-4 lg:grid-cols-[190px_minmax(0,1fr)_284px] xl:grid-cols-[208px_minmax(0,1fr)_304px] xl:gap-5">
      <aside className={`${panel} p-3`}><h2 className="px-2.5 pt-1.5 pb-2 text-[15px] font-extrabold">内容分类</h2><div className="flex flex-wrap gap-1 lg:grid">
        {[{id:'',name:'全部内容'},...categories].map(c=><button key={c.id} type="button" aria-pressed={eq(cat,c.id)} onClick={()=>setCat(String(c.id))} className={`flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-bold ${eq(cat,c.id)?'bg-[#eaf2ff] text-brand':'text-muted hover:bg-canvas'}`}><Icon name={catIcons[c.name]??'grid'} size={17}/>{c.name}{eq(cat,c.id)&&<span className="ml-auto hidden size-1.5 rounded-full bg-brand lg:block"/>}</button>)}
        <Link href={gate('/profile/circles')} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm font-bold text-muted hover:bg-canvas lg:mt-1 lg:border-t lg:border-line"><Icon name="users" size={17}/>我的圈子</Link></div>
      </aside>
      <section aria-label="社区帖子" className={panel}>
        <div className="flex items-center justify-between gap-2 px-4 pt-3 sm:px-5"><h2 className="text-lg font-extrabold">社区动态</h2><Link href="/square" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-muted hover:text-brand">进入广场<Icon name="arrow" size={15}/></Link></div>
        <Tabs values={['推荐','最新发布','热门讨论','官方回复','关注圈子']} value={tab} onChange={setTab}/>
        <PostList posts={posts.slice(0,8)}/>
      </section>
      <Rail/>
    </div>
  </>
}

export function PostList({posts}:{posts:Row[]}) {
  return posts.length?<div className="divide-y divide-line">{posts.map(post=><PostRow key={post.id} post={post}/>)}</div>:<Empty title="暂时没有帖子" text="切换分类查看其他讨论，或分享你的第一个问题。"/>
}
export function PostRow({post:p}:{post:Row}) {
  const {rows,get,count,act,reacted,me,gate}=useCommunity()
  const replies=rows('replies').filter(r=>eq(r.post,p.id)&&!r.hidden)
  const circle=get('circles',p.circle),category=get('categories',p.category)
  return <article className="px-4 py-4 sm:px-5">
    <div className="mb-2.5 flex flex-wrap items-center gap-2 text-sm text-muted"><Avatar name={p.author} official={p.official}/><span className="font-bold text-ink">{p.author}</span>{p.official&&<Badge>官方</Badge>}<span aria-hidden="true">·</span><time>{displayDate(p.createdAt)}</time><div className="flex flex-wrap items-center gap-1.5 lg:ml-auto">{circle&&<Link href={`/circle/${circle.id}`} className="text-sm font-bold text-brand hover:underline">{circle.name}</Link>}{category&&<Badge>{category.name}</Badge>}</div></div>
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">{p.pinned&&<Badge>置顶</Badge>}{p.featured&&<Badge>精华</Badge>}{p.solution&&<Badge>已解决</Badge>}{!p.solution&&replies.some(r=>r.official)&&<Badge>官方已回复</Badge>}{p.status!=='公开'&&<Badge>{p.status}</Badge>}<Link href={`/post/${p.id}`} className="text-[16px] leading-6 font-extrabold hover:text-brand">{p.title}</Link></div>
    <p className="mt-1.5 line-clamp-1 text-sm leading-6 text-muted">{p.body}</p>
    <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted"><span className="inline-flex items-center gap-1.5" aria-label={`浏览 ${p.views??0}`}><Icon name="eye" size={16}/>{p.views??0}</span><button aria-pressed={reacted('like',p.id)} aria-label={`点赞 ${count('likes',p.id)}`} onClick={()=>me?void act('reaction',p.id,{kind:'like'}):location.assign(gate(`/post/${p.id}`))} className={`inline-flex min-h-11 items-center gap-1.5 hover:text-brand ${reacted('like',p.id)?'text-brand':''}`}><Icon name="heart" size={16}/>{count('likes',p.id)}</button><Link href={`/post/${p.id}#discussion`} className="inline-flex min-h-11 items-center gap-1.5 hover:text-brand" aria-label={`回复 ${replies.length}`}><Icon name="message" size={16}/>{replies.length}</Link><button type="button" className={`ml-auto grid size-11 place-items-center rounded-lg hover:bg-canvas ${reacted('save',p.id)?'text-brand':''}`} aria-label="收藏帖子" aria-pressed={reacted('save',p.id)} onClick={()=>me?void act('reaction',p.id,{kind:'save'},reacted('save',p.id)?'已取消收藏':'已收藏'):location.assign(gate(`/post/${p.id}`))}><Icon name="mark" size={17}/></button></div>
  </article>
}

function Rail() {
  const {rows,get,count}=useCommunity()
  const test=rows('tests').find(t=>testState({status:t.status,openAt:t.openAt,closeAt:t.closeAt,startAt:t.startAt,endAt:t.endAt})==='招募中')
  const hot=[...rows('posts')].filter(p=>p.status==='公开'&&!p.official).sort((a,b)=>b.views-a.views).slice(0,3)
  const news=rows('posts').filter(p=>p.status==='公开'&&p.official&&get('categories',p.category)?.name==='官方公告').slice(0,2)
  return <aside className="grid gap-4">
    <Side title="正在招募" icon="flask" href="/tests">{test?<div className="mt-2 rounded-lg border border-[#dfe8fb] bg-[#f0f5ff] p-3.5"><div className="flex items-center justify-between gap-2"><Badge tone="green">招募中</Badge><Icon name="flask" size={19}/></div><Link href={`/test/${test.id}`} className="mt-2 block text-sm leading-6 font-extrabold hover:text-brand">{test.title}</Link><p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{test.body}</p><p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><Icon name="users" size={15}/>{count('signups',test.id)} / {test.capacity} 人已报名</p><Link href={`/test/${test.id}`} className="mt-2 flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-brand text-sm font-bold text-white hover:bg-[#1247b6]">查看活动 <Icon name="arrow" size={15}/></Link></div>:<p className="py-3 text-sm text-muted">暂无招募活动，欢迎浏览内测历史。</p>}</Side>
    <Side title="热门讨论" icon="trend" href="/square">{hot.map((p,i)=><Link key={p.id} href={`/post/${p.id}`} className="flex min-h-11 items-center gap-2.5 border-b border-line py-2 text-sm leading-5 font-bold last:border-0 hover:text-brand"><b className="font-mono text-brand">0{i+1}</b><span className="line-clamp-1">{p.title}</span></Link>)}</Side>
    <Side title="官方公告" icon="megaphone" href="/square">{news.map(p=><Link key={p.id} href={`/post/${p.id}`} className="flex min-h-11 items-center gap-2 border-b border-line text-sm font-bold last:border-0 hover:text-brand">{p.title}</Link>)}</Side>
    <ProgressRail/>
  </aside>
}
export function Side({title,icon,href,children}:{title:string;icon:string;href?:string;children:ReactNode}) {
  return <section className={`${panel} px-3.5 py-2.5 sm:px-4`}><div className="flex min-h-10 items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-base font-extrabold"><span className="grid size-7 place-items-center rounded-md bg-[#eaf1ff] text-brand"><Icon name={icon} size={16}/></span>{title}</h2>{href&&<Link aria-label={`查看更多${title}`} href={href} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-canvas"><Icon name="arrow" size={16}/></Link>}</div>{children}</section>
}
export function ProgressRail() {
  const {rows,get,count}=useCommunity()
  const cases=rows('feedback').filter(f=>f.visibility==='公开'&&['已计划','处理中','已完成'].includes(f.status)).slice(0,4)
  return <Side title="产品共创进度" icon="trend" href="/feedback">{cases.length?cases.map(f=><Link key={f.id} href={`/feedback/${f.id}`} className="block border-b border-line py-2.5 text-sm last:border-0 hover:text-brand"><div className="flex flex-wrap items-center gap-2"><Badge>{f.status}</Badge><span className="text-muted">{get('products',f.product)?.name}</span></div><p className="mt-1.5 font-bold leading-6">{f.title}</p><p className="text-muted">{f.version||`${count('supports',f.id)} 人支持`}</p></Link>):<p className="py-3 text-sm text-muted">已计划、处理中和已完成的公开反馈将展示在这里。</p>}</Side>
}
