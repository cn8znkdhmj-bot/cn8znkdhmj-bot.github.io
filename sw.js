// 自毁型 Service Worker —— 仅用于清理旧版本残留的缓存与 SW。
// 设计目的：旧版曾注册过缓存优先(cache-first)的 SW，导致手机端一直加载旧 bundle 而白屏。
// 浏览器在检查 SW 更新时会绕过 HTTP 缓存重新拉取 /sw.js，因此本文件只要内容发生变化，
// 手机端就会安装这个新 SW，并在 activate 阶段清空所有 Cache Storage 并注销自身，
// 此后页面一律直接走网络加载最新资源，彻底消除过期缓存导致的白屏。

self.addEventListener('install', function () {
  // 立即激活，不等旧 SW 退出
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    (async function () {
      // 1) 清空所有 Cache Storage（包括旧版的 shangan-static / shangan-runtime 等）
      try {
        if (self.caches && typeof self.caches.keys === 'function') {
          var keys = await self.caches.keys();
          await Promise.all(
            keys.map(function (k) {
              return self.caches.delete(k);
            })
          );
        }
      } catch (e) {
        /* 忽略清理异常 */
      }
      // 2) 注销自己，确保没有任何 SW 继续控制页面
      try {
        if (self.registration && typeof self.registration.unregister === 'function') {
          await self.registration.unregister();
        }
      } catch (e) {
        /* 忽略注销异常 */
      }
    })()
  );
});

// 不做任何 fetch 拦截：所有请求直接走网络，避免再出现缓存优先导致的旧资源问题。
