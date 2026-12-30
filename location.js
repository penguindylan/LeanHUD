// WKWebView uses the native Capacitor plugin. Safari keeps its standard API.
const locationSource=(()=>{
 const plugin=window.Capacitor?.Plugins?.Geolocation
 if(!plugin)return navigator.geolocation
 const error=e=>({code:['OS-PLUG-GLOC-0003','OS-PLUG-GLOC-0007','OS-PLUG-GLOC-0009'].includes(e?.code)?1:2})
 return {
  getCurrentPosition(ok,fail,options){
   plugin.getCurrentPosition(options).then(ok,e=>fail(error(e)))
  },
  watchPosition(ok,fail,options){
   const handle={closed:false}
   handle.id=Promise.resolve(plugin.watchPosition(options,(p,e)=>{
    if(handle.closed)return
    if(e||!p)fail(error(e));else ok(p)
   })).catch(e=>{if(!handle.closed)fail(error(e))})
   return handle
  },
  clearWatch(handle){
   if(!handle)return
   handle.closed=true
   handle.id.then(id=>id!=null&&plugin.clearWatch({id:String(id)})).catch(()=>{})
  }
 }
})()
