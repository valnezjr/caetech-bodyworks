import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import 'mothership-ds/styles.css';
import './style.css';
import { App } from './ui/App.tsx';

function Startup(){
  useEffect(()=>{
    let second=0;
    const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>document.getElementById('boot-screen')?.remove());});
    return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);};
  },[]);
  return <App />;
}
// Deixa o HTML inicial aparecer antes da primeira geração síncrona da carroceria.
requestAnimationFrame(()=>setTimeout(()=>{
  createRoot(document.getElementById('root')!).render(<React.StrictMode><Startup /></React.StrictMode>);
},0));
