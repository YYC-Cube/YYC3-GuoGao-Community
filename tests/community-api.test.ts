import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { createFakePayload, type Row } from './helpers/fake-payload'

vi.mock('@/lib/app-auth', () => ({
  getCommunityPayload: vi.fn(),
  appAuth: { current: vi.fn(), login: vi.fn(), logout: vi.fn() },
}))

vi.mock('payload', () => {
  class APIError extends Error {
    status: number
    isPublic: boolean
    constructor(message: string, status = 500, _data?: unknown, isPublic = false) {
      super(message)
      this.name = 'APIError'
      this.status = status
      this.isPublic = isPublic
    }
  }
  return { APIError }
})

import { APIError } from 'payload'
import { appAuth, getCommunityPayload } from '@/lib/app-auth'
import { GET, POST } from '@/app/(frontend)/api/community/route'

const mockPayload = vi.mocked(getCommunityPayload) as unknown as Mock
const auth = appAuth as unknown as { current: Mock; login: Mock; logout: Mock }

const member = { id: 2, name: '成员甲', role: 'member', identity: '博士生', institution: '某高校', bio: '', createdAt: '2026-01-01T00:00:00.000Z' }
const staff = { id: 1, name: '官方管理员', role: 'staff', identity: '其他', institution: '', bio: '', createdAt: '2025-01-01T00:00:00.000Z' }

function usePayload(seed: Record<string, Row[]> = {}) {
  const fake = createFakePayload(seed)
  mockPayload.mockResolvedValue(fake.payload)
  return fake
}

function asMember(user: Row | null = member) {
  auth.current.mockResolvedValue(user)
}

function asStaff() {
  auth.current.mockResolvedValue(staff)
}

function asGuest() {
  auth.current.mockResolvedValue(null)
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost:3199/api/community', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

const send = (body: unknown, headers: Record<string, string> = {}) => POST(post(body, headers))

let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.clearAllMocks()
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  return () => consoleError.mockRestore()
})

