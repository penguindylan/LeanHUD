'use strict'
// 測速點的取締方向，判斷方式和 Android 版相同：「往南」是方位，「往南投」是地名。
const turnGap=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d}
function headings(text){
 const s=String(text||'').replace(/[\s　]/g,''),out=[]
 const add=(w,limit)=>{
  const x=w.includes('東')-w.includes('西'),y=w.includes('北')-w.includes('南')
  if(x||y)out.push([(Math.atan2(x,y)*180/Math.PI+360)%360,limit||0])
 }
 const ns=/南北雙向|北南雙向|南北向/.test(s),ew=/東西雙向|西東雙向|東西向/.test(s)
 if(ns)['南','北'].forEach(w=>add(w))
 if(ew)['東','西'].forEach(w=>add(w))
 if(ns||ew||s.includes('雙向'))return out
 for(const m of s.matchAll(/[東西南北]{1,2}(?:向|往|至)([東西南北]{1,2})/g))add(m[1])
 if(out.length)return out
 for(const m of s.matchAll(/往([東西南北]{1,2})(?=$|[^\u4e00-\u9fff]|方|向|車|側|行|上|下)|([東西南北]{1,2})(?:向|下|上)(\d{2,3})?/g))add(m[1]||m[2],+m[3])
 return out
}
/** 這個方向的速限；方向不符回傳 0。沒寫方向或雙向都抓時一律算。 */
function limitFor(way,limit,course){
 if(!way.length||!(course>=0))return limit
 let hit=0
 for(const [h,l] of way)if(turnGap(h,course)<=60)hit=l||limit
 return hit
}
/** 在行進方向前方才算。already 是正在提醒的那一處，彎道上放寬，才不會一閃一閃。 */
function isAhead(p,course,lat,lon,d,already){
 const bearing=(Math.atan2((lon-p[1])*Math.cos(p[0]*Math.PI/180),lat-p[0])*180/Math.PI+360)%360
 const off=turnGap(bearing,course),side=d*Math.sin(Math.min(90,off)*Math.PI/180)
 return off<90&&(already?side<90+.35*d:off<40&&side<Math.min(110,35+.2*d))
}
