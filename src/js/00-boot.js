let THREE;
try {
  THREE = await import('https://fastly.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
} catch (e1) {
  try {
    THREE = await import('https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js');
  } catch (e2) {
    document.getElementById('loading').innerHTML = '<span>资源加载失败，请检查网络后刷新</span>';
    throw e2;
  }
}
