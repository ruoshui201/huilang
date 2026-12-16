/* 回廊 V0.5 · 离线运行系统 */

const CACHE_NAME="huilang-v0.5.0";

const APP_FILES=[
  "./",
  "./index.html",
  "./style.css",
  "./data.js",
  "./storage.js",
  "./app.js",
  "./map.js",
  "./ai.js",
  "./manifest.json"
];

/* 首次安装 */

self.addEventListener("install",event=>{

  event.waitUntil(

    (async()=>{

      const cache=await caches.open(
        CACHE_NAME
      );

      await cache.addAll(APP_FILES);

      /* 图标稍后上传，不影响当前安装 */

      try{

        await cache.add("./icon.png");

      }catch(error){

        console.log("图标尚未上传");
      }

    })()
  );
});

/* 清理旧版本程序缓存 */

self.addEventListener("activate",event=>{

  event.waitUntil(

    (async()=>{

      const keys=await caches.keys();

      await Promise.all(

        keys.filter(name=>

          name.startsWith("huilang-")&&
          name!==CACHE_NAME

        ).map(name=>

          caches.delete(name)

        )
      );

      await self.clients.claim();

    })()
  );
});

/* 网络优先，离线时使用缓存 */

self.addEventListener("fetch",event=>{

  const request=event.request;

  if(request.method!=="GET")return;

  const url=new URL(request.url);

  const scope=new URL(
    self.registration.scope
  );

  if(url.origin!==scope.origin)return;

  if(!url.pathname.startsWith(
    scope.pathname
  ))return;

  const files=[
    ...APP_FILES,
    "./icon.png"
  ];

  const allowed=files.some(file=>{

    return new URL(
      file,
      scope
    ).pathname===url.pathname;
  });

  if(!allowed&&request.mode!=="navigate"){
    return;
  }

  event.respondWith(

    (async()=>{

      const cache=await caches.open(
        CACHE_NAME
      );

      try{

        const response=await fetch(
          request,
          {cache:"no-cache"}
        );

        if(response.ok){

          try{

            await cache.put(
              request,
              response.clone()
            );

          }catch(error){

            console.warn("缓存更新失败");
          }

          return response;
        }

        const saved=await cache.match(
          request
        );

        return saved||response;

      }catch(error){

        const saved=await cache.match(
          request,
          {ignoreSearch:true}
        );

        if(saved)return saved;

        if(request.mode==="navigate"){

          const page=await cache.match(
            "./index.html"
          );

          if(page)return page;
        }

        return new Response(
          "当前离线，且尚未完成首次缓存。",
          {
            status:503,
            headers:{
              "Content-Type":
                "text/plain;charset=utf-8"
            }
          }
        );

      }

    })()
  );
});
