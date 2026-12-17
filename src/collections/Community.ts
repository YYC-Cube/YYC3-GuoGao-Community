import type { Access, CollectionBeforeChangeHook, CollectionConfig, Field, PayloadRequest, Where } from 'payload'
import { activityStates, feedbackStates, feedbackTypes, identities, participationStates, reviewStates, testState } from '../lib/community-model'

type RequestArgs = {req:PayloadRequest}
const app = ({req}:RequestArgs) => req.user?.collection === 'users' && !('disabled' in req.user && req.user.disabled)
const staff = (args:RequestArgs) => Boolean(app(args) && args.req.user && 'role' in args.req.user && args.req.user.role === 'staff')
const gate = (rule: Access): Access => (args) => args.req.context?.communityWrite === true && rule(args)
const own = (name = 'owner'): Access => (args) => staff(args) || (app(args) && {[name]:{equals:args.req.user?.id}})
const visible = (where:Where, owner = 'owner'): Access => (args) => staff(args) || (app(args) ? {or:[where,{[owner]:{equals:args.req.user?.id}}]} : where)
const never = () => false
const publicRead:Access = () => true
const enabled:Access = (args) => staff(args) || {active:{equals:true}}
const fieldGate = ({req}:RequestArgs) => req.context?.communityWrite === true
const throughCommunity = (rule:Access):Access => args => (args.req.context?.communityRead === true || args.req.context?.communityWrite === true) && rule(args)
const text = (name:string, required = false):Field => ({name,type:'text',required,maxLength:300})
const body = (name='body', required=false):Field => ({name,type:'textarea',required,maxLength:18000})
const bool = (name:string, defaultValue=false):Field => ({name,type:'checkbox',defaultValue})
const date = (name:string):Field => ({name,type:'date'})
const num = (name:string, defaultValue=0):Field => ({name,type:'number',min:0,max:1000000,defaultValue})
const select = (name:string, options:string[], defaultValue=options[0]):Field => ({name,type:'select',required:true,options,defaultValue})
const rel = (name:string, relationTo:string, required=true):Field => ({name,type:'relationship',relationTo:relationTo as 'admins',required,index:true,maxDepth:0})
const managed = (f:Field):Field => ({...f,access:{create:fieldGate,update:fieldGate}} as Field)
const privateText: Field = {...body('notes'),access:{read:(args)=>Boolean(staff(args)),create:fieldGate,update:fieldGate}} as Field
const owner = managed(rel('owner','users'))
const label = text('author',true)
const ordered = [num('order'), bool('active',true)]
const manage = {read:enabled,create:gate(staff),update:gate(staff),delete:never}
const staffOnly = {read:staff,create:gate(staff),update:gate(staff),delete:never}
const memberOnly = {read:own(),create:gate(app),update:gate(own()),delete:gate(own())}
const config = (slug:string, name:string, access:CollectionConfig['access'], fields:Field[], extra:Partial<CollectionConfig>={}) : CollectionConfig => ({
  slug, labels:{singular:name,plural:name}, admin:{group:'科研社区',useAsTitle:fields.some(f=>'name' in f && f.name==='title')?'title':fields.some(f=>'name' in f && f.name==='name')?'name':'id'}, access, fields, ...extra,
})

const eligibility = (kind:string):CollectionBeforeChangeHook => async ({data, originalDoc, req, operation}) => {
  if (req.context?.communityWrite !== true) return data // trusted CLI fixture provisioning has no app request
  const read = async (collection:string, id: string | number) => req.payload.findByID({collection:collection as 'admins',id,depth:0,overrideAccess:false,user:req.user,req}) as unknown as Record<string, string | number | boolean>
  if (kind==='posts' && (operation==='create' || String(data.circle ?? originalDoc?.circle)!==String(originalDoc?.circle) || String(data.category ?? originalDoc?.category)!==String(originalDoc?.category) || (originalDoc?.status==='草稿' && data.status==='公开'))) {
    const [circle, category] = await Promise.all([read('circles',data.circle ?? originalDoc?.circle),read('categories',data.category ?? originalDoc?.category)])
    if (!circle.active || !category.active || (category.name==='官方公告' && !staff({req}))) throw new Error('该圈子或分类不可用于发帖。')
  }
  if (kind==='memberships' && operation==='create' && !(await read('circles',data.circle)).active) throw new Error('该圈子已停用。')
  if (kind==='replies' && operation==='create') {
    if ((await read('posts',data.post)).status!=='公开') throw new Error('该帖子不接受回复。')
    if (data.parent && String((await read('replies',data.parent)).post)!==String(data.post)) throw new Error('回复对象不属于当前帖子。')
  }
  if (kind==='applications' && operation==='create') {
    const test = await read('tests',data.test)
    if (testState(test as unknown as Parameters<typeof testState>[0])!=='招募中') throw new Error('该活动目前不接受报名。')
    // Capacity is checked against all non-rejected applications, never exposed to the applicant.
    const {totalDocs} = await req.payload.count({collection:'applications' as 'admins',overrideAccess:true,req,where:{test:{equals:data.test},review:{not_equals:'审核拒绝'}}})
    if (totalDocs >= Number(test.capacity)) throw new Error('报名名额已满。')
    data.review=test.requiresReview?'待审核':'审核通过'
  }
  if (kind==='tests') {
    const values=['openAt','closeAt','startAt','endAt'].map(k=>data[k]??originalDoc?.[k])
    if (values.some((v,i)=>v && i>0 && values[i-1] && Date.parse(v)<Date.parse(values[i-1]))) throw new Error('请按报名开始、报名截止、测试开始、测试结束的顺序填写时间。')
  }
  if (kind==='feedback' && operation==='create' && (data.type==='测试反馈' || data.test)) {
    if (!data.test) throw new Error('请选择关联测试活动。')
    const test=await read('tests',data.test)
    if (data.type==='测试反馈') {
      const {totalDocs}=await req.payload.count({collection:'applications' as 'admins',req,user:req.user,overrideAccess:false,where:{test:{equals:data.test},owner:{equals:req.user?.id},review:{equals:'审核通过'},participation:{in:['测试中','已完成']}}})
      if (!totalDocs) throw new Error('请先开始测试，再提交测试反馈。')
    }
    data.product=test.product
  }
  return data
}
const guard = (kind:string) => ({hooks:{beforeChange:[eligibility(kind)]}})

