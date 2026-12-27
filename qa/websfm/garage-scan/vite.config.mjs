import baseConfig from '../vite.config.js'
export default env=>{
 const cfg=baseConfig(env)
 return {...cfg,base:process.env.WEBSFM_BASE||'/garage/lab/scan-sfm/',plugins:cfg.plugins.filter(p=>p?.name!=='vite-plugin-pwa'),build:{...cfg.build,outDir:process.env.WEBSFM_OUT||'garage-scan-dist',emptyOutDir:true,rollupOptions:{input:'garage-scan/index.html'}}}
}
