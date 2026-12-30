// 三張地圖共用：深色向量底圖（OpenFreeMap），畫不出來時退回 OpenStreetMap 圖磚
const TILES='https://tiles.openfreemap.org/';
const BANDS=[[30,'#4aa3ff','30 以下'],[60,'#3ddc97','30–60'],[90,'#ffc145','60–90'],[1/0,'#ff4d4d','90 以上']];
const color=v=>BANDS.find(b=>v<b[0])[1];
function shade(a,b,k){const p=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')}
/** 照目前外觀的底色調出整套地圖顏色，路線才會是畫面上最亮的東西。 */
function nightStyle(drive){
  let bg=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();if(!/^#[0-9a-f]{6}$/i.test(bg))bg='#121417';
  const w='#dfe9f5',minor=shade(bg,w,.13),mid=shade(bg,w,.2),major=shade(bg,w,.29),edge=shade(bg,'#000000',.45),label=shade(bg,w,.68),faint=shade(bg,w,.5),water=shade(bg,'#1f7fa6',.34),green=shade(bg,'#2f8f5b',.17);
  const z=(...s)=>['interpolate',['exponential',1.5],['zoom'],...s],is=(...c)=>['match',['get','class'],c,true,false],name=['coalesce',['get','name:zh-Hant'],['get','name']];
  const road=(id,f,c,s,min=4)=>({id,type:'line',source:'omt','source-layer':'transportation',minzoom:min,filter:f,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':c,'line-width':s}});
  const text=(id,layer,f,size,c,min,extra={})=>({id,type:'symbol',source:'omt','source-layer':layer,minzoom:min,filter:f,layout:{'text-field':name,'text-font':['Noto Sans Regular'],'text-size':drive&&typeof size==='number'?size+3:size,...(drive?{'text-pitch-alignment':'viewport'}:{}),...extra},paint:{'text-color':c,'text-halo-color':bg,'text-halo-width':1.6}});
  const big=is('motorway','trunk'),main=is('primary','secondary'),third=is('tertiary'),small=is('minor','service');
  return{version:8,glyphs:TILES+'fonts/{fontstack}/{range}.pbf',sources:{omt:{type:'vector',url:TILES+'planet',attribution:'© OpenFreeMap © OpenMapTiles © OpenStreetMap'}},layers:[
    {id:'bg',type:'background',paint:{'background-color':bg}},
    {id:'cover',type:'fill',source:'omt','source-layer':'landcover',filter:is('wood','grass'),paint:{'fill-color':green,'fill-opacity':.6}},
    {id:'park',type:'fill',source:'omt','source-layer':'park',paint:{'fill-color':green,'fill-opacity':.8}},
    {id:'water',type:'fill',source:'omt','source-layer':'water',paint:{'fill-color':water}},
    {id:'river',type:'line',source:'omt','source-layer':'waterway',paint:{'line-color':water,'line-width':z(9,.6,16,6)}},
    {id:'house',type:'fill',source:'omt','source-layer':'building',minzoom:13,paint:{'fill-color':shade(bg,w,.055),'fill-opacity':['interpolate',['linear'],['zoom'],13,0,14.5,1]}},
    road('r-small',small,minor,z(12,.4,14,1.6,17,9),12),
    road('r-third',third,mid,z(10,.6,14,3,17,13),9),
    road('r-main-edge',main,edge,z(9,1.6,14,7,17,22),9),road('r-main',main,major,z(8,.6,14,4.6,17,17),8),
    road('r-big-edge',big,edge,z(7,1.8,14,8.5,17,25),7),road('r-big',big,shade(major,'#ffffff',.08),z(5,.7,14,5.6,17,19),5),
    road('rail',is('rail'),faint,z(11,.5,16,1.6),11),
    {id:'border',type:'line',source:'omt','source-layer':'boundary',filter:['all',['<=',['get','admin_level'],4],['!=',['get','maritime'],1]],paint:{'line-color':faint,'line-width':.8,'line-dasharray':[3,3]}},
    text('n-small','transportation_name',is('minor','tertiary','service'),11.5,faint,15,{'symbol-placement':'line'}),
    text('n-main','transportation_name',is('primary','secondary','trunk','motorway'),12.5,label,12.5,{'symbol-placement':'line'}),
    text('n-water','water_name',['has','name'],12,shade(water,'#ffffff',.35),10),
    text('n-area','place',is('suburb','quarter','neighbourhood','village','hamlet'),12.5,faint,12),
    text('n-town','place',is('town'),14,label,9),text('n-city','place',is('city'),['interpolate',['linear'],['zoom'],6,13,12,19],shade(bg,w,.85),5)]};
}
/** 路線服務給的編碼折線，小數 6 位。 */
function decode(s){const out=[];let i=0,a=0,o=0;const next=()=>{let v=0,k=0,c;do{c=s.charCodeAt(i++)-63;v|=(c&31)<<k;k+=5}while(c>=32);return v&1?~(v>>1):v>>1};while(i<s.length){a+=next();o+=next();out.push([a/1e6,o/1e6])}return out}
/** 替 Leaflet 地圖加上底圖。 */
function baseMap(map){
  const old=()=>{map.getContainer().classList.add('raster');L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors',referrerPolicy:'strict-origin-when-cross-origin'}).addTo(map)};
  let gl=null,ok=false,done=false;
  try{gl=L.maplibreGL({style:nightStyle(),interactive:false,attributionControl:false,fadeDuration:0}).addTo(map)}catch(e){gl=null}
  const m=gl&&gl.getMaplibreMap&&gl.getMaplibreMap();if(!m){if(gl)gl.remove();return old()}
  m.on('sourcedata',e=>{if(e.sourceId==='omt'&&e.tile)ok=true});
  // 有網路卻一直拿不到圖磚，才換成備用的
  m.on('error',()=>{if(ok||done||!navigator.onLine)return;done=true;setTimeout(()=>{if(ok){done=false;return}gl.remove();old()},4000)});
  map.attributionControl.setPrefix('').addAttribution('© OpenFreeMap © OpenMapTiles © OpenStreetMap');
}
