'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BrandLogo, Icon } from './visuals'
import type { Domain } from '@/lib/community-model'

export type Row = {id:string|number;[key:string]:any}
export type Snapshot = {records:Partial<Record<Domain,Row[]>>;counts:Record<string,Record<string,number>>;me:Row|null;error?:string}
export const panel='rounded-xl border border-line bg-white shadow-[0_2px_6px_#22345b06]'
export const field='min-h-11 w-full rounded-lg border border-[#cbd5e3] bg-white px-3 py-2 text-sm text-ink placeholder:text-muted'
const buttons={primary:'bg-brand text-white hover:bg-[#1247b6] border-brand',secondary:'bg-white text-ink border-line hover:border-[#93ade0] hover:bg-[#f5f8ff]',plain:'text-muted border-transparent hover:bg-[#eef4ff] hover:text-brand',danger:'bg-[#fff2f2] text-[#a7192b] border-[#f9c8cc] hover:bg-[#ffe4e4]'}
export function Btn({children,href,onClick,kind='secondary',icon,type='button',disabled=false,label,pressed}:{children?:ReactNode;href?:string;onClick?:()=>void;kind?:keyof typeof buttons;icon?:string;type?:'submit'|'button';disabled?:boolean;label?:string;pressed?:boolean}) {
  const cls=`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3.5 text-sm font-bold transition-colors ${buttons[kind]} ${pressed?'!border-[#abc5ff] !bg-[#edf4ff] !text-brand':''}`
  return href?<Link href={href} aria-label={label} className={cls}>{icon&&<Icon name={icon} size={16}/>} {children}</Link>:<button type={type} aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} className={cls}>{icon&&<Icon name={icon} size={16}/>} {children}</button>
}
export function Badge({children,tone}:{children:ReactNode;tone?:string}) {
  const s=String(children)
  const tint=tone??(['已完成','已解决','审核通过','招募中','已上线','已加入'].includes(s)?'green':['待审核','待处理','置顶','暂不采纳'].includes(s)?'amber':['已计划','进行中','测试中','官方','官方已回复','已受理','处理中','精华'].includes(s)?'blue':'gray')
  return <span className={`inline-flex w-fit shrink-0 items-center rounded-md px-2 py-0.5 text-xs leading-5 font-bold ${tint==='green'?'bg-[#e8f7ef] text-[#136247]':tint==='blue'?'bg-[#e9f1ff] text-[#174eb5]':tint==='amber'?'bg-[#fff3df] text-[#824700]':tint==='violet'?'bg-[#f0ecff] text-[#6043ad]':'bg-[#eef1f6] text-[#4e5c73]'}`}>{children}</span>
}
export function Avatar({name,official=false}:{name?:string;official?:boolean}) {
  const color=official?'bg-[#e3edff] text-brand':(name?.charCodeAt(0)??0)%2?'bg-[#efe8fd] text-[#663f9e]':'bg-[#dff3ee] text-[#216c5e]'
  return <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${color}`}>{official?<BrandLogo size={20}/>:name?.slice(0,1)??'访'}</span>
}
export function ProductIcon({icon='spark'}:{icon?:string}) {
  const colors:Record<string,string>={spark:'bg-[#e8f0ff] text-[#245bd5]',book:'bg-[#f1ebff] text-[#6842ce]',chart:'bg-[#e3f5ef] text-[#0f775f]',layers:'bg-[#fff1df] text-[#99510c]',play:'bg-[#fcebf0] text-[#a3325c]'}
  return <span className={`grid size-10 shrink-0 place-items-center rounded-[11px] ${colors[icon]??colors.spark}`}><Icon name={icon} size={22}/></span>
}
export function Tabs({values,value,onChange,label='视图筛选'}:{values:string[];value:string;onChange:(v:string)=>void;label?:string}) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-x-4 border-b border-line px-4 sm:gap-x-6">{values.map(v=><button key={v} type="button" aria-pressed={value===v} onClick={()=>onChange(v)} className={`min-h-[49px] border-b-2 text-sm font-bold whitespace-nowrap transition-colors ${value===v?'border-brand text-brand':'border-transparent text-muted hover:text-brand'}`}>{v}</button>)}</div>
}
export function Empty({title='暂无相关内容',text='试试调整筛选条件，或稍后再来看看。',children}:{title?:string;text?:string;children?:ReactNode}) {
  return <div className="grid justify-items-center gap-3 p-7 text-center sm:p-10"><span className="grid size-11 place-items-center rounded-xl bg-[#eaf1ff] text-brand"><Icon name="compass" size={22}/></span><b>{title}</b><p className="text-sm leading-6 text-muted">{text}</p>{children}</div>
}
export function SectionTitle({title,english,children}:{title:string;english?:string;children?:ReactNode}) {
  return <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-3"><h2 className="text-lg font-extrabold tracking-tight">{title}</h2>{english&&<span className="font-mono text-xs font-bold tracking-[.13em] text-muted">{english}</span>}</div>{children}</div>
}
export function Head({eyebrow,title,text,children}:{eyebrow:string;title:string;text:string;children?:ReactNode}) {
  return <div className="mb-5 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-[#d8e5fb] bg-[#edf4ff] px-6 py-7 sm:px-8"><div><p className="mb-2 font-mono text-xs font-bold tracking-[.18em] text-brand">{eyebrow}</p><h1 className="text-3xl font-extrabold tracking-tight">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{text}</p></div>{children}</div>
}
export function Pick({label,value,onChange,options}:{label:string;value:string;onChange:(v:string)=>void;options:(string|{value:string;label:string})[]}) {
  return <select aria-label={label} className={`${field} !w-auto max-w-full`} value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=>typeof o==='string'?<option key={o}>{o}</option>:<option key={o.value} value={o.value}>{o.label}</option>)}</select>
}
export type FormField={name:string;label:string;type?:string;options?:(string|{value:string;label:string})[];required?:boolean;placeholder?:string;initial?:string|boolean|number}
export function Form({fields,submit='保存',onSave,alternate,cancel,children,onValue}:{fields:FormField[];submit?:string;onSave:(fields:Record<string,any>,alternate?:boolean)=>Promise<void>;alternate?:string;cancel?:()=>void;children?:ReactNode;onValue?:(name:string,value:string)=>void}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  function inputValue(f:FormField) {
    if(f.type==='datetime-local'&&typeof f.initial==='string'&&f.initial) {
      const d=new Date(f.initial)
      if(!Number.isNaN(+d)) return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
    }
    return typeof f.initial==='boolean'?'':f.initial??''
  }
  return <form onSubmit={async e=>{
    e.preventDefault(); if(busy)return
    setBusy(true);setError('')
    const form=new FormData(e.currentTarget)
    const alt=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='alt'
    const data=Object.fromEntries(fields.map(f=>{const v=form.get(f.name);return [f.name,f.type==='checkbox'?v==='on':f.type==='datetime-local'&&v?new Date(String(v)).toISOString():v??'']}))
    try{await onSave(data,alt)}catch(err){setError(err instanceof Error?err.message:'操作失败，请重试。')}finally{setBusy(false)}
  }}>
    <div className="grid gap-4 sm:grid-cols-2">{fields.map(f=><label key={f.name} className={`grid min-w-0 gap-2 text-sm font-bold ${['textarea','editor'].includes(f.type??'')?'sm:col-span-2':''}`}>
      <span>{f.label}{f.required&&<span className="ml-1 text-[#af2038]">*</span>}</span>
      {f.options?<select name={f.name} defaultValue={inputValue(f)} required={f.required} onChange={e=>onValue?.(f.name,e.target.value)} className={field}><option value="">请选择</option>{f.options.map(o=>typeof o==='string'?<option key={o}>{o}</option>:<option key={o.value} value={o.value}>{o.label}</option>)}</select>:
      f.type==='checkbox'?<span className="flex min-h-11 items-center"><input className="size-5 accent-brand" name={f.name} type="checkbox" defaultChecked={Boolean(f.initial)}/></span>:
      f.type==='editor'?<Editor f={f}/>:f.type==='textarea'?<textarea className={`${field} min-h-27 font-normal`} name={f.name} required={f.required} defaultValue={inputValue(f)} placeholder={f.placeholder} maxLength={12000}/>:
      <input className={`${field} font-normal`} name={f.name} type={f.type??'text'} required={f.required} defaultValue={inputValue(f)} placeholder={f.placeholder} maxLength={300} autoComplete={f.type==='password'?'current-password':undefined}/>}
    </label>)}</div>
    {children}{error&&<p className="mt-4 rounded-lg bg-[#fff0f0] p-3 text-sm text-[#9a1a30]" role="alert">{error}</p>}
    <div className="mt-5 flex flex-wrap gap-2"><Btn kind="primary" type="submit" disabled={busy}>{busy?'正在保存…':submit}</Btn>{alternate&&<button type="submit" value="alt" disabled={busy} className="min-h-11 rounded-lg border border-line px-4 text-sm font-bold hover:bg-canvas">{alternate}</button>}{cancel&&<Btn onClick={cancel}>取消</Btn>}</div>
  </form>
}
function Editor({f}:{f:FormField}) {
  const ref=useRef<HTMLTextAreaElement>(null)
  const tools=[['加粗','**文字**'],['标题','\n## 小标题\n'],['有序列表','\n1. 列表内容\n'],['无序列表','\n- 列表内容\n'],['插入链接','[链接名称](https://)']]
  return <div className="rounded-lg border border-[#cbd5e3] bg-white"><div role="group" aria-label="编辑工具" className="flex flex-wrap gap-1 border-b border-line bg-canvas px-2">{tools.map(([label,token])=><button key={label} type="button" onClick={()=>{const el=ref.current;if(el){const selection=el.value.slice(el.selectionStart,el.selectionEnd);el.setRangeText(label==='加粗'&&selection?`**${selection}**`:token,el.selectionStart,el.selectionEnd,'end');el.focus()}}} className="min-h-11 px-2 text-sm font-bold text-muted hover:text-brand">{label}</button>)}</div><textarea ref={ref} className="min-h-38 w-full px-3 py-3 font-normal" name={f.name} required={f.required} defaultValue={String(f.initial??'')} placeholder={f.placeholder} maxLength={18000}/></div>
}
export function Rich({body}:{body:string}) {
  return <div className="space-y-2 break-words text-[15px] leading-7 text-muted">{body.split('\n').map((line,i)=>{
    if(line.startsWith('## '))return <h3 key={i} className="pt-2 text-lg font-extrabold text-ink">{line.slice(3)}</h3>
    const parts=line.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g)
    return <p key={i} className="min-h-1">{parts.map((s,j)=>{const m=s.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);return s.startsWith('**')&&s.endsWith('**')?<strong key={j} className="text-ink">{s.slice(2,-2)}</strong>:m?<a key={j} href={m[2]} target="_blank" rel="noreferrer" className="text-brand underline">{m[1]}</a>:s.replace(/^-\s/,'• ')})}</p>
  })}</div>
}
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const prev=document.activeElement as HTMLElement|null;ref.current?.showModal();return()=>prev?.focus()},[])
  return <dialog ref={ref} onCancel={e=>{e.preventDefault();onClose()}} aria-labelledby="modal-title" className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-auto rounded-xl border border-line bg-white p-5 text-ink shadow-2xl backdrop:bg-[#14213a70] sm:p-7"><div className="mb-4 flex items-center justify-between gap-3"><h2 id="modal-title" className="text-xl font-extrabold">{title}</h2><Btn label="关闭弹窗" kind="plain" icon="x" onClick={onClose}/></div>{children}</dialog>
}
export const displayDate=(v?:string)=>v?new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Shanghai'}).format(new Date(v)):'未设置'
export const opts=(rows:Row[])=>rows.map(r=>({value:String(r.id),label:String(r.name??r.title)}))
export const eq=(a:unknown,b:unknown)=>a!=null&&b!=null&&String(a)===String(b)
