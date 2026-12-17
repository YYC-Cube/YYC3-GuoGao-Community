import Community from './community'
import { GET } from './api/community/route'

// The feed, account controls and unread counts are request-specific.
export const dynamic = 'force-dynamic'

export default async function Home() {
  const snapshot=await (await GET()).json()
  return <Community initial={[]} snapshot={snapshot}/>
}
