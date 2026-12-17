'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { activityStates, feedbackStates, feedbackTypes, participationStates, reviewStates, testState, type Domain } from '@/lib/community-model'
import { useCommunity } from './community'
import { Avatar, Badge, Btn, displayDate, Empty, eq, field, Form, type FormField, Modal, opts, panel, Pick, type Row, SectionTitle } from './community-ui'
import { FeedbackDetail, Login } from './public-views'
import { Icon } from './visuals'

const pages=[
  ['概览','工作台','dashboard','grid'],
  ['社区运营','板块 / 分类','categories','layers'],['社区运营','帖子管理','posts','file'],['社区运营','回复管理','replies','message'],['社区运营','圈子管理','circles','users'],['社区运营','圈子成员','memberships','user'],
  ['产品共创','测试活动管理','tests','flask'],['产品共创','报名与参与管理','applications','check'],['产品共创','产品反馈管理','feedback','trend'],
  ['基础配置','用户管理','users','users'],['基础配置','产品管理','products','spark'],
] as const
const selector=(name:string,label:string,options:FormField['options'],initial?:string,required=true):FormField=>({name,label,options,initial,required})
const input=(name:string,label:string,initial?:string|number,required=false,type='text'):FormField=>({name,label,initial,required,type})
const textarea=(name:string,label:string,initial?:string,required=false)=>input(name,label,initial,required,'textarea')
const status=(r:Row)=>testState({status:r.status,openAt:r.openAt,closeAt:r.closeAt,startAt:r.startAt,endAt:r.endAt})

