import { cookies } from 'next/headers'
import { getPayload, JWTAuthentication } from 'payload'
import config from '@payload-config'

export const getCommunityPayload = () => getPayload({config})

export function createAppAuth(collection:'users') {
  return {
    async current() {
      const token = (await cookies()).get('app-session')?.value
      if (!token) return null
      const payload = await getCommunityPayload()
      const {user} = await JWTAuthentication({payload,headers:new Headers({Authorization:`Bearer ${token}`,DisableAutologin:'true'})})
      return user?.collection === collection && !user.disabled ? user : null
    },
    async login(username:string,password:string,staffOnly:boolean,secure:boolean) {
      const payload = await getCommunityPayload()
      const {user,token} = await payload.login({collection,data:{username,password},overrideAccess:false})
      if (!user || !token || user.disabled || (staffOnly && user.role!=='staff')) throw new Error('账号不可用，或不具备管理权限。')
      ;(await cookies()).set('app-session',token,{httpOnly:true,sameSite:'lax',secure,path:'/',maxAge:7200})
    },
    async logout() {
      ;(await cookies()).delete('app-session')
    },
  }
}

export const appAuth = createAppAuth('users')
