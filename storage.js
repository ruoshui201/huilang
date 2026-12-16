/* 回廊 V0.5 · 本地存储系统 */

const StorageEngine=(()=>{

  const DB_NAME="Huilang";
  const DB_VERSION=1;
  const STORE="records";
  const CURRENT="current";
  const PREVIOUS="previous";

  let db=null;
  let ready=false;
  let lastSaved="";
  let revision=0;
  let queue=Promise.resolve();
  let lastError="";

  /* 打开数据库 */

  function openDB(){

    return new Promise((resolve,reject)=>{

      const request=indexedDB.open(
        DB_NAME,
        DB_VERSION
      );

      request.onupgradeneeded=()=>{

        const database=request.result;

        if(!database.objectStoreNames.contains(STORE)){
          database.createObjectStore(STORE);
        }
      };

      request.onsuccess=()=>{

        db=request.result;

        db.onversionchange=()=>{
          ready=false;
          db.close();
          notify("数据库已更新，请重新打开回廊");
        };

        resolve(db);
      };

      request.onerror=()=>{
        reject(request.error);
      };

      request.onblocked=()=>{
        notify("请关闭其他回廊页面后重试");
      };
    });
  }

  /* 读取记录 */

  function read(keyName){

    return new Promise((resolve,reject)=>{

      const tx=db.transaction(
        STORE,
        "readonly"
      );

      const request=tx.objectStore(STORE).get(keyName);

      request.onsuccess=()=>{
        resolve(request.result);
      };

      request.onerror=()=>{
        reject(request.error);
      };

      tx.onabort=()=>{
        reject(tx.error||new Error("读取失败"));
      };
    });
  }

  /* 当前数据快照 */

  function snapshot(){

    return{
      version:5,
      roots,
      tasks,
      days,
      misc,
      phases,
      reviews,
      messages,
      serial
    };
  }

  /* 检查数据格式 */

  function validate(d){

    if(!d||typeof d!=="object"){
      throw new Error("无法识别数据");
    }

    if(
      !Array.isArray(d.roots)||
      !Array.isArray(d.tasks)||
      !Array.isArray(d.misc)||
      !Array.isArray(d.phases)||
      !d.days||
      typeof d.days!=="object"||
      Array.isArray(d.days)||
      !d.reviews||
      typeof d.reviews!=="object"||
      Array.isArray(d.reviews)||
      !Number.isSafeInteger(d.serial)||
      d.serial<0
    ){
      throw new Error("备份数据不完整");
    }

    if(d.version!=null&&d.version>5){
      throw new Error("请使用更新版本的回廊");
    }

    const ids=new Set();

    function checkId(id){

      if(
        !Number.isSafeInteger(id)||
        id<1||
        id>d.serial||
        ids.has(id)
      ){
        throw new Error("数据编号异常");
      }

      ids.add(id);
    }

    function visit(n,depth=0){

      if(
        !n||
        depth>100||
        typeof n.name!=="string"||
        !Array.isArray(n.children)
      ){
        throw new Error("知识树格式异常");
      }

      checkId(n.id);

      n.children.forEach(
        c=>visit(c,depth+1)
      );
    }

    d.roots.forEach(n=>visit(n));

    d.tasks.forEach(t=>{

      checkId(t.id);

      if(
        typeof t.name!=="string"||
        !Number.isSafeInteger(t.node)||
        typeof t.date!=="string"||
        !/^\d{4}-\d{2}-\d{2}$/.test(t.date)
      ){
        throw new Error("任务记录格式异常");
      }
    });

    d.misc.forEach(m=>{

      checkId(m.id);

      if(
        typeof m.text!=="string"||
        typeof m.date!=="string"||
        !/^\d{4}-\d{2}-\d{2}$/.test(m.date)
      ){
        throw new Error("杂记格式异常");
      }
    });

    d.phases.forEach(p=>{

      checkId(p.id);

      if(typeof p.name!=="string"){
        throw new Error("时间轴格式异常");
      }
    });

    if(d.messages!=null){

      if(!Array.isArray(d.messages)){
        throw new Error("聊天记录格式异常");
      }

      d.messages.forEach(m=>{

        checkId(m.id);

        if(
          typeof m.text!=="string"||
          !["user","assistant"].includes(m.role)
        ){
          throw new Error("聊天记录格式异常");
        }
      });
    }

    for(const [k,v] of Object.entries(d.days)){

      if(
        !/^\d{4}-\d{2}-\d{2}$/.test(k)||
        !v||
        typeof v!=="object"||
        Array.isArray(v)
      ){
        throw new Error("每日记录格式异常");
      }
    }

    return true;
  }

  /* 将数据载入应用 */

  function applyData(d){

    validate(d);

    roots=d.roots;
    tasks=d.tasks;
    days=d.days;
    misc=d.misc;
    phases=d.phases;
    reviews=d.reviews;
    messages=d.messages||[];
    serial=d.serial;

    demoOn=tasks.some(t=>t.demo);

    quarter=0;
  }

  /* 提示信息 */

  function notify(text){

    if(typeof toast==="function"){
      toast(text);
      return;
    }

    const el=document.getElementById("toast");

    if(el){

      el.textContent=text;
      el.style.display="block";

      setTimeout(()=>{
        el.style.display="none";
      },3500);
    }
  }

  /* 写入数据库 */

  function write(data){

    return new Promise((resolve,reject)=>{

      const tx=db.transaction(
        STORE,
        "readwrite"
      );

      const store=tx.objectStore(STORE);

      const req=store.get(CURRENT);

      let conflict=false;

      req.onsuccess=()=>{

        const old=req.result;

        const oldRevision=old?.revision||0;

        if(oldRevision!==revision){

          conflict=true;
          tx.abort();
          return;
        }

        if(old){
          store.put(old,PREVIOUS);
        }

        store.put({

          revision:revision+1,

          savedAt:new Date().toISOString(),

          data

        },CURRENT);
      };

      tx.oncomplete=()=>{

        revision++;

        resolve(true);
      };

      tx.onabort=()=>{

        reject(
          conflict
            ?new Error("其他页面已修改数据，请先导出备份并重新打开")
            :tx.error||new Error("保存失败")
        );
      };
    });
  }

  /* 自动保存 */

  function save(){

    if(!ready){
      return Promise.resolve(false);
    }

    let text;

    try{

      text=JSON.stringify(snapshot());

    }catch(e){

      notify("数据处理失败，请及时备份");

      return Promise.resolve(false);
    }

    queue=queue.then(async()=>{

      if(!ready)return false;

      if(text===lastSaved){
        return true;
      }

      try{

        const data=JSON.parse(text);

        await write(data);

        lastSaved=text;
        lastError="";

        return true;

      }catch(e){

        console.error("回廊保存失败",e);

        lastError=e.message||"未知错误";

        notify(
          "保存失败："+lastError
        );

        return false;
      }
    });

    return queue;
  }

  /* 初始化 */

  async function init(){

    if(ready)return true;

    try{

      await openDB();

      const current=await read(CURRENT);

      if(current){

        applyData(current.data);

        revision=current.revision||0;

        lastSaved=JSON.stringify(snapshot());
      }

      ready=true;

      if(!current){

        const ok=await save();

        if(!ok){
          ready=false;
          throw new Error("无法创建初始记录");
        }
      }

      return true;

    }catch(e){

      ready=false;

      lastError=e.message||"数据库无法访问";

      console.error("回廊初始化失败",e);

      notify("本地数据读取失败，请勿录入新数据");

      return false;
    }
  }

  /* 生成备份内容 */

  function backupText(){

    return JSON.stringify({

      ...snapshot(),

      exportedAt:new Date().toISOString()

    },null,2);
  }

  /* 导出 JSON 文件 */

  function exportFile(){

    try{

      const blob=new Blob(
        [backupText()],
        {type:"application/json;charset=utf-8"}
      );

      const url=URL.createObjectURL(blob);

      const a=document.createElement("a");

      a.href=url;

      a.download=`回廊备份-${today()}-${Date.now()}.json`;

      document.body.appendChild(a);

      a.click();

      a.remove();

      setTimeout(()=>{
        URL.revokeObjectURL(url);
      },60000);

      notify("请将备份保存到文件或 iCloud");

      return true;

    }catch(e){

      notify("导出失败，可使用文本备份");

      return false;
    }
  }

  /* 复制文本备份 */

  async function copyBackup(){

    try{

      await navigator.clipboard.writeText(
        backupText()
      );

      notify("备份已复制");

      return true;

    }catch(e){

      notify("请手动全选并复制备份文本");

      return false;
    }
  }

  /* 恢复文本备份 */

  async function restoreText(text){

    if(!ready){

      notify("数据库尚未就绪");

      return false;
    }

    try{

      const data=JSON.parse(text);

      validate(data);

      const old=JSON.parse(
        JSON.stringify(snapshot())
      );

      applyData(data);

      const ok=await save();

      if(!ok){

        applyData(old);

        return false;
      }

      if(typeof render==="function"){
        render();
      }

      notify("数据已恢复");

      return true;

    }catch(e){

      console.error(e);

      notify("恢复失败："+e.message);

      return false;
    }
  }

  /* 导入本地备份文件 */

  function importFile(){

    const input=document.createElement("input");

    input.type="file";

    input.accept=".json,application/json,text/plain";

    input.onchange=async()=>{

      const file=input.files?.[0];

      if(!file)return;

      try{

        const text=await file.text();

        const data=JSON.parse(text);

        validate(data);

        const ok=confirm(
          "恢复备份将替换当前全部学习数据，是否继续？"
        );

        if(!ok)return;

        const restored=await restoreText(text);

        if(
          restored&&
          typeof closeDetail==="function"
        ){
          closeDetail();
        }

      }catch(e){

        notify("备份文件无法读取");
      }
    };

    input.click();
  }

  /* 恢复上一次保存的快照 */

  async function recoverPrevious(){

    if(!db){

      notify("数据库尚未打开");

      return false;
    }

    try{

      const previous=await read(PREVIOUS);

      if(!previous){

        notify("暂时没有历史快照");

        return false;
      }

      const data=previous.data;

      validate(data);

      const time=new Date(
        previous.savedAt
      ).toLocaleString("zh-CN");

      const ok=confirm(
        "恢复至 "+time+" 的数据？当前内容将被替换。"
      );

      if(!ok)return false;

      return await restoreText(
        JSON.stringify(data)
      );

    }catch(e){

      notify("历史快照读取失败");

      return false;
    }
  }

  /* 查看存储状态 */

  async function info(){

    let used=0;
    let quota=0;
    let persistent=false;

    try{

      if(navigator.storage?.estimate){

        const result=await navigator.storage.estimate();

        used=result.usage||0;
        quota=result.quota||0;
      }

      if(navigator.storage?.persisted){

        persistent=await navigator.storage.persisted();
      }

    }catch(e){

      console.warn(e);
    }

    return{
      ready,
      revision,
      lastError,
      used,
      quota,
      persistent
    };
  }

  /* 请求持久存储权限 */

  async function requestPersistence(){

    try{

      if(navigator.storage?.persist){

        const result=await navigator.storage.persist();

        notify(
          result
            ?"已获得持久存储权限"
            :"系统未授予持久存储权限，请定期备份"
        );

        return result;
      }

      notify("当前系统不支持主动申请，请定期备份");

      return false;

    }catch(e){

      notify("无法申请存储权限");

      return false;
    }
  }

  /* 应用切入后台时尝试保存 */

  document.addEventListener(
    "visibilitychange",
    ()=>{

      if(
        document.visibilityState==="hidden"&&
        ready
      ){
        save();
      }
    }
  );

  window.addEventListener(
    "pagehide",
    ()=>{

      if(ready){
        save();
      }
    }
  );

  /* 对外接口 */

  return{

    init,
    save,
    backupText,
    exportFile,
    copyBackup,
    restoreText,
    importFile,
    recoverPrevious,
    info,
    requestPersistence,

    isReady:()=>ready

  };

})();
