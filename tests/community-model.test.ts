import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  activityStates,
  collections,
  feedbackFields,
  feedbackStates,
  feedbackTypes,
  identities,
  participationStates,
  reviewStates,
  testState,
} from '@/lib/community-model'

describe('community model constants', () => {
  it('exposes the expected state/type enumerations', () => {
    expect(feedbackStates).toEqual(['待处理', '已受理', '处理中', '已计划', '已完成', '暂不采纳'])
    expect(activityStates).toEqual(['草稿', '待招募', '招募中', '招募截止', '进行中', '已结束', '已取消'])
    expect(feedbackTypes).toEqual(['产品问题', '功能建议', '测试反馈'])
    expect(identities).toEqual(['高校教师', '科研人员', '博士生', '硕士生', '其他'])
    expect(reviewStates).toEqual(['待审核', '审核通过', '审核拒绝'])
    expect(participationStates).toEqual(['未开始', '测试中', '已完成', '已退出'])
  })

  it('defines a detail form for every feedback type', () => {
    for (const type of feedbackTypes) expect(feedbackFields[type]?.length).toBeGreaterThan(0)
  })

  it('lists every community collection slug', () => {
    expect(collections).toEqual([
      'products', 'categories', 'circles', 'memberships', 'posts', 'replies', 'tests',
      'applications', 'feedback', 'feedback-replies', 'reactions', 'notifications', 'users',
    ])
  })
})

describe('testState', () => {
  const now = new Date('2026-06-15T12:00:00.000Z')
  const past = '2026-06-01T00:00:00.000Z'
  const future = '2026-07-01T00:00:00.000Z'

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns terminal statuses unchanged', () => {
    for (const status of ['草稿', '已取消', '已结束']) {
      expect(testState({ status })).toBe(status)
    }
  })

  it('marks an event ended once endAt has passed', () => {
    vi.useFakeTimers().setSystemTime(now)
    expect(testState({ status: '进行中', endAt: past })).toBe('已结束')
    expect(testState({ status: '招募中', endAt: past })).toBe('已结束')
  })

  it('keeps an explicitly running event in progress', () => {
    vi.useFakeTimers().setSystemTime(now)
    expect(testState({ status: '进行中', endAt: future })).toBe('进行中')
  })

  it('waits for openAt to arrive', () => {
    vi.useFakeTimers().setSystemTime(now)
    expect(testState({ status: '招募中', openAt: future, endAt: future })).toBe('待招募')
  })

  it('closes recruitment after closeAt and advances to running when startAt is reached', () => {
    vi.useFakeTimers().setSystemTime(now)
    expect(testState({ status: '招募中', openAt: past, closeAt: past, startAt: future, endAt: future })).toBe('招募截止')
    expect(testState({ status: '招募中', openAt: past, closeAt: past, startAt: past, endAt: future })).toBe('进行中')
    expect(testState({ status: '招募中', openAt: past, closeAt: past, endAt: future })).toBe('进行中')
  })

  it('opens recruitment when a pending event has an openAt and is within its window', () => {
    vi.useFakeTimers().setSystemTime(now)
    expect(testState({ status: '待招募', openAt: past, closeAt: future, endAt: future })).toBe('招募中')
  })

  it('falls through to the stored status when no dates apply', () => {
    vi.useFakeTimers().setSystemTime(now)
    expect(testState({ status: '待招募' })).toBe('待招募')
    expect(testState({ status: '招募中' })).toBe('招募中')
    expect(testState({ status: '已结束' })).toBe('已结束')
  })
})
