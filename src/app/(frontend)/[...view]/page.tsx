import { notFound } from 'next/navigation'
import Community from '../community'
import { GET } from '../api/community/route'

export const dynamic = 'force-dynamic'

const routes=['square','circles','circle','tests','test','feedback','post','compose','suggest','messages','profile','login','manage','search']
export default async function CommunityPage({params}:{params:Promise<{view:string[]}>}) {
  const {view}=await params
  if(!routes.includes(view[0])||view.length>2) notFound()
  const snapshot=await (await GET()).json()
  return <Community initial={view} snapshot={snapshot}/>
}
