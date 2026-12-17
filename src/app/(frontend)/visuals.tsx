import type { ReactNode } from 'react'

const paths:Record<string,ReactNode>={
  spark:<><path d="M12 2.5 13.9 9l6.6 3-6.6 2-1.9 7-2.4-7L3 12l6.6-3zM19 3v5m-2.5-2.5h5"/></>,
  book:<><path d="M4 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4zM14 7a3 3 0 0 1 3-3h3v14h-3a3 3 0 0 0-3 3M7 8h4m-4 4h4"/></>,
  chart:<><path d="M4 4v16h16M8 15v-4m5 4V6m5 9v-6"/></>,
  layers:<><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></>,
  play:<><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/></>,
  search:<><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></>,
  grid:<><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,
  bell:<><path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10m-8 13h4"/></>,
  plus:<path d="M12 5v14M5 12h14"/>, down:<path d="m6 9 6 6 6-6"/>, right:<path d="m9 6 6 6-6 6"/>, arrow:<path d="M4 12h15m-6-6 6 6-6 6"/>, back:<path d="M20 12H5m6-6-6 6 6 6"/>,
  pen:<><path d="m14 5 5 5M4 20l4-.7L20 7l-4-4L4.7 15z"/></>,
  message:<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.6-4A8.5 8.5 0 1 1 21 11.5zM8 12h.1m4 0h.1m4 0h.1"/>,
  flask:<path d="M9 3h6m-5 0v7l-5.5 8a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 10V3M8 15h8"/>,
  users:<><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-15a3 3 0 0 1 0 6m4 9v-2a5 5 0 0 0-3-4.6"/></>,
  compass:<><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></>,
  help:<><circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.8 2.8 0 1 1 4.5 2.2L12 13m0 3h.01"/></>,
  light:<><path d="M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0l-1 3H9z"/></>,
  megaphone:<path d="M4 10v5h5l10 4V5L9 9H4zm4 5 2 5M20 10l2 2"/>,
  heart:<path d="M20.8 8.6c0 4-8.8 9.8-8.8 9.8s-8.8-5.8-8.8-9.8a4.5 4.5 0 0 1 8.8-1.1 4.5 4.5 0 0 1 8.8 1.1z"/>,
  eye:<><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/></>,
  mark:<path d="M6 4h12v16l-6-4-6 4z"/>, pin:<path d="m10 4 10 10-3 1-2 2-1 3-4-4-5 5m5-5-6-6 3-1 2-2z"/>,
  check:<path d="m5 12 5 5 9-10"/>, clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  link:<><path d="M13 5h6v6m0-6-9 9m8-1v6H5V6h6"/></>,
  user:<><circle cx="12" cy="8" r="3"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/></>,
  lock:<><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></>,
  x:<path d="m6 6 12 12M18 6 6 18"/>,
  trend:<path d="m3 17 6-6 4 4 7-8m-5 0h5v5"/>,
  file:<><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/></>,
}

export const brandLogoSrc='/yyc3-logo-cloud/android/mipmap-xxxhdpi/ic_launcher.png'
export const brandLogoSrcSet='/yyc3-logo-cloud/android/mipmap-mdpi/ic_launcher.png 1x, /yyc3-logo-cloud/android/mipmap-xhdpi/ic_launcher.png 2x, /yyc3-logo-cloud/android/mipmap-xxxhdpi/ic_launcher.png 3x'

export function BrandLogo({size=36,className='',alt=''}:{size?:number;className?:string;alt?:string}) {
  return <img src={brandLogoSrc} srcSet={brandLogoSrcSet} alt={alt} width={size} height={size} decoding="async" draggable={false} className={`shrink-0 object-contain ${className}`}/>
}