describe('GET /api/community', () => {
  it('returns 503 with a clear message when Figma/Payload env is missing', async () => {
    mockPayload.mockRejectedValue(new Error('Environment ID could not be resolved. Set FIGMA_EID or initialize the project.'))
    asGuest()
    const res = await GET()
    expect(res.status).toBe(503)
    const body = await res.json()
    expect(body.error).toContain('数据服务尚未连接')
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('recognises FigmaEnvironmentError by name even with another message', async () => {
    const error = new Error('config unavailable')
    error.name = 'FigmaEnvironmentError'
    mockPayload.mockRejectedValue(error)
    asGuest()
    const res = await GET()
    expect(res.status).toBe(503)
    expect((await res.json()).error).toContain('数据服务尚未连接')
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('keeps generic failures as logged 500 responses', async () => {
    mockPayload.mockRejectedValue(new Error('database exploded'))
    asGuest()
    const res = await GET()
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: '服务暂时不可用，请稍后重试。' })
    expect(consoleError).toHaveBeenCalledWith('Community operation failed', 'database exploded')
  })

  it('serves public data and aggregates counts to anonymous visitors without leaking private collections', async () => {
    const fake = usePayload({
      products: [{ id: 1, name: '国高', active: true }],
      categories: [{ id: 1, name: '使用求助', active: true }],
      circles: [{ id: 1, name: '产品圈子', active: true }],
      posts: [
        { id: 1, status: '公开', category: 1, circle: 1, owner: 10, title: '公开帖' },
        { id: 2, status: '草稿', category: 1, circle: 1, owner: 10, title: '草稿帖' },
      ],
      replies: [
        { id: 1, post: 1, owner: 11, hidden: false },
        { id: 2, post: 2, owner: 11, hidden: false },
        { id: 3, owner: 11, hidden: false },
      ],
      tests: [{ id: 1, status: '招募中', product: 1 }],
      feedback: [{ id: 1, visibility: '公开', owner: 10, product: 1 }],
      'feedback-replies': [
        { id: 1, feedback: 1, owner: 11, public: true },
        { id: 2, feedback: 999, owner: 11, public: true },
        { id: 3, owner: 11, public: true },
      ],
      memberships: [{ id: 1, circle: 1, owner: 11 }],
      applications: [
        { id: 1, test: 1, review: '审核通过', owner: 11 },
        { id: 2, test: 1, review: '审核拒绝', owner: 12 },
      ],
      reactions: [
        { id: 1, kind: 'like', target: '1', owner: 11 },
        { id: 2, kind: 'support', target: '1', owner: 11 },
        { id: 3, kind: 'like', target: '2', owner: 12 },
        { id: 4, kind: 'reply-like', target: '3', owner: 12 },
      ],
    })
    asGuest()
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.me).toBeNull()
    expect(body.records.posts).toHaveLength(2)
    expect(body.records.replies.map((r: Row) => r.id)).toEqual([1, 2])
    expect(body.records['feedback-replies'].map((r: Row) => r.id)).toEqual([1])
    expect(body.counts.members).toEqual({ 1: 1 })
    expect(body.counts.signups).toEqual({ 1: 1 })
    expect(body.counts.likes).toEqual({ 1: 1, 2: 1 })
    expect(body.counts.supports).toEqual({ 1: 1 })
    expect(body.counts.replyLikes).toEqual({})

    const findCalls = fake.calls.filter((c) => c.method === 'find')
    for (const closed of ['users', 'notifications']) {
      expect(findCalls.some((c) => c.args.collection === closed)).toBe(false)
    }
    const recordCollections = new Set(findCalls.filter((c) => !c.args.select).map((c) => c.args.collection))
    for (const closed of ['reactions', 'memberships', 'applications']) {
      expect(recordCollections.has(closed)).toBe(false)
    }
    const aggregateCollections = new Set(findCalls.filter((c) => c.args.select).map((c) => c.args.collection))
    expect([...aggregateCollections].sort()).toEqual(['applications', 'memberships', 'reactions'])
    const postQuery = fake.calls.find((c) => c.method === 'find' && c.args.collection === 'posts')
    expect(postQuery?.args.context).toEqual({ communityRead: true })
    expect(postQuery?.args.overrideAccess).toBe(false)
  })

  it('returns request-specific records and counts for a signed-in staff user', async () => {
    const fake = usePayload({
      users: [
        { id: 1, name: '官方管理员', username: 'admin', identity: '其他', institution: '', bio: '', role: 'staff', disabled: false, createdAt: '2025-01-01T00:00:00.000Z' },
        { id: 2, name: '成员甲', username: 'm1', identity: '博士生', institution: '', bio: '', role: 'member', disabled: false, createdAt: '2026-01-01T00:00:00.000Z' },
      ],
      notifications: [
        { id: 1, owner: 1, title: '管理员消息', read: false },
        { id: 2, owner: 2, title: '成员消息', read: false },
      ],
      reactions: [
        { id: 1, owner: 2, kind: 'like', target: '1' },
        { id: 2, owner: 1, kind: 'like', target: '1' },
      ],
      posts: [{ id: 1, status: '公开', owner: 2, title: '帖子' }],
      memberships: Array.from({ length: 260 }, (_, i) => ({ id: i + 1, circle: 7, owner: 2 })),
      circles: [{ id: 7, name: '圈子', active: true }],
    })
    asStaff()
    const res = await GET()
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.me).toMatchObject({ id: 1, name: '官方管理员', role: 'staff' })
    expect(body.counts.members).toEqual({ 7: 260 })
    expect(body.records.notifications.map((n: Row) => n.id)).toEqual([1])
    expect(body.records.reactions.map((r: Row) => r.id)).toEqual([2])
    const collectionsQueried = new Set(fake.calls.filter((c) => c.method === 'find').map((c) => c.args.collection))
    for (const closed of ['users', 'notifications', 'reactions', 'memberships', 'applications']) {
      expect(collectionsQueried.has(closed)).toBe(true)
    }
    const notificationsQuery = fake.calls.find((c) => c.method === 'find' && c.args.collection === 'notifications')
    expect(notificationsQuery?.args.where).toEqual({ owner: { equals: 1 } })
    const usersQuery = fake.calls.find((c) => c.method === 'find' && c.args.collection === 'users')
    expect(usersQuery?.args.select).toMatchObject({ name: true, role: true, disabled: true })
  })

  it('degrades gracefully when a collection query omits its docs array', async () => {
    const fake = usePayload({ posts: [{ id: 1, status: '公开', owner: 10 }], circles: [{ id: 1, active: true }] })
    const baseFind = fake.payload.find
    fake.payload.find = vi.fn(async (args: any) => {
      const result = await baseFind(args)
      if (['circles', 'feedback', 'replies', 'feedback-replies'].includes(args.collection)) {
        return { ...result, docs: undefined }
      }
      return result
    }) as any
    asGuest()
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.records.replies).toEqual([])
    expect(body.records['feedback-replies']).toEqual([])
    expect(body.counts.members).toEqual({})
  })

  it.each([
    [403, '没有权限执行此操作。'],
    [404, '未找到该记录。'],
    [500, '操作失败，请检查表单后重试。'],
  ])('maps non-public APIError %i to a safe client message without logging', async (status, message) => {
    const fake = usePayload()
    fake.payload.find = vi.fn().mockRejectedValue(new APIError('internal detail', status)) as any
    asGuest()
    const res = await GET()
    expect(res.status).toBe(status)
    expect(await res.json()).toEqual({ error: message })
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('passes through recognised human-readable errors and logs unknown non-Error values', async () => {
    const human = usePayload()
    human.payload.find = vi.fn().mockRejectedValue(new Error('请按顺序操作。')) as any
    asGuest()
    const res = await GET()
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: '请按顺序操作。' })
    expect(consoleError).not.toHaveBeenCalled()

    const unknown = usePayload()
    unknown.payload.find = vi.fn().mockRejectedValue('boom') as any
    asGuest()
    const failed = await GET()
    expect(failed.status).toBe(500)
    expect(consoleError).toHaveBeenCalledWith('Community operation failed', 'unknown')
  })
})

describe('POST /api/community request guards', () => {
  it('rejects cross-site requests', async () => {
    usePayload()
    const res = await send({ action: 'logout' }, { 'sec-fetch-site': 'cross-site' })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: '请求格式无效。' })
    expect(mockPayload).not.toHaveBeenCalled()
  })

  it('rejects non-JSON requests', async () => {
    usePayload()
    const req = new Request('http://localhost:3199/api/community', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: '{"action":"logout"}',
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: '请求格式无效。' })
  })

  it('requires a signed-in user for account actions', async () => {
    usePayload()
    asGuest()
    const res = await send({ action: 'profile', fields: {} })
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: '请先登录。' })
  })

  it('reports unknown actions to signed-in users', async () => {
    usePayload()
    asMember()
    const res = await send({ action: 'teleport' })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: '未知操作。' })
  })
})

