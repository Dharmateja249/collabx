import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({mode})=>{
 const env={...loadEnv(mode,process.cwd(),''),...process.env};
 const target=env.BACKEND_URL||'http://localhost:6050';
 return {
  plugins:[react()],
  define:{
   'process.env.REACT_APP_API_URL':JSON.stringify(env.VITE_API_URL||env.REACT_APP_API_URL||'/api'),
   'process.env.REACT_APP_SOCKET_URL':JSON.stringify(env.VITE_SOCKET_URL||env.REACT_APP_SOCKET_URL||'')
  },
  server:{port:3000,strictPort:true,proxy:{'/api':{target,changeOrigin:true},'/socket.io':{target,ws:true,changeOrigin:true}}},
  build:{outDir:'build'}
 };
});
