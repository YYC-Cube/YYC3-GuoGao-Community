import { describe, expect, it, vi } from 'vitest'
import { Admins } from '@/collections/Admins'
import { Folders } from '@/collections/Folders'
import { Media } from '@/collections/Media'
import { Tags } from '@/collections/Tags'
import { communityCollections } from '@/collections/Community'
import type { Row } from './helpers/fake-payload'

const collection = (slug: string) => {
  const found = communityCollections.find((c) => c.slug === slug)
  if (!found) throw new Error(`missing collection ${slug}`)
  return found
}

const access = (value: unknown) => value as (args: any) => any

const field = (config: any, name: string) => {
  const found = config.fields.find((f: any) => 'name' in f && f.name === name)
  if (!found) throw new Error(`missing field ${name}`)
  return found as any
}

const appUser = (role: 'member' | 'staff' = 'member', id = 2) => ({
  id,
  collection: 'users',
  role,
  disabled: false,
})

const payloadAdmin = { collection: 'admins', id: 1 }

const req = (user: unknown = null, context: Record<string, unknown> = {}) => ({ user, context })

const hookArgs = (slug: string) => collection(slug).hooks?.beforeChange?.[0] as (args: any) => Promise<any>

const hookContext = (docs: Record<string, Row>, options: { count?: number; user?: unknown; context?: Record<string, unknown> } = {}) => {
  const { count = 0, user = appUser(), context = { communityWrite: true } } = options
  const findByID = vi.fn(async ({ collection: name, id }: { collection: string; id: string | number }) => {
    const doc = docs[`${name}:${id}`]
    if (!doc) throw new Error(`Not found ${name}:${id}`)
    return doc
  })
  const countDocs = vi.fn(async () => ({ totalDocs: count }))
  return {
    req: { context, user, payload: { findByID, count: countDocs } },
    findByID,
    countDocs,
  }
}

describe('system collections', () => {
  it('keeps the Payload admin collection locked to Payload admins', () => {
    expect(Admins.slug).toBe('admins')
    expect(Admins.auth).toBe(true)
    expect(Admins.admin?.useAsTitle).toBe('email')
    expect((Admins.access?.create as any)()).toBe(false)
    for (const action of ['read', 'update', 'delete'] as const) {
      expect(access(Admins.access?.[action])({ req: req(payloadAdmin) })).toBe(true)
      expect(access(Admins.access?.[action])({ req: req({ collection: 'users' }) })).toBe(false)
      expect(access(Admins.access?.[action])({ req: req(null) })).toBe(false)
    }
  })

  it('exposes media, folders and tags collections with the expected schema', () => {
    expect(Media.slug).toBe('media')
    expect(Media.upload).toBe(true)
    expect(Media.access?.read?.({ req: req() } as any)).toBe(true)
    expect(field(Media, 'alt')).toMatchObject({ name: 'alt', type: 'text', required: true })

    for (const config of [Folders, Tags]) {
      expect(config.admin?.useAsTitle).toBe('name')
      expect(config.fields).toContainEqual(expect.objectContaining({ name: 'name', type: 'text', required: true }))
    }
    expect(Folders.folders).toBe(true)
    expect(Tags.tags).toBe(true)
  })
})

describe('community collection registration', () => {
  it('registers all 13 domain collections under the community admin group', () => {
    expect(communityCollections.map((c) => c.slug)).toEqual([
      'users', 'products', 'categories', 'circles', 'memberships', 'posts', 'replies', 'tests',
      'applications', 'feedback', 'feedback-replies', 'reactions', 'notifications',
    ])
    for (const config of communityCollections) {
      expect(config.admin?.group).toBe('科研社区')
    }
  })
})