describe('POST /api/community authentication', () => {
  it('normalises usernames on successful login and marks secure cookies behind TLS proxies', async () => {
    usePayload()
    auth.login.mockResolvedValue(undefined)
    const res = await send({ action: 'login', username: '  DemoUser ', password: 'secret-123', staff: true }, { 'x-forwarded-proto': 'https' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(auth.login).toHaveBeenCalledWith('demouser', 'secret-123', true, true)
  })

  it('returns 401 when credentials or permissions are rejected', async () => {
    usePayload()
    auth.login.mockRejectedValue(new Error('bad credentials'))
    const res = await send({ action: 'login', username: 'demo', password: 'wrong-password' })
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: '账号或密码不正确，或账号无权访问此入口。' })
  })

  it('logs out the current session', async () => {
    usePayload()
    auth.logout.mockResolvedValue(undefined)
    const res = await send({ action: 'logout' })
    expect(await res.json()).toEqual({ ok: true })
    expect(auth.logout).toHaveBeenCalledTimes(1)
  })

  it('validates registration fields and stores a member account with the registration context', async () => {
    const fake = usePayload()
    const badName = await send({ action: 'register', username: 'ab', password: 'Password1', name: '新同学' })
    expect(badName.status).toBe(400)
    expect((await badName.json()).error).toBe('账号须为 3–40 位字母、数字或下划线。')

    const short = await send({ action: 'register', username: 'valid_user', password: 'short', name: '新同学' })
    expect(short.status).toBe(400)
    expect((await short.json()).error).toBe('密码至少需要 8 位。')

    const noName = await send({ action: 'register', username: 'valid_user', password: 'Password1' })
    expect(noName.status).toBe(400)
    expect((await noName.json()).error).toBe('请填写昵称（最多 40 字）。')

    fake.calls.length = 0
    const ok = await send({ action: 'register', username: 'New_User', password: 'Password1', name: ' 新同学 ' })
    expect(ok.status).toBe(200)
    expect((await ok.json()).ok).toBe(true)
    expect(fake.calls).toContainEqual(expect.objectContaining({
      method: 'create',
      args: expect.objectContaining({
        collection: 'users',
        overrideAccess: false,
        context: { communityRegister: true },
        data: expect.objectContaining({ username: 'new_user', password: 'Password1', name: '新同学', identity: '其他', role: 'member' }),
      }),
    }))
  })
})