export function Manage({id}:{id?:string}) {
  const {me,data,act,go,get}=useCommunity()
  if(!data)return <main className="mx-auto max-w-4xl p-6"><Empty title="正在校验管理权限" text="正在连接后端，请稍候。"><Btn href="/">返回社区</Btn></Empty></main>
  if(!me)return <main className="mx-auto max-w-[1100px] p-5"><Btn href="/" icon="back">返回社区</Btn><Login staffOnly/></main>
  if(me.role!=='staff')return <main className="mx-auto max-w-4xl p-6"><div className={panel}><Empty title="此账号没有管理权限" text="仅社区管理员可以查看管理工作台和操作业务记录。"><Btn href="/login?mode=staff" kind="primary">切换管理员账号</Btn><Btn href="/">返回社区</Btn></Empty></div></main>
  const section=id?.startsWith('f-')?'feedback':pages.some(p=>p[2]===id)?id!:'dashboard'
  const title=pages.find(p=>p[2]===section)?.[1]??'工作台'
  const detail = id?.startsWith('f-')?get('feedback',id.slice(2)):undefined
  return <div className="min-h-screen lg:grid lg:grid-cols-[222px_minmax(0,1fr)]">
    <aside className="bg-[#132340] px-3 py-4 text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
      <Link href="/manage" className="mb-5 flex items-center gap-2.5 px-2"><span className="grid size-9 place-items-center rounded-lg bg-brand"><Icon name="logo" size={23}/></span><span><b className="block text-[15px]">社区管理后台</b><span className="font-mono text-xs tracking-wider text-[#b8ccef]">GUOGAO OPERATIONS</span></span></Link>
      <nav aria-label="后台菜单" className="flex flex-wrap gap-1 lg:block">{['概览','社区运营','产品共创','基础配置'].map(group=><div key={group} className="contents lg:block lg:pb-3"><p className="hidden px-3 py-2 text-sm font-semibold text-[#bbcbe5] lg:block">{group}</p>{pages.filter(p=>p[0]===group).map(([,l,k,icon])=><Link key={k} href={k==='dashboard'?'/manage':`/manage/${k}`} aria-current={section===k?'page':undefined} className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-bold ${section===k?'bg-[#254779] text-white':'text-[#e1ebfa] hover:bg-[#203759]'}`}><Icon name={icon} size={17}/>{l}</Link>)}</div>)}</nav>
    </aside>
    <main className="min-w-0">
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-4 py-2 sm:px-6"><span className="text-sm font-bold text-muted">社区管理 / <b className="text-ink">{title}</b></span><div className="flex flex-wrap items-center gap-2 text-sm font-bold"><Avatar name={me.name} official/><span className="hidden sm:block">{me.name}</span><Btn href="/" kind="plain" icon="back">返回社区</Btn><Btn kind="plain" onClick={async()=>{if(await act('logout'))go('/login?mode=staff')}}>退出</Btn></div></header>
      <div className="mx-auto max-w-[1440px] p-4 sm:p-6">
        {detail?<FeedbackDetail row={detail} staffView/>:id?.startsWith('f-')?<Empty title="未找到反馈"/>:section==='dashboard'?<Dashboard/>:<Manager key={section} section={section as Domain} title={title}/>}
      </div>
    </main>
  </div>
}

function Dashboard() {
  const {rows,get}=useCommunity()
  const posts=rows('posts').filter(r=>r.status!=='已删除'),cases=rows('feedback'),apps=rows('applications')
  const now=Date.now(),localDay=(x:string|number)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai'}).format(new Date(x))
  const metrics:[string,number,string,string][]=[
    ['注册用户',rows('users').length,'users','users'],['帖子总数',posts.length,'file','posts'],['今日新增帖子',posts.filter(p=>localDay(p.createdAt)===localDay(now)).length,'pen','posts'],
    ['待处理反馈',cases.filter(f=>f.status==='待处理').length,'message','feedback'],['进行中的内测',rows('tests').filter(t=>status(t)==='进行中').length,'flask','tests'],['待审核报名',apps.filter(a=>a.review==='待审核').length,'clock','applications']]
  const trend=Array.from({length:7},(_,i)=>{const day=localDay(now-(6-i)*86400000);return [day.slice(5),posts.filter(r=>localDay(r.createdAt)===day).length] as const})
  return <><div className="mb-5"><p className="font-mono text-xs font-bold tracking-[.18em] text-brand">OPERATIONS OVERVIEW</p><h1 className="mt-2 text-3xl font-black">管理工作台</h1><p className="mt-2 text-sm text-muted">比赛演示环境 · 指标由当前社区记录计算。</p></div>
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">{metrics.map(([l,n,icon,path])=><Link href={`/manage/${path}`} key={l} className={`${panel} block p-4 hover:border-[#9fbaf4]`}><span className="grid size-8 place-items-center rounded-lg bg-[#ebf2ff] text-brand"><Icon name={icon}/></span><b className="mt-2 block text-2xl">{n}</b><span className="text-sm text-muted">{l}</span></Link>)}</div>
  <div className="mt-4 grid gap-4 xl:grid-cols-3"><Chart title="近七天发帖趋势" values={trend}/><Chart title="各产品反馈数量" values={rows('products').map(p=>[p.name,cases.filter(f=>eq(f.product,p.id)).length])}/><Chart title="反馈处理状态" values={feedbackStates.map(s=>[s,cases.filter(f=>f.status===s).length])}/></div>
  <div className="mt-4 grid gap-4 xl:grid-cols-2"><section className={`${panel} p-4`}><SectionTitle title="最新反馈"/>{cases.slice(0,5).map(f=><Link key={f.id} href={`/manage/f-${f.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line text-sm font-bold last:border-0 hover:text-brand">{f.title}<Badge>{f.status}</Badge></Link>)}</section><section className={`${panel} p-4`}><SectionTitle title="最新报名与待办"/>{apps.slice(0,5).map(a=><Link key={a.id} href="/manage/applications" className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line text-sm font-bold last:border-0 hover:text-brand">{a.author} · {get('tests',a.test)?.title}<Badge>{a.review}</Badge></Link>)}<Btn href="/manage/applications" icon="arrow">处理报名</Btn></section></div></>
}
function Chart({title,values}:{title:string;values:ReadonlyArray<readonly [string,number]>}) {
  const max=Math.max(1,...values.map(v=>v[1]))
  return <section className={`${panel} p-4`}><SectionTitle title={title}/><div className="mt-4 space-y-2">{values.map(([l,n])=><div key={l} className="grid grid-cols-[minmax(54px,auto)_1fr_25px] items-center gap-2 text-sm text-muted"><span>{l}</span><progress value={n} max={max} className="h-2 w-full accent-brand" aria-label={l}/><b className="text-right text-ink">{n}</b></div>)}</div></section>
}

function Manager({section,title}:{section:Domain;title:string}) {
  const {rows,get,count,act,save,flash}=useCommunity()
  const [search,setSearch]=useState(''),[filter,setFilter]=useState(''),[linked,setLinked]=useState(''),[page,setPage]=useState(0),[selected,setSelected]=useState<string[]>([])
  const [editor,setEditor]=useState<{action:string;title:string;row?:Row;fields:FormField[];alternate?:string}|null>(null)
  const [confirm,setConfirm]=useState<{title:string;run:()=>Promise<boolean>}|null>(null)
  const [detail,setDetail]=useState<Row|null>(null)
  const source=rows(section)
  const canCreate=['categories','products','circles','tests'].includes(section)
  const names=(key:Domain)=>opts(rows(key))
  const stateOptions=section==='feedback'?feedbackStates:section==='tests'?activityStates:section==='applications'?reviewStates:section==='posts'?['公开','草稿','隐藏','已删除']:section==='users'?['正常','已禁用']:['categories','products','circles'].includes(section)?['启用','停用']:[]
  const state=(r:Row)=>section==='tests'?status(r):section==='applications'?r.review:section==='users'?r.disabled?'已禁用':'正常':r.status??(r.active===undefined?'':r.active?'启用':'停用')
  const related:Domain|null=section==='applications'?'tests':section==='memberships'||section==='posts'?'circles':['feedback','tests','circles'].includes(section)?'products':null
  const key=related==='tests'?'test':related==='circles'?'circle':'product'
  const filtered=source.filter(r=>(!filter||state(r)===filter)&&(!linked||eq(r[key],linked))&&[r.name,r.title,r.author,r.number,r.username,r.body,r.assignee,r.institution].some(v=>String(v??'').toLowerCase().includes(search.trim().toLowerCase())))
  function edit(r?:Row) {
    const common=[input('name','名称',r?.name,true),input('order','排序值',r?.order??10,true,'number'),textarea('body','简介',r?.body),{name:'active',label:'启用',type:'checkbox',initial:r?.active??true}]
    if(section==='categories')setEditor({action:'category',title:r?'编辑分类':'新增分类',row:r,fields:common})
    if(section==='products')setEditor({action:'product',title:r?'编辑产品':'新增产品',row:r,fields:[...common,input('website','官方网站',r?.website,true,'url'),selector('icon','产品图标',[{value:'spark',label:'星光'},{value:'book',label:'笔记'},{value:'chart',label:'数据'},{value:'layers',label:'方法'},{value:'play',label:'视频'}],r?.icon??'spark')]})
    if(section==='circles')setEditor({action:'circle',title:r?'编辑圈子':'新增圈子',row:r,fields:[...common,selector('product','关联产品',names('products'),r?.product),selector('kind','圈子类型',['产品圈子','兴趣圈子','场景圈子'],r?.kind??'产品圈子'),textarea('announcement','圈子公告',r?.announcement)]})
    if(section==='tests')setEditor({action:'test',title:r?'编辑测试活动':'新增测试活动',row:r,alternate:'保存草稿',fields:[
      input('title','活动名称',r?.title,true),selector('product','所属产品',names('products'),r?.product),selector('status','活动状态',activityStates,r?.status??'招募中'),input('capacity','计划招募人数',r?.capacity??30,true,'number'),
      ...[['openAt','报名开始时间'],['closeAt','报名截止时间'],['startAt','测试开始时间'],['endAt','测试结束时间']].map(([k,l])=>input(k,l,r?.[k],false,'datetime-local')),
      input('website','测试入口链接',r?.website,false,'url'),{name:'requiresReview',label:'报名需要审核',type:'checkbox',initial:r?.requiresReview??true},textarea('body','活动简介',r?.body,true),textarea('goal','测试目标',r?.goal),textarea('tasks','测试任务清单',r?.tasks),textarea('requirements','参与条件',r?.requirements),textarea('instructions','使用说明及反馈要求',r?.instructions),
    ]})
  }
  const addReview=(r?:Row)=>setEditor({action:r?'review':'batch-review',title:r?'处理报名审核':`批量审核 · ${selected.length} 条`,row:r,fields:[selector('review','审核结果',reviewStates,r?.review==='待审核'||!r?'审核通过':r.review),textarea('decision','审核说明',r?.decision,true)]})
  const meta=(r:Row)=>{
    switch(section) {
      case 'posts':return `${r.author} · ${get('circles',r.circle)?.name??'—'} · ${get('categories',r.category)?.name??'—'} · ${r.views??0} 浏览 · ${rows('replies').filter(x=>eq(x.post,r.id)&&!x.hidden).length} 回复 · ${count('likes',r.id)} 赞`
      case 'feedback':return `${r.number} · ${r.author} · ${get('products',r.product)?.name??'—'} · ${r.type} · ${count('supports',r.id)} 支持${r.assignee?` · 负责人 ${r.assignee}`:''}`
      case 'tests':return `${get('products',r.product)?.name??'—'} · ${count('signups',r.id)}/${r.capacity} 报名 · ${rows('applications').filter(a=>eq(a.test,r.id)&&a.review==='审核通过').length} 通过 · ${rows('feedback').filter(f=>eq(f.test,r.id)).length} 反馈`
      case 'applications':return `${get('tests',r.test)?.title??'—'} · ${r.institution} · ${r.identity} · ${r.participation} · ${rows('feedback').filter(f=>eq(f.test,r.test)&&eq(f.owner,r.owner)).length} 条反馈`
      case 'memberships':return get('circles',r.circle)?.name
      case 'replies':return `${r.author} · ${get('posts',r.post)?.title??'原帖不可见'}`
      case 'circles':return `${r.kind} · ${get('products',r.product)?.name??'—'} · ${count('members',r.id)} 位成员 · 顺序 ${r.order}`
      case 'categories':return `顺序 ${r.order} · ${rows('posts').filter(p=>eq(p.category,r.id)).length} 篇帖子 · ${r.body||'—'}`
      case 'users':return `@${r.username} · ${r.identity} · ${r.institution||'—'}`
      default:return r.body
    }
  }
  const ask=(title:string,run:()=>Promise<boolean>)=>setConfirm({title,run})
  function actions(r:Row) {
    switch(section) {
      case 'feedback': return <Btn href={`/manage/f-${r.id}`} icon="arrow">处理反馈</Btn>
      case 'categories':case 'products':return <Btn onClick={()=>edit(r)}>编辑</Btn>
      case 'circles':return <><Btn onClick={()=>edit(r)}>编辑</Btn><Btn href={`/manage/memberships?linked=${r.id}`}>成员</Btn><Btn href={`/circle/${r.id}`}>查看</Btn></>
      case 'memberships':return <Btn kind="danger" onClick={()=>ask('确认移除圈子成员？',()=>act('leave',r.id,{},'已移除成员'))}>移除</Btn>
      case 'tests':return <><Btn onClick={()=>edit(r)}>编辑</Btn><Btn href={`/test/${r.id}`}>预览</Btn><Btn href={`/manage/applications?linked=${r.id}`}>报名</Btn>{r.status==='草稿'&&<Btn kind="primary" onClick={()=>void act('test-status',r.id,{status:'招募中'},'活动已发布')}>发布</Btn>}{!['已取消','已结束','草稿'].includes(r.status)&&<Btn onClick={()=>ask('确认结束内测活动？',()=>act('test-status',r.id,{status:'已结束'},'活动已结束'))}>结束</Btn>}{r.status!=='已取消'&&<Btn kind="danger" onClick={()=>ask('确认取消内测活动？',()=>act('test-status',r.id,{status:'已取消'},'活动已取消'))}>取消活动</Btn>}</>
      case 'applications':return <><Btn onClick={()=>setDetail(r)}>详情</Btn><Btn kind="primary" onClick={()=>addReview(r)}>审核</Btn>{r.review==='审核通过'&&<Btn onClick={()=>setEditor({action:'participate',title:'调整测试参与状态',row:r,fields:[selector('participation','参与状态',participationStates,r.participation)]})}>参与状态</Btn>}</>
      case 'posts':return <><Btn href={`/post/${r.id}`}>查看 / 官方回复</Btn>{r.status!=='已删除'&&<><Btn href={`/compose/${r.id}`}>编辑</Btn><Btn onClick={()=>void act('post-moderate',r.id,{mode:'pin'})}>{r.pinned?'取消置顶':'置顶'}</Btn><Btn onClick={()=>void act('post-moderate',r.id,{mode:'feature'})}>{r.featured?'取消精华':'设为精华'}</Btn>{r.status!=='草稿'&&<Btn onClick={()=>void act('post-moderate',r.id,{mode:r.status==='隐藏'?'restore':'hide'})}>{r.status==='隐藏'?'恢复':'隐藏'}</Btn>}<Btn kind="danger" onClick={()=>ask('确认删除帖子？',()=>act('post-moderate',r.id,{mode:'delete'},'已删除帖子'))}>删除</Btn></>}</>
      case 'replies':return <><Btn href={`/post/${r.post}#discussion`}>原帖</Btn><Btn onClick={()=>void act('reply-moderate',r.id,{},'回复状态已更新')}>{r.hidden?'恢复':'隐藏'}</Btn><Btn kind="danger" onClick={()=>ask('确认删除回复？',()=>act('reply-moderate',r.id,{mode:'delete'},'已删除回复'))}>删除</Btn></>
      case 'users':return <><Btn onClick={()=>setDetail(r)}>查看用户</Btn>{r.role!=='staff'&&<Btn kind={r.disabled?'secondary':'danger'} onClick={()=>ask(`确认${r.disabled?'启用':'禁用'}账号？`,()=>act('user-toggle',r.id,{},'账号状态已更新'))}>{r.disabled?'启用':'禁用'}</Btn>}</>
    }
  }
  return <><LinkedFilter onLoad={setLinked}/><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="font-mono text-xs font-bold tracking-[.16em] text-brand">COMMUNITY OPERATIONS</p><h1 className="mt-2 text-3xl font-black">{title}</h1></div>{canCreate&&<Btn kind="primary" icon="plus" onClick={()=>edit()}>新增{({categories:'分类',circles:'圈子',products:'产品',tests:'测试活动'} as Record<string,string>)[section]}</Btn>}</div>
  {section==='feedback'&&<div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{feedbackStates.map(s=><button type="button" aria-pressed={filter===s} key={s} className={`${panel} p-3 text-left text-sm ${filter===s?'!border-brand':''}`} onClick={()=>{setFilter(filter===s?'':s);setPage(0)}}><b className="block text-xl">{source.filter(r=>r.status===s).length}</b><span className="text-muted">{s}</span></button>)}</div>}
  <section className={panel}><div className="flex flex-wrap gap-2 border-b border-line p-3 sm:p-4"><input className={`${field} !w-auto max-w-full`} aria-label="查找记录" placeholder="关键词、编号或用户" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/>
    {stateOptions.length>0&&<Pick label="状态" value={filter} onChange={v=>{setFilter(v);setPage(0)}} options={[{value:'',label:'全部状态'},...stateOptions]}/>}
    {related&&<Pick label="关联记录" value={linked} onChange={v=>{setLinked(v);setPage(0)}} options={[{value:'',label:related==='tests'?'全部活动':related==='circles'?'全部圈子':'全部产品'},...names(related)]}/>}
    {section==='applications'&&selected.length>0&&<Btn kind="primary" onClick={()=>addReview()}>批量审核（{selected.length}）</Btn>}
  </div>
  {filtered.length?<div className="overflow-x-auto"><table className="w-full min-w-[655px] text-left text-sm"><thead className="bg-canvas text-muted"><tr>{section==='applications'&&<th className="px-3 py-3">选中</th>}<th className="px-4 py-3">记录</th><th className="px-4 py-3">状态 / 日期</th><th className="px-4 py-3">操作</th></tr></thead><tbody className="divide-y divide-line">{filtered.slice(page*8,(page+1)*8).map(r=><tr key={r.id}>{section==='applications'&&<td className="px-3 py-3"><label className="grid size-11 cursor-pointer place-items-center"><input type="checkbox" aria-label={`选择 ${r.author}`} className="size-5 accent-brand" checked={selected.includes(String(r.id))} onChange={e=>setSelected(e.target.checked?[...selected,String(r.id)]:selected.filter(s=>s!==String(r.id)))}/></label></td>}<td className="min-w-45 px-4 py-3"><b className="line-clamp-2">{r.title??r.name??(section==='replies'?r.body:r.author)}</b><p className="mt-1 line-clamp-2 text-muted">{meta(r)}</p></td><td className="min-w-25 px-4 py-3">{(state(r)||section==='replies')&&<Badge>{section==='replies'?r.hidden?'已隐藏':'可见':state(r)}</Badge>}<p className="mt-1 whitespace-nowrap text-muted">{displayDate(r.createdAt)}</p></td><td className="max-w-100 px-4 py-3"><div className="flex flex-wrap gap-1.5">{actions(r)}</div></td></tr>)}</tbody></table></div>:<Empty title="没有匹配的业务记录"/>}
  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-sm text-muted"><span>共 {filtered.length} 条 · 第 {page+1} / {Math.max(1,Math.ceil(filtered.length/8))} 页</span><div className="flex gap-2"><Btn disabled={page===0} onClick={()=>setPage(page-1)}>上一页</Btn><Btn disabled={(page+1)*8>=filtered.length} onClick={()=>setPage(page+1)}>下一页</Btn></div></div>
  </section>
  {editor&&<Modal title={editor.title} onClose={()=>setEditor(null)}><Form fields={editor.fields} submit={editor.action==='test'?'保存活动':'保存'} alternate={editor.alternate} cancel={()=>setEditor(null)} onSave={async(f,draft)=>{if(editor.action==='batch-review'){for(const id of selected)await save('review',id,f);setSelected([])}else await save(editor.action,editor.row?.id,draft?{...f,status:'草稿'}:f);setEditor(null);flash('已保存，前后台数据已同步')}}/></Modal>}
  {confirm&&<Modal title={confirm.title} onClose={()=>setConfirm(null)}><p className="mb-4 text-sm text-muted">操作会同步到前台，请确认是否继续。</p><div className="flex gap-2"><Btn kind="danger" onClick={async()=>{if(await confirm.run())setConfirm(null)}}>确认操作</Btn><Btn onClick={()=>setConfirm(null)}>取消</Btn></div></Modal>}
  {detail&&<Modal title={detail.name??detail.author} onClose={()=>setDetail(null)}>{section==='applications'?<div className="space-y-3 text-sm leading-6"><p>所属机构：{detail.institution}</p><p>联系方式：{detail.contact||'未填写'}</p><p>报名理由：{detail.body}</p><p>审核说明：{detail.decision||'暂无'}</p><p>完成时间：{displayDate(detail.finishedAt)}</p><h3 className="font-extrabold">关联测试反馈</h3>{rows('feedback').filter(f=>eq(f.test,detail.test)&&eq(f.owner,detail.owner)).map(f=><Link key={f.id} href={`/manage/f-${f.id}`} className="block text-brand">{f.title}</Link>)}</div>:<div className="space-y-3 text-sm"><p>{detail.identity} · {detail.institution}</p><p>{detail.bio}</p><p>帖子 {rows('posts').filter(p=>eq(p.owner,detail.id)).length} · 圈子 {rows('memberships').filter(m=>eq(m.owner,detail.id)).length} · 反馈 {rows('feedback').filter(f=>eq(f.owner,detail.id)).length}</p></div>}</Modal>}</>
}

function LinkedFilter({onLoad}:{onLoad:(v:string)=>void}) {
  const linked=useSearchParams().get('linked')??''
  useEffect(()=>{onLoad(linked)},[linked,onLoad])
  return null
}