describe('community access rules', () => {
  it('only allows anonymous registration through the community registration context', () => {
    const users = collection('users')
    expect(access(users.access?.create)({ req: req(null, {}) })).toBe(false)
    expect(access(users.access?.create)({ req: req(null, { communityRegister: true }) })).toBe(true)
    expect(access(users.access?.delete)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(false)
    expect(access(users.access?.read)({ req: req(appUser('staff')) })).toBe(true)
    expect(access(users.access?.read)({ req: req(appUser('member', 2)) })).toEqual({ id: { equals: 2 } })
  })

  it('protects staff-managed user fields', () => {
    const users = collection('users')
    for (const name of ['role', 'disabled']) {
      const f = field(users, name)
      expect(f.access.create({ req: req(appUser('member'), { communityWrite: true }) })).toBe(false)
      expect(f.access.create({ req: req(appUser('staff'), {}) })).toBe(true)
      expect(f.access.update({ req: req(appUser('staff'), { communityWrite: false }) })).toBe(false)
      expect(f.access.update({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(true)
    }
  })

  it('scopes post visibility and writes by ownership and context', () => {
    const posts = collection('posts')
    const read = access(posts.access?.read)
    expect(read({ req: req(null) })).toEqual({ status: { equals: '公开' } })
    expect(read({ req: req(appUser('staff')) })).toBe(true)
    expect(read({ req: req(appUser('member', 2)) })).toEqual({ or: [{ status: { equals: '公开' } }, { owner: { equals: 2 } }] })

    const create = access(posts.access?.create)
    expect(create({ req: req(appUser('member'), {}) })).toBe(false)
    expect(create({ req: req(appUser('member'), { communityWrite: true }) })).toBe(true)
    expect(create({ req: req(null, { communityWrite: true }) })).toBe(false)

    const update = access(posts.access?.update)
    expect(update({ req: req(appUser('member', 2), { communityWrite: true }) })).toEqual({ owner: { equals: 2 } })
    expect(update({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(true)
    expect(update({ req: req(appUser('staff'), {}) })).toBe(false)
    expect(access(posts.access?.delete)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(false)

    const pinned = field(posts, 'pinned')
    expect(pinned.access.create({ req: { context: { communityWrite: true } } })).toBe(true)
    expect(pinned.access.create({ req: { context: {} } })).toBe(false)
    expect(pinned.access.update({ req: { context: { communityWrite: true } } })).toBe(true)
    expect(field(posts, 'title').access).toBeUndefined()
  })

  it('gates community read access for replies and feedback threads on community contexts', () => {
    const replies = collection('replies')
    const readReplies = access(replies.access?.read)
    expect(readReplies({ req: req(appUser('member', 2), {}) })).toBe(false)
    expect(readReplies({ req: req(appUser('member', 2), { communityRead: true }) })).toEqual({
      or: [{ hidden: { equals: false } }, { owner: { equals: 2 } }],
    })
    expect(readReplies({ req: req(appUser('staff'), { communityRead: true }) })).toBe(true)

    const feedbackReplies = collection('feedback-replies')
    const readThread = access(feedbackReplies.access?.read)
    expect(readThread({ req: req(appUser('member', 2), { communityRead: true }) })).toEqual({
      or: [{ public: { equals: true } }, { recipient: { equals: 2 } }],
    })
    expect(readThread({ req: req(null, {}) })).toBe(false)
  })

  it('runs manage, staff-only and member-only rules as designed', () => {
    const products = collection('products')
    expect(access(products.access?.read)({ req: req(null) })).toEqual({ active: { equals: true } })
    expect(access(products.access?.read)({ req: req(appUser('staff')) })).toBe(true)
    expect(access(products.access?.create)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(true)
    expect(access(products.access?.create)({ req: req(appUser('member'), { communityWrite: true }) })).toBe(false)
    expect(access(products.access?.update)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(true)
    expect(access(products.access?.delete)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(false)
    expect(access(products.access?.delete)({ req: req(null) })).toBe(false)

    const categories = collection('categories')
    expect(access(categories.access?.read)({ req: req(null) })).toBe(true)

    const tests = collection('tests')
    expect(access(tests.access?.read)({ req: req(null) })).toEqual({ status: { not_in: ['草稿', '已取消'] } })
    expect(access(tests.access?.read)({ req: req(appUser('staff')) })).toBe(true)
    expect(access(tests.access?.create)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(true)

    const reactions = collection('reactions')
    expect(access(reactions.access?.read)({ req: req(appUser('member', 7), {}) })).toEqual({ owner: { equals: 7 } })
    expect(access(reactions.access?.create)({ req: req(appUser('member', 7), { communityWrite: true }) })).toBe(true)
    expect(access(reactions.access?.create)({ req: req(appUser('member', 7), {}) })).toBe(false)
    expect(access(reactions.access?.update)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(false)

    const notifications = collection('notifications')
    expect(access(notifications.access?.create)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(false)
    expect(access(notifications.access?.read)({ req: req(appUser('member', 7), {}) })).toEqual({ owner: { equals: 7 } })
    expect(access(notifications.access?.update)({ req: req(appUser('member', 7), { communityWrite: true }) })).toEqual({ owner: { equals: 7 } })
    expect(access(notifications.access?.delete)({ req: req(appUser('staff'), { communityWrite: true }) })).toBe(false)
  })

  it('locks managed fields behind the community write context', () => {
    const feedback = collection('feedback')
    expect(field(feedback, 'notes').access.read({ req: req(appUser('staff')) })).toBe(true)
    expect(field(feedback, 'notes').access.read({ req: req(appUser('member')) })).toBe(false)
    expect(field(feedback, 'status').access.update({ req: { context: { communityWrite: true } } })).toBe(true)
    expect(field(feedback, 'status').access.update({ req: { context: {} } })).toBe(false)
    expect(field(feedback, 'status').access.create({ req: { context: {} } })).toBe(false)
    expect(field(collection('memberships'), 'owner').access.create({ req: { context: { communityWrite: true } } })).toBe(true)
  })
})

describe('community eligibility hooks', () => {
  it('skips eligibility checks for trusted provisioning without a community write context', async () => {
    const { req: hookReq, findByID } = hookContext({}, { context: {} })
    const data = { circle: 1, category: 2 }
    const result = await hookArgs('posts')({ data, originalDoc: null, req: hookReq, operation: 'create' })
    expect(result).toBe(data)
    expect(findByID).not.toHaveBeenCalled()
  })

  it('validates post eligibility for active circles, categories and official announcements', async () => {
    const docs = {
      'circles:1': { id: 1, active: true },
      'circles:2': { id: 2, active: false },
      'categories:1': { id: 1, name: '使用求助', active: true },
      'categories:2': { id: 2, name: '官方公告', active: true },
    }
    const ok = hookContext(docs)
    await expect(hookArgs('posts')({ data: { circle: '1', category: '1' }, originalDoc: null, req: ok.req, operation: 'create' }))
      .resolves.toEqual({ circle: '1', category: '1' })

    const inactiveCircle = hookContext(docs)
    await expect(hookArgs('posts')({ data: { circle: '2', category: '1' }, originalDoc: null, req: inactiveCircle.req, operation: 'create' }))
      .rejects.toThrow('该圈子或分类不可用于发帖。')

    const memberAnnouncement = hookContext(docs, { user: appUser('member') })
    await expect(hookArgs('posts')({ data: { circle: '1', category: '2' }, originalDoc: null, req: memberAnnouncement.req, operation: 'create' }))
      .rejects.toThrow('该圈子或分类不可用于发帖。')

    const staffAnnouncement = hookContext(docs, { user: appUser('staff') })
    await expect(hookArgs('posts')({ data: { circle: '1', category: '2' }, originalDoc: null, req: staffAnnouncement.req, operation: 'create' }))
      .resolves.toEqual({ circle: '1', category: '2' })

    // Editing a draft to publish re-validates, plain edits do not.
    const plainEdit = hookContext(docs)
    await expect(hookArgs('posts')({ data: { title: '改名' }, originalDoc: { circle: '1', category: '1', status: '公开' }, req: plainEdit.req, operation: 'update' }))
      .resolves.toEqual({ title: '改名' })
    expect(plainEdit.findByID).not.toHaveBeenCalled()

    const publishDraft = hookContext(docs)
    await expect(hookArgs('posts')({ data: { status: '公开' }, originalDoc: { circle: '1', category: '1', status: '草稿' }, req: publishDraft.req, operation: 'update' }))
      .resolves.toEqual({ status: '公开' })
    expect(publishDraft.findByID).toHaveBeenCalledTimes(2)
  })

  it('validates circle membership and reply eligibility', async () => {
    const docs = {
      'circles:1': { id: 1, active: true },
      'circles:2': { id: 2, active: false },
      'posts:1': { id: 1, status: '公开' },
      'posts:2': { id: 2, status: '草稿' },
      'replies:7': { id: 7, post: 1 },
      'replies:8': { id: 8, post: 2 },
    }
    const join = hookContext(docs)
    await expect(hookArgs('memberships')({ data: { circle: '1' }, originalDoc: null, req: join.req, operation: 'create' })).resolves.toEqual({ circle: '1' })
    const inactiveJoin = hookContext(docs)
    await expect(hookArgs('memberships')({ data: { circle: '2' }, originalDoc: null, req: inactiveJoin.req, operation: 'create' }))
      .rejects.toThrow('该圈子已停用。')
    // Updates to memberships are left untouched by the hook.
    const membershipEdit = hookContext(docs)
    await expect(hookArgs('memberships')({ data: { circle: '2' }, originalDoc: { circle: '1' }, req: membershipEdit.req, operation: 'update' }))
      .resolves.toEqual({ circle: '2' })
    expect(membershipEdit.findByID).not.toHaveBeenCalled()

    const reply = hookContext(docs)
    await expect(hookArgs('replies')({ data: { post: '1', parent: '7' }, originalDoc: null, req: reply.req, operation: 'create' }))
      .resolves.toEqual({ post: '1', parent: '7' })
    const replyToDraft = hookContext(docs)
    await expect(hookArgs('replies')({ data: { post: '2' }, originalDoc: null, req: replyToDraft.req, operation: 'create' }))
      .rejects.toThrow('该帖子不接受回复。')
    const wrongParent = hookContext(docs)
    await expect(hookArgs('replies')({ data: { post: '1', parent: '8' }, originalDoc: null, req: wrongParent.req, operation: 'create' }))
      .rejects.toThrow('回复对象不属于当前帖子。')
  })

  it('validates applications against recruitment state, capacity and review policy', async () => {
    const docs = {
      'tests:1': { id: 1, status: '招募中', capacity: 5, requiresReview: true, product: 3 },
      'tests:2': { id: 2, status: '草稿', capacity: 5, requiresReview: false, product: 3 },
    }
    const available = hookContext(docs, { count: 2 })
    await expect(hookArgs('applications')({ data: { test: '1' }, originalDoc: null, req: available.req, operation: 'create' }))
      .resolves.toMatchObject({ test: '1', review: '待审核' })
    expect(available.countDocs).toHaveBeenCalledWith({
      collection: 'applications',
      overrideAccess: true,
      req: available.req,
      where: { test: { equals: '1' }, review: { not_equals: '审核拒绝' } },
    })

    const autoApprove = hookContext({ 'tests:3': { id: 3, status: '招募中', capacity: 5, requiresReview: false, product: 4 } }, { count: 0 })
    await expect(hookArgs('applications')({ data: { test: '3' }, originalDoc: null, req: autoApprove.req, operation: 'create' }))
      .resolves.toMatchObject({ review: '审核通过' })

    const notRecruiting = hookContext(docs, { count: 0 })
    await expect(hookArgs('applications')({ data: { test: '2' }, originalDoc: null, req: notRecruiting.req, operation: 'create' }))
      .rejects.toThrow('该活动目前不接受报名。')

    const full = hookContext(docs, { count: 5 })
    await expect(hookArgs('applications')({ data: { test: '1' }, originalDoc: null, req: full.req, operation: 'create' }))
      .rejects.toThrow('报名名额已满。')
    expect(full.countDocs).toHaveBeenCalledTimes(1)

    const update = hookContext(docs, { count: 99 })
    await expect(hookArgs('applications')({ data: { review: '审核通过' }, originalDoc: { test: 1 }, req: update.req, operation: 'update' }))
      .resolves.toEqual({ review: '审核通过' })
    expect(update.countDocs).not.toHaveBeenCalled()
  })

  it('enforces chronological order on test activity dates', async () => {
    const docs = {}
    const valid = hookContext(docs)
    const dates = {
      openAt: '2026-07-01T00:00:00.000Z',
      closeAt: '2026-07-10T00:00:00.000Z',
      startAt: '2026-07-11T00:00:00.000Z',
      endAt: '2026-07-20T00:00:00.000Z',
    }
    await expect(hookArgs('tests')({ data: dates, originalDoc: null, req: valid.req, operation: 'create' })).resolves.toBe(dates)

    const fromExisting = hookContext(docs)
    await expect(hookArgs('tests')({ data: { endAt: dates.endAt }, originalDoc: dates, req: fromExisting.req, operation: 'update' }))
      .resolves.toEqual({ endAt: dates.endAt })

    const reversed = hookContext(docs)
    await expect(hookArgs('tests')({
      data: { openAt: dates.closeAt, closeAt: dates.openAt },
      originalDoc: null,
      req: reversed.req,
      operation: 'create',
    })).rejects.toThrow('请按报名开始、报名截止、测试开始、测试结束的顺序填写时间。')

    const partial = hookContext(docs)
    await expect(hookArgs('tests')({
      data: { openAt: dates.openAt, closeAt: '2026-06-01T00:00:00.000Z' },
      originalDoc: null,
      req: partial.req,
      operation: 'create',
    })).rejects.toThrow('请按报名开始、报名截止、测试开始、测试结束的顺序填写时间。')
  })

  it('validates beta feedback against linked tests and participant eligibility', async () => {
    const baseDocs = {
      'tests:7': { id: 7, status: '进行中', product: 9 },
    }
    const noTest = hookContext(baseDocs)
    await expect(hookArgs('feedback')({ data: { type: '测试反馈' }, originalDoc: null, req: noTest.req, operation: 'create' }))
      .rejects.toThrow('请选择关联测试活动。')

    const productFeedback = hookContext(baseDocs)
    await expect(hookArgs('feedback')({ data: { type: '产品问题', product: '1' }, originalDoc: null, req: productFeedback.req, operation: 'create' }))
      .resolves.toEqual({ type: '产品问题', product: '1' })

    const linked = hookContext(baseDocs)
    await expect(hookArgs('feedback')({ data: { type: '产品问题', test: '7' }, originalDoc: null, req: linked.req, operation: 'create' }))
      .resolves.toMatchObject({ product: 9 })

    const notParticipant = hookContext(baseDocs, { count: 0 })
    await expect(hookArgs('feedback')({ data: { type: '测试反馈', test: '7' }, originalDoc: null, req: notParticipant.req, operation: 'create' }))
      .rejects.toThrow('请先开始测试，再提交测试反馈。')
    expect(notParticipant.countDocs).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'applications',
      overrideAccess: false,
      user: notParticipant.req.user,
      where: {
        test: { equals: '7' },
        owner: { equals: 2 },
        review: { equals: '审核通过' },
        participation: { in: ['测试中', '已完成'] },
      },
    }))

    const participant = hookContext(baseDocs, { count: 1 })
    await expect(hookArgs('feedback')({ data: { type: '测试反馈', test: '7' }, originalDoc: null, req: participant.req, operation: 'create' }))
      .resolves.toMatchObject({ product: 9 })

    const update = hookContext(baseDocs, { count: 0 })
    await expect(hookArgs('feedback')({ data: { title: '修改标题' }, originalDoc: { type: '产品问题' }, req: update.req, operation: 'update' }))
      .resolves.toEqual({ title: '修改标题' })
    expect(update.findByID).not.toHaveBeenCalled()
  })
})
