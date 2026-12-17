export const feedbackStates = ['待处理','已受理','处理中','已计划','已完成','暂不采纳']
export const activityStates = ['草稿','待招募','招募中','招募截止','进行中','已结束','已取消']
export const feedbackTypes = ['产品问题','功能建议','测试反馈']
export const identities = ['高校教师','科研人员','博士生','硕士生','其他']
export const reviewStates = ['待审核','审核通过','审核拒绝']
export const participationStates = ['未开始','测试中','已完成','已退出']
export const feedbackFields: Record<string,string[]> = {
  产品问题:['使用环境','问题发生时间','问题复现步骤','实际结果','预期结果'],
  功能建议:['当前使用场景','遇到的困难','希望增加或优化的功能','预期改善效果'],
  测试反馈:['所测试的功能','测试结果','发现的问题','优化建议'],
}
export const collections = ['products','categories','circles','memberships','posts','replies','tests','applications','feedback','feedback-replies','reactions','notifications','users'] as const
export type Domain = typeof collections[number]
export function testState(test: {status:string; openAt?:string; closeAt?:string; startAt?:string; endAt?:string}) {
  if (['草稿','已取消','已结束'].includes(test.status)) return test.status
  const now = Date.now()
  if (test.endAt && now > Date.parse(test.endAt)) return '已结束'
  if (test.status === '进行中') return '进行中'
  if (test.openAt && now < Date.parse(test.openAt)) return '待招募'
  if (test.closeAt && now > Date.parse(test.closeAt)) return test.startAt && now < Date.parse(test.startAt) ? '招募截止' : '进行中'
  return test.status === '待招募' && test.openAt ? '招募中' : test.status
}
