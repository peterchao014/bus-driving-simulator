/* three.js 加载：优先用构建时内嵌的本地副本（离线可用），失败再回退 CDN */
const __THREE_B64 = "__THREE_B64__";

async function loadThree(){
  if (__THREE_B64.length > 1000){
    try {
      const bytes = Uint8Array.from(atob(__THREE_B64), c => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
      return await import(url);
    } catch (e0){ /* 内嵌副本异常则回退 CDN */ }
  }
  try {
    return await import('https://fastly.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  } catch (e1) {
    try {
      return await import('https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js');
    } catch (e2) {
      document.getElementById('loading').innerHTML = '<span>资源加载失败，请检查网络后刷新</span>';
      throw e2;
    }
  }
}

const THREE = await loadThree();
