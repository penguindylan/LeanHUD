// Original HUD coordinate space, in density-independent pixels.
function dialSVG(style,speed,lean,left,right,meters,accent,limit=null){
 const text=(s,x,y,size,c='white',number=true)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" class="'+(number?'num':'caption')+'">'+s+'</text>'
 const point=a=>[85+78*Math.sin(a*Math.PI/180),98-78*Math.cos(a*Math.PI/180)].join(',')
 const arc=(a,b,w,c,cap='butt')=>'<path d="M'+point(a)+' A78 78 0 0 '+(a<b?1:0)+' '+point(b)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="'+cap+'"/>'
 const dim='#c5d0db',hot='#ff4d4d',warm='#ffc145',off='#ffffff4d'
 const hue=n=>Math.abs(n)>=45?hot:Math.abs(n)>=30?warm:accent||'#3ddc97'
 const angle=lean==null?'--':Math.abs(lean)+'°',color=lean==null?dim:lean===0?'white':hue(lean)
 let svg=''
 if(style===3){
  svg+=text(speed,52,speed.length>2?82:86,speed.length>2?64:96)+text(angle,135,60,42,color)+text('km/h',23,103,11,dim,false)
  svg+=meters==null?text('左'+left+'° 右'+right+'°',134,95,11,dim,false):text((limit?'限'+limit+' ':'執法 ')+meters+'m',134,97,10,warm,false)
  for(let side of [-1,1])for(let i=0;i<12;i++){
   const on=side*lean>=i*5+3
   svg+='<rect x="'+(82.6+side*(i*6.3+3.4))+'" y="'+(on?110:113)+'" width="4.8" height="'+(on?16:10)+'" fill="'+(on?hue(i*5+1):off)+'"/>'
  }
  return svg
 }
 if(style===2){
  svg+=arc(-75,75,9,'#ffffff20','round')
  if(lean)svg+=arc(0,Math.sign(lean)*Math.min(60,Math.abs(lean))*1.25,9,color,'round')
 }else{
  const gap=style===1?1.5:.9
  for(let side of [-1,1])for(let i=0;i<12;i++)svg+=arc(side*(i*6.25+gap),side*((i+1)*6.25-gap),style===1?13:10,side*lean>=5*i+3?hue(5*i+1):off)
 }
 if(style===1)svg+='<path d="M1 16V1H16 M154 1H169V16 M1 118V133H16 M154 133H169V118" fill="none" stroke="'+(accent||'#7fdcff')+'" stroke-width="2.4"/>'
 for(let n of [-left,right])if(n){let a=Math.sign(n)*Math.min(60,Math.abs(n))*1.25;svg+=style===2?arc(a-.1,a+.1,7,'white','round'):arc(a-1,a+1,style===1?18:14,'white')}
 svg+=text(speed,style?85:83,78,[52,50,45][style])+text('km/h',85,92,11,dim,false)+text(angle,87,124,[28,27,24][style],color)
 if(Math.abs(lean)>=3)svg+='<path fill="'+color+'" d="'+(lean<0?'M56 106L47 113.5L56 121Z':'M114 106L123 113.5L114 121Z')+'"/>'
 if(limit!=null)return svg+'<circle cx="26" cy="109" r="15" fill="white" stroke="#ee3232" stroke-width="4"/><text x="26" y="114" font-weight="800" font-size="14" fill="black">'+limit+'</text>'+text('測速',143,104,11,warm,false)+text(meters+'m',144,121,12)
 svg+=text('左',22,104,11,dim,false)+text(left+'°',22,123,18)
 return svg+(meters==null?text('右',148,104,11,dim,false)+text(right+'°',148,123,18):text('執法',143,104,11,warm,false)+text(meters+'m',144,121,[13.5,13,11.5][style]))
}
function drawGauge(){
 if(!$('gauge')||$('shell').hidden===false)return
 if(!$('dashboard').hidden){renderDash();return}
 if(!$('drive').hidden){renderDrive();return}
 $('gauge').innerHTML=dialSVG(styleId,$('speed').textContent.replace('—','--'),lastLean==null?null:Math.round(lastLean),Math.round(leftPeak),Math.round(rightPeak),alertPoint?.meters??null,hudColor,alertPoint?.limit??null)
}