export const communityCollections: CollectionConfig[] = [
  config('users','社区用户',{admin:never,read:own('id'),create:({req})=>req.context?.communityRegister===true,update:gate(own('id')),delete:never},[
    text('name',true),select('identity', identities,'其他'),text('institution'),body('bio'),
    {...select('role',['member','staff']),saveToJWT:true,access:{create:({req})=>Boolean(staff({req})),update:({req})=>Boolean(staff({req}) && req.context?.communityWrite)}} as Field,
    {...bool('disabled'),access:{create:({req})=>Boolean(staff({req})),update:({req})=>Boolean(staff({req}) && req.context?.communityWrite)}} as Field,
  ],{auth:{loginWithUsername:{allowEmailLogin:false,requireEmail:false,requireUsername:true}},admin:{group:'科研社区',useAsTitle:'name',hidden:true}}),
  config('products','产品',manage,[text('name',true),text('website',true),body('body'),select('icon',['spark','book','chart','layers','play']),...ordered]),
  config('categories','内容分类',{...manage,read:publicRead},[text('name',true),body('body'),...ordered]),
  config('circles','圈子',manage,[text('name',true),rel('product','products'),body('body'),body('announcement'),select('kind',['产品圈子','兴趣圈子','场景圈子']),...ordered]),
  config('memberships','圈子成员',{...memberOnly,update:never},[owner,rel('circle','circles'),label],{...guard('memberships'),indexes:[{fields:['owner','circle'],unique:true}]}),
  config('posts','帖子',{read:visible({status:{equals:'公开'}}),create:gate(app),update:gate(own()),delete:never},[
    owner,label,managed(bool('official')),rel('circle','circles'),rel('category','categories'),text('title',true),body('body',true),select('status',['公开','草稿','隐藏','已删除']),managed(num('views')),managed(bool('pinned')),managed(bool('featured')),managed(rel('solution','replies',false)),
  ],guard('posts')),
  config('replies','帖子回复',{read:throughCommunity(visible({hidden:{equals:false}})),create:gate(app),update:gate(staff),delete:gate(staff)},[
    owner,label,managed(bool('official')),rel('post','posts'),rel('parent','replies',false),body('body',true),managed(bool('hidden')),
  ],guard('replies')),
  config('tests','内测活动',{...staffOnly,read:(args)=>staff(args)||{status:{not_in:['草稿','已取消']}}},[
    rel('product','products'),text('title',true),body('body',true),body('goal'),body('tasks'),body('requirements'),body('instructions'),text('website'),date('openAt'),date('closeAt'),date('startAt'),date('endAt'),num('capacity',30),bool('requiresReview',true),select('status',activityStates),managed(num('signups')),
  ],guard('tests')),
  config('applications','内测报名',{...memberOnly,delete:never},[
    owner,label,rel('test','tests'),select('identity',identities,'其他'),text('institution',true),text('contact'),bool('used'),body('body',true),managed(select('review',reviewStates)),managed(select('participation',participationStates)),managed(body('decision')),managed(date('finishedAt')),
  ],{...guard('applications'),indexes:[{fields:['owner','test'],unique:true}]}),
  config('feedback','产品反馈',{read:visible({visibility:{equals:'公开'}}),create:gate(app),update:gate(staff),delete:never},[
    owner,label,rel('product','products'),rel('test','tests',false),text('title',true),body('body',true),select('type',feedbackTypes),select('visibility',['公开','仅本人及官方可见']),managed(text('number',true)),managed(select('status',feedbackStates)),managed(num('supports')),body('details'),text('assignee'),select('priority',['中','高','低']),text('version'),date('targetAt'),privateText,
    {name:'history',type:'array',fields:[text('status',true),text('author',true),body('body',true),date('at'),text('version')],access:{create:fieldGate,update:fieldGate}}
  ],guard('feedback')),
  config('feedback-replies','反馈沟通',{read:throughCommunity(visible({public:{equals:true}},'recipient')),create:gate(app),update:never,delete:never},[
    owner,label,managed(bool('official')),managed(rel('recipient','users')),managed(bool('public')),rel('feedback','feedback'),body('body',true),
  ]),
  config('reactions','互动记录',{...memberOnly,update:never},[
    owner,select('kind',['like','save','support','reply-like','report']),text('target',true),
  ],{indexes:[{fields:['owner','kind','target'],unique:true}]}),
  config('notifications','消息',{read:own(),create:never,update:gate(own()),delete:never},[
    owner,text('title',true),body(),text('url',true),select('kind',['回复我的','点赞与支持','官方通知','内测通知','反馈进展']),bool('read'),
  ]),
]