describe('POST /api/community member actions', () => {
  it('lets a member update their own profile', async () => {
    const fake = usePayload({ users: [{ ...member }] })
    asMember()
    const res = await send({ action: 'profile', fields: { name: ' 新昵称 ', identity: '科研人员', institution: '研究院', bio: '简介' } })
    expect(res.status).toBe(200)
    expect(fake.tables.users[0]).toMatchObject({ id: 2, name: '新昵称', identity: '科研人员', institution: '研究院', bio: '简介' })
  })

  it('rejects invalid profile values', async () => {
    usePayload()
    asMember()
    const missing = await send({ action: 'profile', fields: { identity: '其他' } })
    expect((await missing.json()).error).toBe('请填写昵称（最多 40 字）。')
    const wrongIdentity = await send({ action: 'profile', fields: { name: '甲', identity: '外星人' } })
    expect(wrongIdentity.status).toBe(400)
    expect((await wrongIdentity.json()).error).toBe('选项无效。')
  })

  it('lets a member join and leave a circle', async () => {
    const fake = usePayload({ circles: [{ id: 1, name: '产品圈子', active: true }], memberships: [{ id: 10, circle: 1, owner: 2 }] })
    asMember()
    const joined = await send({ action: 'join', id: '1' })
    expect(joined.status).toBe(200)
    expect(fake.tables.memberships).toContainEqual(expect.objectContaining({ circle: 1, owner: 2, author: '成员甲' }))

    const left = await send({ action: 'leave', id: '10' })
    expect(left.status).toBe(200)
    expect(fake.tables.memberships.some((row) => row.id === 10)).toBe(false)
  })

  it('creates and edits a post, rejecting edits to posts the member cannot manage', async () => {
    const fake = usePayload({ posts: [{ id: 9, owner: 2, status: '草稿', circle: 1, category: 2 }, { id: 12, owner: 2, status: '隐藏', circle: 1, category: 2 }] })
    asMember()
    const created = await send({ action: 'post', fields: { circle: '1', category: '2', title: '新帖子标题', body: '正文内容', status: '公开' } })
    expect(created.status).toBe(200)
    expect(fake.tables.posts).toContainEqual(expect.objectContaining({ owner: 2, author: '成员甲', circle: '1', category: '2', title: '新帖子标题', body: '正文内容', status: '公开' }))

    const edited = await send({ action: 'post', id: '9', fields: { circle: '1', category: '2', title: '修改标题', body: '修改正文', status: '公开' } })
    expect(edited.status).toBe(200)
    expect(fake.tables.posts.find((row) => row.id === 9)).toMatchObject({ title: '修改标题', status: '公开' })

    const hidden = await send({ action: 'post', id: '12', fields: { circle: '1', category: '2', title: 'x', body: 'y', status: '草稿' } })
    expect(hidden.status).toBe(400)
    expect((await hidden.json()).error).toBe('此帖子无法编辑。')

    asStaff()
    const staffHidden = await send({ action: 'post', id: '12', fields: { circle: '1', category: '2', title: '官方编辑', body: 'y', status: '公开' } })
    expect(staffHidden.status).toBe(200)
    expect(fake.tables.posts.find((row) => row.id === 12)).toMatchObject({ status: '隐藏', title: '官方编辑' })

    await send({ action: 'post-moderate', id: '9', fields: { mode: 'delete' } })
    const deleted = await send({ action: 'post', id: '9', fields: { circle: '1', category: '2', title: 'x', body: 'y', status: '公开' } })
    expect(deleted.status).toBe(400)
    expect((await deleted.json()).error).toBe('此帖子无法编辑。')
  })

  it('validates required post fields', async () => {
    usePayload()
    asMember()
    const noTitle = await send({ action: 'post', fields: { circle: '1', category: '2', body: '正文', status: '公开' } })
    expect((await noTitle.json()).error).toBe('请填写帖子标题（最多 150 字）。')
    const badId = await send({ action: 'post', fields: { circle: {}, category: '2', title: 't', body: 'b', status: '公开' } })
    expect(badId.status).toBe(400)
    expect((await badId.json()).error).toBe('记录编号无效。')
  })

  it('creates a reply and notifies the post and parent authors', async () => {
    const fake = usePayload({
      posts: [{ id: 3, owner: 5, title: '求助帖', status: '公开', circle: 1, category: 2 }],
      replies: [{ id: 7, post: 3, owner: 6, hidden: false }],
    })
    asMember()
    const res = await send({ action: 'reply', id: '3', fields: { body: '我的回复', parent: '7' } })
    expect(res.status).toBe(200)
    expect(fake.tables.replies).toContainEqual(expect.objectContaining({ post: 3, parent: 7, owner: 2, author: '成员甲', body: '我的回复', official: false }))
    expect(fake.tables.notifications).toContainEqual(expect.objectContaining({ owner: 5, title: '成员甲 回复了你的帖子', url: '/post/3', kind: '回复我的' }))
    expect(fake.tables.notifications).toContainEqual(expect.objectContaining({ owner: 6, title: '成员甲 回复了你', url: '/post/3' }))
  })

  it('refuses replies to hidden parents and notifies no one for self replies', async () => {
    const fake = usePayload({
      posts: [{ id: 3, owner: 2, title: '自己的帖子', status: '公开', circle: 1, category: 2 }],
      replies: [{ id: 7, post: 3, owner: 6, hidden: true }],
    })
    asMember()
    const blocked = await send({ action: 'reply', id: '3', fields: { body: '回复', parent: '7' } })
    expect(blocked.status).toBe(400)
    expect((await blocked.json()).error).toBe('不能回复已隐藏的内容。')

    const res = await send({ action: 'reply', id: '3', fields: { body: '自己的回复' } })
    expect(res.status).toBe(200)
    expect(fake.tables.notifications ?? []).toHaveLength(0)
  })

  it('lets the help-post author adopt a visible reply as the solution', async () => {
    const fake = usePayload({
      posts: [{ id: 1, owner: 2, category: 5, status: '公开' }],
      categories: [{ id: 5, name: '使用求助' }],
      replies: [{ id: 8, post: 1, hidden: false, owner: 6 }],
    })
    asMember()
    const res = await send({ action: 'solution', id: '1', fields: { reply: '8' } })
    expect(res.status).toBe(200)
    expect(fake.tables.posts[0].solution).toBe(8)
  })

  it('rejects solution adoption for non-authors or non-help categories', async () => {
    usePayload({
      posts: [{ id: 1, owner: 3, category: 5 }, { id: 2, owner: 2, category: 6 }],
      categories: [{ id: 5, name: '使用求助' }, { id: 6, name: '经验分享' }],
      replies: [{ id: 8, post: 1, hidden: false }],
    })
    asMember()
    const notOwner = await send({ action: 'solution', id: '1', fields: { reply: '8' } })
    expect(notOwner.status).toBe(403)
    expect((await notOwner.json()).error).toBe('只有求助帖作者可采纳该帖的可见回复。')
    const wrongCategory = await send({ action: 'solution', id: '2', fields: { reply: '8' } })
    expect(wrongCategory.status).toBe(403)
  })

  it('toggles likes and removes them on second click', async () => {
    const fake = usePayload({
      posts: [{ id: 1, status: '公开', owner: 5, title: '帖子', circle: 1, category: 2 }],
    })
    asMember()
    const liked = await send({ action: 'reaction', id: '1', fields: { kind: 'like' } })
    expect(liked.status).toBe(200)
    expect(fake.tables.reactions).toContainEqual(expect.objectContaining({ owner: 2, kind: 'like', target: '1' }))
    expect(fake.tables.notifications).toContainEqual(expect.objectContaining({ owner: 5, title: '成员甲 点赞了你的帖子', kind: '点赞与支持' }))

    const unliked = await send({ action: 'reaction', id: '1', fields: { kind: 'like' } })
    expect(unliked.status).toBe(200)
    expect(fake.tables.reactions).toHaveLength(0)
  })

  it('guards reactions against invalid targets and duplicate reports', async () => {
    usePayload({
      posts: [{ id: 1, status: '草稿', owner: 5 }, { id: 2, status: '公开', owner: 5, title: '公开帖' }],
      feedback: [{ id: 3, visibility: '仅本人及官方可见', owner: 5 }],
      replies: [{ id: 4, post: 1, hidden: false }],
      reactions: [{ id: 9, owner: 2, kind: 'report', target: '2' }],
    })
    asMember()
    const hiddenPost = await send({ action: 'reaction', id: '1', fields: { kind: 'like' } })
    expect((await hiddenPost.json()).error).toBe('此内容不接受互动。')
    const privateFeedback = await send({ action: 'reaction', id: '3', fields: { kind: 'support' } })
    expect((await privateFeedback.json()).error).toBe('此内容不接受互动。')
    const draftReply = await send({ action: 'reaction', id: '4', fields: { kind: 'reply-like' } })
    expect((await draftReply.json()).error).toBe('此内容不接受互动。')
    const duplicateReport = await send({ action: 'reaction', id: '2', fields: { kind: 'report' } })
    expect(duplicateReport.status).toBe(400)
    expect((await duplicateReport.json()).error).toBe('你已经举报过这条内容。')
    const badKind = await send({ action: 'reaction', id: '2', fields: { kind: 'love' } })
    expect((await badKind.json()).error).toBe('选项无效。')
  })

  it('supports public feedback and stores reports without notifying the target owner', async () => {
    const fake = usePayload({
      feedback: [{ id: 3, visibility: '公开', owner: 5, title: '公开反馈' }],
      posts: [{ id: 2, status: '公开', owner: 5, title: '帖子' }],
    })
    asMember()
    const support = await send({ action: 'reaction', id: '3', fields: { kind: 'support' } })
    expect(support.status).toBe(200)
    expect(fake.tables.reactions).toContainEqual(expect.objectContaining({ owner: 2, kind: 'support', target: '3' }))
    expect(fake.tables.notifications).toContainEqual(expect.objectContaining({ owner: 5, title: '成员甲 支持了你的反馈', url: '/feedback/3', kind: '点赞与支持' }))

    const report = await send({ action: 'reaction', id: '2', fields: { kind: 'report' } })
    expect(report.status).toBe(200)
    expect(fake.tables.reactions).toContainEqual(expect.objectContaining({ owner: 2, kind: 'report', target: '2' }))
    expect(fake.tables.notifications).toHaveLength(1)
  })

  it('submits product feedback with structured details and generated number', async () => {
    const fake = usePayload({ products: [{ id: 1, name: '国高' }] })
    asMember()
    const res = await send({
      action: 'feedback',
      fields: {
        product: '1',
        title: '导出功能报错',
        body: '点击导出后白屏',
        type: '产品问题',
        visibility: '公开',
        details: { 使用环境: 'macOS 15', 问题复现步骤: '打开页面并导出', 实际结果: '白屏', 预期结果: '下载 PDF' },
      },
    })
    expect(res.status).toBe(200)
    const created = fake.tables.feedback[0]
    expect(created).toMatchObject({ owner: 2, author: '成员甲', product: '1', title: '导出功能报错', type: '产品问题', visibility: '公开', status: '待处理' })
    expect(created.number).toMatch(/^GG-\d{4}-[0-9A-F-]{12}$/)
    expect(created.details).toContain('使用环境\nmacOS 15')
    expect(created.details).toContain('问题复现步骤\n打开页面并导出')
    expect(created.history).toHaveLength(1)
    expect(created.history[0]).toMatchObject({ status: '待处理', author: '成员甲', body: '反馈已提交，等待官方受理。' })

    const linked = await send({
      action: 'feedback',
      fields: { product: '1', test: '7', type: '测试反馈', title: '测试反馈', body: '测试反馈正文', visibility: '公开' },
    })
    expect(linked.status).toBe(200)
    expect(fake.tables.feedback[1]).toMatchObject({ test: '7', type: '测试反馈', product: '1', visibility: '公开' })
  })

  it('rejects feedback with invalid type, visibility or missing product', async () => {
    usePayload()
    asMember()
    const badType = await send({ action: 'feedback', fields: { product: '1', type: '投诉', title: 't', body: 'b', visibility: '公开' } })
    expect((await badType.json()).error).toBe('选项无效。')
    const badVisibility = await send({ action: 'feedback', fields: { product: '1', type: '功能建议', title: 't', body: 'b', visibility: '所有人' } })
    expect((await badVisibility.json()).error).toBe('选项无效。')
    const noProduct = await send({ action: 'feedback', fields: { type: '功能建议', title: 't', body: 'b', visibility: '公开' } })
    expect((await noProduct.json()).error).toBe('记录编号无效。')
  })

  it('applies to a test activity with structured fields', async () => {
    const fake = usePayload({ tests: [{ id: 1, product: 1, title: '内测', status: '招募中' }] })
    asMember()
    const res = await send({
      action: 'apply',
      id: '1',
      fields: { identity: '博士生', institution: '某高校', contact: 'wx-1', used: true, body: '希望参与内测' },
    })
    expect(res.status).toBe(200)
    expect(fake.tables.applications).toContainEqual(expect.objectContaining({ owner: 2, author: '成员甲', test: 1, identity: '博士生', institution: '某高校', contact: 'wx-1', used: true, body: '希望参与内测' }))

    const missing = await send({ action: 'apply', id: '1', fields: { identity: '博士生', body: '理由' } })
    expect((await missing.json()).error).toBe('请填写所属机构（最多 300 字）。')
  })

  it('moves an approved applicant through participation states', async () => {
    const fake = usePayload({
      tests: [{ id: 1, product: 1, title: '内测', status: '招募中' }],
      applications: [{ id: 5, owner: 2, test: 1, review: '审核通过', participation: '未开始' }],
    })
    asMember()
    const started = await send({ action: 'participate', id: '5', fields: { participation: '测试中' } })
    expect(started.status).toBe(200)
    expect(fake.tables.applications[0]).toMatchObject({ participation: '测试中', finishedAt: null })

    const finished = await send({ action: 'participate', id: '5', fields: { participation: '已完成' } })
    expect(finished.status).toBe(200)
    expect(fake.tables.applications[0].participation).toBe('已完成')
    expect(typeof fake.tables.applications[0].finishedAt).toBe('string')

    const invalid = await send({ action: 'participate', id: '5', fields: { participation: '已完成' } })
    expect(invalid.status).toBe(400)
    expect((await invalid.json()).error).toBe('当前不能执行该操作。')
  })

  it('rejects participation changes for unapproved applications or other users', async () => {
    usePayload({
      tests: [{ id: 1, product: 1, title: '内测', status: '招募中' }],
      applications: [
        { id: 5, owner: 2, test: 1, review: '待审核', participation: '未开始' },
        { id: 6, owner: 3, test: 1, review: '审核通过', participation: '未开始' },
      ],
    })
    asMember()
    const pending = await send({ action: 'participate', id: '5', fields: { participation: '测试中' } })
    expect((await pending.json()).error).toBe('仅审核通过后才能开始测试。')
    const other = await send({ action: 'participate', id: '6', fields: { participation: '测试中' } })
    expect(other.status).toBe(400)
    expect((await other.json()).error).toBe('当前不能执行该操作。')
    const badState = await send({ action: 'participate', id: '5', fields: { participation: '请假' } })
    expect((await badState.json()).error).toBe('选项无效。')
  })

  it('allows exit transitions, running-test starts and staff overrides for participation', async () => {
    const fake = usePayload({
      tests: [{ id: 1, product: 1, title: '内测', status: '进行中' }],
      applications: [
        { id: 5, owner: 2, test: 1, review: '审核通过', participation: '未开始' },
        { id: 6, owner: 2, test: 1, review: '审核通过', participation: '测试中' },
        { id: 7, owner: 3, test: 1, review: '审核通过', participation: '未开始' },
        { id: 8, owner: 2, test: 1, review: '审核通过', participation: '未开始' },
      ],
    })
    asMember()
    const exitNotStarted = await send({ action: 'participate', id: '5', fields: { participation: '已退出' } })
    expect(exitNotStarted.status).toBe(200)
    const exitTesting = await send({ action: 'participate', id: '6', fields: { participation: '已退出' } })
    expect(exitTesting.status).toBe(200)
    const startOnRunningTest = await send({ action: 'participate', id: '8', fields: { participation: '测试中' } })
    expect(startOnRunningTest.status).toBe(200)
    expect(fake.tables.applications.find((a) => a.id === 8)?.participation).toBe('测试中')

    const otherMember = await send({ action: 'participate', id: '7', fields: { participation: '测试中' } })
    expect(otherMember.status).toBe(400)
    expect((await otherMember.json()).error).toBe('当前不能执行该操作。')

    asStaff()
    const staffOverride = await send({ action: 'participate', id: '7', fields: { participation: '测试中' } })
    expect(staffOverride.status).toBe(200)
    expect(fake.tables.applications.find((a) => a.id === 7)?.participation).toBe('测试中')
  })

  it('reads and marks notifications owned by the member', async () => {
    const fake = usePayload({
      notifications: [
        { id: 1, owner: 2, read: false, title: '甲' },
        { id: 2, owner: 3, read: false, title: '乙' },
        { id: 3, owner: 2, read: false, title: '丙' },
        { id: 4, owner: 2, read: true, title: '丁' },
        { id: 5, owner: 3, read: false, title: '戊' },
      ],
    })
    asMember()
    const one = await send({ action: 'read', id: '1' })
    expect(one.status).toBe(200)
    expect(fake.tables.notifications.find((n) => n.id === 1)?.read).toBe(true)

    const forbidden = await send({ action: 'read', id: '2' })
    expect(forbidden.status).toBe(403)
    expect((await forbidden.json()).error).toBe('只能标记自己的消息。')

    const all = await send({ action: 'read-all' })
    expect(all.status).toBe(200)
    expect(fake.tables.notifications.filter((n) => n.owner === 2).every((n) => n.read === true)).toBe(true)
    expect(fake.tables.notifications.find((n) => n.id === 5)?.read).toBe(false)
  })

  it('lets the owner or staff append to a feedback thread', async () => {
    const fake = usePayload({
      feedback: [
        { id: 12, owner: 2, title: '反馈', visibility: '公开', status: '待处理' },
        { id: 13, owner: 2, title: '私密反馈', visibility: '仅本人及官方可见', status: '待处理' },
      ],
    })
    asMember()
    const own = await send({ action: 'feedback-reply', id: '12', fields: { body: '补充截图' } })
    expect(own.status).toBe(200)
    expect(fake.tables['feedback-replies']).toContainEqual(expect.objectContaining({ feedback: 12, owner: 2, official: false, recipient: 2, public: true, body: '补充截图' }))

    const privateThread = await send({ action: 'feedback-reply', id: '13', fields: { body: '私密补充' } })
    expect(privateThread.status).toBe(200)
    expect(fake.tables['feedback-replies'].find((r) => r.feedback === 13)?.public).toBe(false)

    asMember({ ...member, id: 3, name: '其他成员' })
    const stranger = await send({ action: 'feedback-reply', id: '12', fields: { body: '插话' } })
    expect(stranger.status).toBe(403)
    expect((await stranger.json()).error).toBe('仅提交者和官方可补充这条反馈。')
  })
})