export function Icon({name,size=18}:{name:string,size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{paths[name]??paths.spark}</svg>
}

export function HeroArt({mini=false}:{mini?:boolean}) {
  const uid=mini?'mini':'hero'
  return <svg aria-hidden="true" viewBox="0 0 640 300" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
    <defs>
      <pattern id={`${uid}grid`} width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="#86a8e9" strokeWidth=".7" opacity=".37"/><circle cx="0" cy="0" r="1.4" fill="#8caeeb"/></pattern>
      <radialGradient id={`${uid}halo`}><stop stopColor="#d7e7ff"/><stop offset="1" stopColor="#edf4ff" stopOpacity="0"/></radialGradient>
      <radialGradient id={`${uid}core`} cx=".31" cy=".26" r=".82"><stop stopColor="#dcedff"/><stop offset=".36" stopColor="#78a9fa"/><stop offset=".76" stopColor="#3977ec"/><stop offset="1" stopColor="#154fca"/></radialGradient>
      <linearGradient id={`${uid}plane`} x2="1" y2="1"><stop stopColor="#b7d3ff" stopOpacity=".85"/><stop offset="1" stopColor="#73a7f6" stopOpacity=".12"/></linearGradient>
      <linearGradient id={`${uid}fade`}><stop stopColor="white" stopOpacity="0"/><stop offset=".35" stopColor="white"/></linearGradient>
      <mask id={`${uid}mask`}><rect width="640" height="300" fill={`url(#${uid}fade)`}/></mask>
      <clipPath id={`${uid}clip`}><circle cx="371" cy="150" r="73"/></clipPath>
    </defs>
    <g mask={`url(#${uid}mask)`}>
      <rect width="640" height="300" fill={`url(#${uid}grid)`}/>
      <ellipse cx="383" cy="144" rx="264" ry="170" fill={`url(#${uid}halo)`}/>
      <path d="m171 195 214-76 174 47-218 84z" fill={`url(#${uid}plane)`} stroke="#9dbdf8" strokeWidth=".8"/>
      <path d="m196 225 214-76 174 47-218 84z" fill="none" stroke="#9dbdf8" strokeWidth=".8"/>
      <path d="M365 27v247m-142-96 284-58M239 52l268 171" stroke="#86acef" strokeDasharray="4 5" strokeWidth=".8"/>
      <ellipse cx="370" cy="157" rx="181" ry="63" transform="rotate(-19 370 157)" fill="none" stroke="#8fb3f3" strokeWidth="1"/>
      <ellipse cx="375" cy="150" rx="145" ry="54" transform="rotate(25 375 150)" fill="none" stroke="#a4c1f6" strokeDasharray="4 5"/>
      <circle cx="371" cy="150" r="73" fill={`url(#${uid}core)`}/>
      <g clipPath={`url(#${uid}clip)`} fill="none" stroke="#e8f4ff" strokeWidth=".7" opacity=".67" transform="rotate(-19 371 150)">
        {[19,40,60,73].map(r=><ellipse key={r} cx="371" cy="150" rx={r} ry="73"/>)}
        {[95,111,128,150,172,189,205].map((y,i)=><ellipse key={y} cx="371" cy={y} rx={47+26*(1-Math.abs(i-3)/3)} ry={8+i%3*2}/>)}
      </g>
      <path d="M205 194c20 36 205-2 294-53 40-23 57-45 44-59" fill="none" stroke="#638feb" strokeWidth="1.4"/>
      <path d="M258 211c43 40 169-93 166-154" fill="none" stroke="#e3efff" strokeWidth="1.3"/>
      <path d="M228 93h43l34 29m196 63h29l19 20m-225 27-27 25h-38" fill="none" stroke="#7ba2ee" strokeWidth=".8"/>
      <g fill="#3075ed"><circle cx="265" cy="209" r="5"/><circle cx="500" cy="139" r="5.4"/><circle cx="450" cy="69" r="4"/><circle cx="230" cy="93" r="3"/><circle cx="551" cy="205" r="3"/></g>
      <g fill="none" stroke="#6d9deb"><circle cx="500" cy="139" r="10"/><circle cx="265" cy="209" r="9"/><circle cx="450" cy="69" r="7"/></g>
      <g fill="#4268a9" fontFamily="monospace" fontSize="9" letterSpacing="1.2"><text x="473" y="61">R / 01</text><text x="506" y="229">CO.CREATE</text><text x="221" y="271">RESEARCH NETWORK</text></g>
      <path d="M561 60h12m-6-6v12M212 152h10m-5-5v10m281 96h12m-6-6v12" stroke="#6f9be9"/>
    </g>
  </svg>
}
