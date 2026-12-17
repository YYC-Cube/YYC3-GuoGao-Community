import { beforeEach, describe, expect, it, vi } from 'vitest'

const { cookieJar, setCalls, deleteCalls, payloadMocks } = vi.hoisted(() => ({
  cookieJar: new Map<string, string>(),
  setCalls: [] as Array<{ name: string; value: string; options?: Record<string, unknown> }>,
  deleteCalls: [] as string[],
  payloadMocks: { getPayload: vi.fn(), JWTAuthentication: vi.fn() },
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined),
    set: (name: string, value: string, options?: Record<string, unknown>) => {
      cookieJar.set(name, value)
      setCalls.push({ name, value, options })
    },
    delete: (name: string) => {
      cookieJar.delete(name)
      deleteCalls.push(name)
    },
  }),
}))

vi.mock('payload', () => ({
  getPayload: payloadMocks.getPayload,
  JWTAuthentication: payloadMocks.JWTAuthentication,
}))

vi.mock('@payload-config', () => ({ default: { mocked: true } }))

import { createAppAuth, getCommunityPayload } from '@/lib/app-auth'

beforeEach(() => {
  vi.clearAllMocks()
  cookieJar.clear()
  setCalls.length = 0
  deleteCalls.length = 0
})

describe('getCommunityPayload', () => {
  it('resolves Payload with the shared project config', async () => {
    const fakePayload = { kind: 'payload' }
    payloadMocks.getPayload.mockResolvedValue(fakePayload)
    await expect(getCommunityPayload()).resolves.toBe(fakePayload)
    expect(payloadMocks.getPayload).toHaveBeenCalledWith({ config: { mocked: true } })
  })
})

describe('createAppAuth(...).current', () => {
  const auth = createAppAuth('users')

  it('returns null without touching Payload when no session cookie exists', async () => {
    await expect(auth.current()).resolves.toBeNull()
    expect(payloadMocks.getPayload).not.toHaveBeenCalled()
    expect(payloadMocks.JWTAuthentication).not.toHaveBeenCalled()
  })

  it('verifies the session JWT and returns active users-collection accounts', async () => {
    cookieJar.set('app-session', 'token-123')
    const fakePayload = { id: 'payload' }
    payloadMocks.getPayload.mockResolvedValue(fakePayload)
    payloadMocks.JWTAuthentication.mockImplementation(async ({ headers }: { headers: Headers }) => {
      expect(headers.get('Authorization')).toBe('Bearer token-123')
      return { user: { id: 2, collection: 'users', disabled: false, name: '成员甲' } }
    })
    await expect(auth.current()).resolves.toMatchObject({ id: 2, collection: 'users', name: '成员甲' })
    expect(payloadMocks.JWTAuthentication).toHaveBeenCalledWith({
      payload: fakePayload,
      headers: expect.any(Headers),
    })
  })

  it('rejects tokens that belong to another collection or a disabled account', async () => {
    cookieJar.set('app-session', 'token-123')
    payloadMocks.getPayload.mockResolvedValue({})
    payloadMocks.JWTAuthentication.mockResolvedValueOnce({ user: { id: 1, collection: 'admins', disabled: false } })
    await expect(auth.current()).resolves.toBeNull()

    payloadMocks.JWTAuthentication.mockResolvedValueOnce({ user: { id: 2, collection: 'users', disabled: true } })
    await expect(auth.current()).resolves.toBeNull()

    payloadMocks.JWTAuthentication.mockResolvedValueOnce({ user: null })
    await expect(auth.current()).resolves.toBeNull()
  })
})

describe('createAppAuth(...).login and logout', () => {
  const auth = createAppAuth('users')
  let loginMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    loginMock = vi.fn()
    payloadMocks.getPayload.mockResolvedValue({ login: loginMock })
  })

  it('stores an httpOnly session cookie after a successful login', async () => {
    loginMock.mockResolvedValue({ user: { id: 2, role: 'member', disabled: false }, token: 'jwt-token' })
    await auth.login('member1', 'Password1', false, true)
    expect(loginMock).toHaveBeenCalledWith({ collection: 'users', data: { username: 'member1', password: 'Password1' }, overrideAccess: false })
    expect(cookieJar.get('app-session')).toBe('jwt-token')
    expect(setCalls).toEqual([{
      name: 'app-session',
      value: 'jwt-token',
      options: { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 7200 },
    }])
  })

  it('supports non-secure local cookies', async () => {
    loginMock.mockResolvedValue({ user: { id: 2, role: 'member', disabled: false }, token: 'jwt-token' })
    await auth.login('member1', 'Password1', false, false)
    expect(setCalls[0].options?.secure).toBe(false)
  })

  it('refuses disabled accounts, missing tokens and non-staff staff-only logins without setting a cookie', async () => {
    loginMock.mockResolvedValueOnce({ user: { id: 2, role: 'member', disabled: true }, token: 't' })
    await expect(auth.login('member1', 'Password1', false, false)).rejects.toThrow('账号不可用，或不具备管理权限。')

    loginMock.mockResolvedValueOnce({ user: { id: 2, role: 'member', disabled: false }, token: null })
    await expect(auth.login('member1', 'Password1', false, false)).rejects.toThrow('账号不可用，或不具备管理权限。')

    loginMock.mockResolvedValueOnce({ user: { id: 2, role: 'member', disabled: false }, token: 't' })
    await expect(auth.login('member1', 'Password1', true, false)).rejects.toThrow('账号不可用，或不具备管理权限。')

    loginMock.mockResolvedValueOnce({ user: null, token: 't' })
    await expect(auth.login('member1', 'Password1', false, false)).rejects.toThrow('账号不可用，或不具备管理权限。')

    expect(setCalls).toHaveLength(0)
    expect(cookieJar.size).toBe(0)
  })

  it('allows staff-only login for active staff accounts', async () => {
    loginMock.mockResolvedValue({ user: { id: 1, role: 'staff', disabled: false }, token: 'staff-token' })
    await auth.login('admin', 'Password1', true, false)
    expect(cookieJar.get('app-session')).toBe('staff-token')
  })

  it('deletes the session cookie on logout', async () => {
    cookieJar.set('app-session', 'jwt-token')
    await auth.logout()
    expect(cookieJar.has('app-session')).toBe(false)
    expect(deleteCalls).toEqual(['app-session'])
  })
})