describe('POST /api/community staff actions', () => {
  it('blocks every staff-only action for members', async () => {
    usePayload({ posts: [{ id: 1, owner: 5, status: '公开' }] })
    asMember()
    for (const action of ['user-toggle', 'category', 'post-moderate', 'reply-moderate', 'test', 'test-status', 'review', 'progress']) {
      const res = await send({ action, id: '1', fields: { mode: 'hide' } })
      expect(res.status).toBe(403)
      expect((await res.json()).error).toBe('此操作仅限社区管理员。')
    }
  })

  it('toggles member accounts but refuses to disable staff accounts', async () => {
    const fake = usePayload({
      users: [
        { id: 1, name: '管理员', role: 'staff', disabled: false },
        { id: 2, name: '成员', role: 'member', disabled: false },
      ],
    })
    asStaff()
    const disabled = await send({ action: 'user-toggle', id: '2' })
    expect(disabled.status).toBe(200)
    expect(fake.tables.users.find((u) => u.id === 2)?.disabled).toBe(true)
    const staffTarget = await send({ action: 'user-toggle', id: '1' })
    expect(staffTarget.status).toBe(400)
    expect((await staffTarget.json()).error).toBe('不能停用管理员账号。')
  })

  it('creates and updates taxonomy records with validation', async () => {
    const fake = usePayload({ categories: [{ id: 5, name: '旧分类', body: '', active: true, order: 1 }] })
    asStaff()
    const noName = await send({ action: 'category', fields: {} })
    expect((await noName.json()).error).toBe('请填写名称（最多 80 字）。')
    const badOrder = await send({ action: 'category', fields: { name: '分类', order: -1 } })
    expect((await badOrder.json()).error).toBe('请输入有效的非负整数。')

    const created = await send({ action: 'category', fields: { name: '新分类', body: '说明', active: true, order: 3 } })
    expect(created.status).toBe(200)
    expect(fake.tables.categories).toContainEqual(expect.objectContaining({ name: '新分类', body: '说明', active: true, order: 3 }))

    const updated = await send({ action: 'category', id: '5', fields: { name: '改名分类', active: false, order: 2 } })
    expect(updated.status).toBe(200)
    expect(fake.tables.categories.find((c) => c.id === 5)).toMatchObject({ name: '改名分类', active: false, order: 2 })

    const badWebsite = await send({ action: 'product', fields: { name: '产品', website: 'ftp://example.com', icon: 'spark', active: true } })
    expect((await badWebsite.json()).error).toBe('链接必须是有效的 HTTP 或 HTTPS 地址。')
    const missingWebsite = await send({ action: 'product', fields: { name: '产品', icon: 'spark' } })
    expect((await missingWebsite.json()).error).toBe('请填写官方网站（最多 300 字）。')
    const badIcon = await send({ action: 'product', fields: { name: '产品', website: 'https://example.com', icon: 'rocket' } })
    expect((await badIcon.json()).error).toBe('选项无效。')
    const product = await send({ action: 'product', fields: { name: '产品', website: 'https://example.com', icon: 'book', body: '简介', active: true, order: 1 } })
    expect(product.status).toBe(200)
    expect(fake.tables.products[0]).toMatchObject({ website: 'https://example.com', icon: 'book' })

    const badKind = await send({ action: 'circle', fields: { name: '圈子', product: '1', kind: '随便' } })
    expect((await badKind.json()).error).toBe('选项无效。')
    const noProduct = await send({ action: 'circle', fields: { name: '圈子', kind: '产品圈子' } })
    expect((await noProduct.json()).error).toBe('记录编号无效。')
    const circle = await send({ action: 'circle', fields: { name: '圈子', product: '1', kind: '产品圈子', body: '介绍', announcement: '公告', active: true, order: 2 } })
    expect(circle.status).toBe(200)
    expect(fake.tables.circles[0]).toMatchObject({ product: '1', kind: '产品圈子', announcement: '公告' })
  })

  it('moderates posts with pin, feature, hide, restore and delete modes', async () => {
    const fake = usePayload({
      posts: [
        { id: 1, owner: 2, title: '甲帖', status: '公开', pinned: false, featured: false },
        { id: 2, owner: 2, title: '乙帖', status: '公开', pinned: false, featured: false },
        { id: 3, owner: 2, title: '丙帖', status: '公开', pinned: false, featured: false },
        { id: 4, owner: 2, title: '丁帖', status: '公开', pinned: false, featured: false },
        { id: 5, owner: 2, title: '戊帖', status: '公开', pinned: false, featured: false },
      ],
    })
    asStaff()
    await send({ action: 'post-moderate', id: '1', fields: { mode: 'pin' } })
    await send({ action: 'post-moderate', id: '2', fields: { mode: 'feature' } })
    await send({ action: 'post-moderate', id: '3', fields: { mode: 'hide' } })
    await send({ action: 'post-moderate', id: '3', fields: { mode: 'restore' } })
    await send({ action: 'post-moderate', id: '4', fields: { mode: 'delete' } })
    expect(fake.tables.posts[0]).toMatchObject({ pinned: true })
    expect(fake.tables.posts[1]).toMatchObject({ featured: true })
    expect(fake.tables.posts[2]).toMatchObject({ status: '公开' })
    expect(fake.tables.posts[3]).toMatchObject({ status: '已删除' })
  })

  it('allows members to delete their own post but not hide or delete posts they do not own', async () => {
    const fake = usePayload({
      posts: [
        { id: 7, owner: 2, status: '公开', title: '自己的帖' },
        { id: 8, owner: 3, status: '公开', title: '他人帖' },
      ],
    })
    asMember()
    const hideOther = await send({ action: 'post-moderate', id: '8', fields: { mode: 'hide' } })
    expect(hideOther.status).toBe(403)
    const deleteOther = await send({ action: 'post-moderate', id: '8', fields: { mode: 'delete' } })
    expect(deleteOther.status).toBe(403)
    expect(fake.tables.posts.find((p) => p.id === 8)?.status).toBe('公开')

    const deleteOwn = await send({ action: 'post-moderate', id: '7', fields: { mode: 'delete' } })
    expect(deleteOwn.status).toBe(200)
    expect(fake.tables.posts.find((p) => p.id === 7)?.status).toBe('已删除')
  })

  it('moderates replies by hiding, unhiding and deleting', async () => {
    const fake = usePayload({ replies: [{ id: 4, post: 1, hidden: false, owner: 2 }, { id: 5, post: 1, hidden: false, owner: 2 }] })
    asStaff()
    await send({ action: 'reply-moderate', id: '4', fields: { mode: 'hide' } })
    expect(fake.tables.replies.find((r) => r.id === 4)?.hidden).toBe(true)
    await send({ action: 'reply-moderate', id: '4', fields: { mode: 'hide' } })
    expect(fake.tables.replies.find((r) => r.id === 4)?.hidden).toBe(false)
    await send({ action: 'reply-moderate', id: '5', fields: { mode: 'delete' } })
    expect(fake.tables.replies.some((r) => r.id === 5)).toBe(false)
  })

  it('creates and updates beta test activities with date ordering validation', async () => {
    const fake = usePayload({ tests: [{ id: 9, title: '旧活动', status: '草稿' }] })
    asStaff()
    const missing = await send({ action: 'test', fields: { product: '1', title: '内测', status: '招募中' } })
    expect((await missing.json()).error).toBe('请填写活动简介（最多 10000 字）。')
    const badStatus = await send({ action: 'test', fields: { product: '1', title: '内测', body: '简介', status: '进行中' } })
    expect(badStatus.status).toBe(200)

    const invalidDate = await send({ action: 'test', fields: { product: '1', title: '内测', body: '简介', status: '草稿', openAt: 'not-a-date' } })
    expect((await invalidDate.json()).error).toBe('时间格式无效。')
    const badCapacity = await send({ action: 'test', fields: { product: '1', title: '内测', body: '简介', status: '草稿', capacity: -5 } })
    expect((await badCapacity.json()).error).toBe('请输入有效的非负整数。')

    const ok = await send({
      action: 'test',
      fields: {
        product: '1', title: '新内测', body: '活动简介', goal: '目标', tasks: '任务', requirements: '要求', instructions: '说明',
        website: 'https://example.com', openAt: '2026-07-01T00:00:00.000Z', closeAt: '2026-07-10T00:00:00.000Z',
        startAt: '2026-07-11T00:00:00.000Z', endAt: '2026-07-20T00:00:00.000Z', capacity: 50, requiresReview: true, status: '草稿',
      },
    })
    expect(ok.status).toBe(200)
    expect(fake.tables.tests).toContainEqual(expect.objectContaining({ product: '1', title: '新内测', capacity: 50, requiresReview: true, website: 'https://example.com' }))

    const statusUpdate = await send({ action: 'test-status', id: '9', fields: { status: '招募中' } })
    expect(statusUpdate.status).toBe(200)
    expect(fake.tables.tests.find((t) => t.id === 9)?.status).toBe('招募中')
    const invalidStatus = await send({ action: 'test-status', id: '9', fields: { status: '暂停' } })
    expect((await invalidStatus.json()).error).toBe('选项无效。')
  })

  it('reviews applications and notifies applicants', async () => {
    const fake = usePayload({
      tests: [{ id: 1, title: '内测活动', status: '招募中', product: 1 }],
      applications: [
        { id: 5, owner: 2, test: 1, review: '待审核', participation: '未开始', finishedAt: null },
        { id: 6, owner: 2, test: 1, review: '待审核', participation: '测试中', finishedAt: null },
      ],
    })
    asStaff()
    const approved = await send({ action: 'review', id: '5', fields: { review: '审核通过', decision: '符合条件' } })
    expect(approved.status).toBe(200)
    expect(fake.tables.applications.find((a) => a.id === 5)).toMatchObject({ review: '审核通过', decision: '符合条件' })
    expect(fake.tables.notifications).toContainEqual(expect.objectContaining({ owner: 2, title: '内测报名 · 审核通过', url: '/test/1', kind: '内测通知' }))

    const rejected = await send({ action: 'review', id: '6', fields: { review: '审核拒绝', decision: '名额已满' } })
    expect(rejected.status).toBe(200)
    expect(fake.tables.applications.find((a) => a.id === 6)).toMatchObject({ review: '审核拒绝', participation: '未开始', finishedAt: null })

    const missingDecision = await send({ action: 'review', id: '5', fields: { review: '审核通过' } })
    expect((await missingDecision.json()).error).toBe('请填写审核说明（最多 4000 字）。')
    const badReview = await send({ action: 'review', id: '5', fields: { review: '通过', decision: 'x' } })
    expect((await badReview.json()).error).toBe('选项无效。')
  })

  it('updates feedback progress, appends history and notifies the owner', async () => {
    const fake = usePayload({
      feedback: [
        { id: 12, owner: 2, title: '导出报错', status: '待处理', history: [{ status: '待处理', author: '成员甲', body: '提交', at: '2026-01-01T00:00:00.000Z' }] },
        { id: 13, owner: 2, title: '无历史反馈', status: '待处理' },
      ],
    })
    asStaff()
    const res = await send({
      action: 'progress',
      id: '12',
      fields: { status: '处理中', body: '已受理并开始排查', version: 'v1.2.0', assignee: '张三', priority: '高', targetAt: '2026-08-01T00:00:00.000Z', notes: '内部备注' },
    })
    expect(res.status).toBe(200)
    const updated = fake.tables.feedback[0]
    expect(updated).toMatchObject({ status: '处理中', version: 'v1.2.0', assignee: '张三', priority: '高', notes: '内部备注', targetAt: '2026-08-01T00:00:00.000Z' })
    expect(updated.history).toHaveLength(2)
    expect(updated.history[1]).toMatchObject({ status: '处理中', author: '官方管理员', body: '已受理并开始排查', version: 'v1.2.0' })
    expect(fake.tables.notifications).toContainEqual(expect.objectContaining({ owner: 2, title: '反馈进展 · 处理中', url: '/feedback/12', kind: '反馈进展' }))

    const missingBody = await send({ action: 'progress', id: '12', fields: { status: '已完成' } })
    expect((await missingBody.json()).error).toBe('请填写公开处理说明（最多 8000 字）。')
    const badPriority = await send({ action: 'progress', id: '12', fields: { status: '已完成', body: '完成', priority: '紧急' } })
    expect((await badPriority.json()).error).toBe('选项无效。')
    const badDate = await send({ action: 'progress', id: '12', fields: { status: '已完成', body: '完成', priority: '高', targetAt: 'tomorrow' } })
    expect((await badDate.json()).error).toBe('时间格式无效。')

    const noHistory = await send({ action: 'progress', id: '13', fields: { status: '已计划', body: '已纳入计划', priority: '中' } })
    expect(noHistory.status).toBe(200)
    expect(fake.tables.feedback.find((f) => f.id === 13)?.history).toHaveLength(1)
  })

  it('lets staff append official feedback replies and notifies the owner', async () => {
    const fake = usePayload({ feedback: [{ id: 12, owner: 2, title: '反馈', visibility: '公开', status: '待处理' }] })
    asStaff()
    const res = await send({ action: 'feedback-reply', id: '12', fields: { body: '感谢反馈，已修复' } })
    expect(res.status).toBe(200)
    expect(fake.tables['feedback-replies']).toContainEqual(expect.objectContaining({ feedback: 12, official: true, recipient: 2, public: true, body: '感谢反馈，已修复' }))
    expect(fake.tables.notifications).toContainEqual(expect.objectContaining({ owner: 2, title: '官方回复了你的反馈', url: '/feedback/12', kind: '反馈进展' }))
  })
})
