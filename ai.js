/* 回廊 V0.5 · 悬浮 AI */

let aiDrag=null;
let aiBusy=false;

/* 获取当前上下文 */

function getAIContext(){

  const inMap=
    typeof mapId!=="undefined"&&mapId;

  if(inMap){

    const current=path(focusId);

    return{

      type:"map",

      title:current.map(
        n=>n.name
      ).join(" / "),

      node:focusId,

      date:today()
    };
  }

  return{

    type:"page",

    title:names[index]||"回廊",

    page:index,

    date:index===1?selected:today()
  };
}

/* 打开聊天 */

function chat(){

  if(
    typeof appReady!=="undefined"&&
    !appReady
  ){
    return;
  }

  $("chatLayer").style.display="block";

  const context=getAIContext();

  $("chatContext").textContent=
    "本地模式 · "+context.title;

  drawMessages();
}

/* 关闭聊天 */

function closeChat(){

  $("chatText").blur();

  $("chatLayer").style.display="none";

  $("chatBox").classList.remove(
    "fullscreen"
  );

  persist();
}

/* 点击外围关闭 */

$("chatLayer").onclick=e=>{

  if(e.target===$("chatLayer")){
    closeChat();
  }
};

/* 绘制消息 */

function drawMessages(){

  const box=$("messages");

  if(!messages.length){

    box.innerHTML=`

      <div class="center"
        style="margin:auto">

        <h2>有什么想法？</h2>

        <p class="note"
          style="margin-top:13px">

          当前为本地指令模式。
          <br>
          尚未接入在线模型。

        </p>

        <div class="stack"
          style="margin-top:24px;gap:9px">

          <button class="soft"
            onclick="fillAI('今天有什么任务？')">

            今天有什么任务？

          </button>

          <button class="soft"
            onclick="fillAI('明天学习数论')">

            明天学习数论

          </button>

          <button class="soft"
            onclick="fillAI('查看本周复盘')">

            查看本周复盘

          </button>

        </div>

      </div>

    `;

    return;
  }

  box.innerHTML=messages.map(m=>`

    <div class="bubble ${
      m.role==="user"?"user":""
    }">

      ${E(m.text)}

      ${m.action&&!m.executed?`

        <button class="soft full"
          style="
            margin-top:12px;
            background:white;
            color:#222
          "
          onclick="chatAction(${m.id})">

          ${E(m.label||"查看")}

        </button>

      `:""}

      ${m.executed?`

        <div style="
          margin-top:8px;
          font-size:13px;
          color:#888">

          ✓ 已执行

        </div>

      `:""}

    </div>

  `).join("")+`

    <button class="muted center"
      style="
        margin:14px auto;
        font-size:13px;
        flex-shrink:0
      "
      onclick="clearAIHistory()">

      清空对话

    </button>

  `;

  requestAnimationFrame(()=>{

    box.scrollTop=box.scrollHeight;
  });
}

/* 快捷输入 */

function fillAI(text){

  $("chatText").value=text;

  $("chatText").focus();
}

/* 清空对话 */

function clearAIHistory(){

  if(!confirm(
    "确定清空全部聊天记录吗？学习数据不会受到影响。"
  )){
    return;
  }

  messages=[];

  persist();

  drawMessages();
}

/* 获取任务摘要 */

function aiTaskSummary(s){

  const a=taskDay(s);

  if(!a.length){

    return "这一天暂时没有安排任务。";
  }

  const done=a.filter(
    t=>t.status==="已完成"
  ).length;

  const lines=a.map(t=>{

    const symbol=
      t.status==="已完成"?"✓":
      t.status==="部分完成"?"◐":"○";

    return symbol+" "+t.name;
  });

  return human(s)
    +"\n\n"
    +lines.join("\n")
    +"\n\n已完成 "
    +done
    +" / "
    +a.length;
}

/* 获取学习时间摘要 */

function aiTimeSummary(s){

  const m=minutes(s);

  if(m===null){

    return "这一天还没有记录学习时间。";
  }

  const h=Math.floor(m/60);

  const min=m%60;

  return human(s)
    +"\n\n已记录学习时间："
    +(h?h+"小时":"")
    +(min||!h?min+"分钟":"");
}

/* 获取学科进度 */

function aiProgressSummary(){

  if(!roots.length){

    return "当前还没有添加学科。";
  }

  const lines=roots.map(n=>{

    const [done,total]=stats(n);

    const percent=Math.round(
      done/Math.max(total,1)*100
    );

    return n.name
      +"　"
      +done
      +"/"
      +total
      +"　"
      +percent
      +"%";
  });

  return "当前知识点完成情况\n\n"
    +lines.join("\n")
    +"\n\n以上仅统计已标记完成的末级知识点。";
}

/* 查看当前节点 */

function aiNodeSummary(i){

  const n=find(i);

  if(!n){

    return "当前没有选中的知识节点。";
  }

  const history=tasks.filter(
    t=>t.node===i&&recorded(t)
  );

  const [done,total]=stats(n);

  const lines=[

    path(i).map(
      x=>x.name
    ).join(" / "),

    "",

    "完成进度："+done+" / "+total,

    "学习记录："+history.length+" 条"
  ];

  if(n.children.length){

    lines.push(
      "",
      "下级知识点：",
      ...n.children.map(
        c=>(complete(c)?"✓ ":"○ ")+c.name
      )
    );
  }

  if(n.note){

    lines.push(
      "",
      "学习笔记：",
      n.note
    );
  }

  if(n.issues){

    lines.push(
      "",
      "未解决的问题：",
      n.issues
    );
  }

  return lines.join("\n");
}

/* 识别日期 */

function aiDate(q){

  if(/后天/.test(q)){
    return shift(today(),2);
  }

  if(/明天/.test(q)){
    return shift(today(),1);
  }

  if(/昨天/.test(q)){
    return shift(today(),-1);
  }

  return today();
}

/* 本地指令解析 */

function localAIReply(q,context){

  const r={

    id:uid(),

    role:"assistant",

    text:"",

    createdAt:Date.now()
  };

  const s=aiDate(q);

  /* 帮助 */

  if(/帮助|你能做什么|使用说明/.test(q)){

    r.text=
      "目前我可以执行这些本地指令："
      +"\n\n○ 查看今日任务"
      +"\n○ 明天学习数论"
      +"\n○ 查看学习时间"
      +"\n○ 查看学习进度"
      +"\n○ 查看本周复盘"
      +"\n○ 查看本月复盘"
      +"\n○ 查看当前知识点"
      +"\n○ 添加知识目录"
      +"\n○ 我想看一部电影"
      +"\n\n真正的语言模型尚未接入。";

    return r;
  }

  /* 查看学科进度 */

  if(/学习进度|学科进度|知识进度|完成比例/.test(q)){

    r.text=aiProgressSummary();

    return r;
  }

  /* 查看学习时间 */

  if(/学习时间|学了多久|学了多长|学习时长/.test(q)){

    r.text=aiTimeSummary(s);

    return r;
  }

  /* 查看节点 */

  if(
    /当前知识点|这个知识点|当前节点|查看笔记/.test(q)
  ){

    if(context.type==="map"){

      r.text=aiNodeSummary(context.node);

    }else{

      r.text="请先进入一棵知识树，选择想查看的知识节点。";
    }

    return r;
  }

  /* 查看任务 */

  if(
    /今日任务|今日计划|查看今日|今天有什么|明天有什么|有什么任务|查看任务|明日计划|明天的任务/.test(q)
  ){

    r.text=aiTaskSummary(s);

    r.action="list";

    r.label="打开任务列表";

    r.date=s;

    return r;
  }

  /* 查看复盘 */

  if(/复盘|总结|周报|月报/.test(q)){

    const month=/本月|这个月|月报|月度/.test(q);

    r.text=month
      ?"可以查看本月的学习内容、难点和进展。"
      :"可以查看本周的学习内容、难点和进展。";

    r.action="summary";

    r.mode=month?"month":"week";

    r.label=month
      ?"查看本月复盘"
      :"查看本周复盘";

    return r;
  }

  /* 扩展知识树 */

  if(
    /展开知识|扩展知识|添加分支|知识树|知识目录|添加目录/.test(q)
  ){

    r.text=
      "可以将已经整理好的文本目录导入知识树。"
      +"\n\n每行一个知识点，缩进表示下一级。";

    r.action="tree";

    r.label="导入知识目录";

    r.node=context.node||roots[0]?.id||0;

    return r;
  }

  /* 加入当前知识点 */

  if(
    context.type==="map"&&
    /加入今日|加入计划|学习这个|添加这个/.test(q)
  ){

    const n=find(context.node);

    if(n){

      r.text=
        "将「"+n.name+"」加入学习计划？";

      r.action="task";

      r.label="查看并添加";

      r.node=n.id;

      r.value=n.name;

      r.date=s;

      return r;
    }
  }

  /* 生活杂记 */

  if(
    /想去|想看|想读|杂记|随记|记一笔|看完了|读完了/.test(q)
  ){

    let type="随记";

    if(/想去|旅行|游历/.test(q)){
      type="游历";
    }

    if(/电影|电视剧|影视|纪录片/.test(q)){
      type="影视";
    }

    if(/读书|阅读|想读|读完了/.test(q)){
      type="阅读";
    }

    r.text="可以将这句话收入「"+type+"」。";

    r.action="misc";

    r.value=q;

    r.type=type;

    r.label="查看并记录";

    return r;
  }

  /* 标记任务完成 */

  if(
    /完成了|做完了|已经完成|学完了|标记完成/.test(q)
  ){

    const a=taskDay(s).filter(t=>

      t.status!=="已完成"&&

      q.includes(t.name)
    );

    if(a.length===1){

      r.text=
        "匹配到「"+a[0].name+"」。"
        +"\n确认后将标记为完成。";

      r.action="done";

      r.target=a[0].id;

      r.label="确认完成";

    }else{

      r.text=
        "没有匹配到唯一任务，请在任务列表中核对。";

      r.action="list";

      r.date=s;

      r.label="打开任务列表";
    }

    return r;
  }

  /* 添加任务 */

  if(
    /明天|今天|后天|计划|学习|添加|安排|复习|练习/.test(q)
  ){

    const text=q.replace(
      /明天|今天|后天|帮我|添加|安排/g,
      ""
    ).trim();

    if(!text){

      r.text="想学习什么内容？";

      return r;
    }

    const candidates=all().filter(
      n=>n.name===text||
        n.name===text.replace(/^学习/,"")
    );

    const n=candidates.length===1
      ?candidates[0]
      :null;

    r.text=
      "识别到一条学习计划。"
      +"\n\n日期："+human(s)
      +"\n内容："+text
      +(n?"\n关联知识点："+n.name:"");

    r.action="task";

    r.label="查看并添加";

    r.value=text;

    r.date=s;

    r.node=n?.id||0;

    return r;
  }

  /* 未识别 */

  r.text=
    "当前仍是本地指令模式，暂时不能进行自由问答。"
    +"\n\n你可以输入「帮助」查看已有功能。";

  return r;
}

/* 消息发送 */

$("chatForm").onsubmit=async e=>{

  e.preventDefault();

  if(aiBusy)return;

  const q=val("chatText");

  if(!q)return;

  aiBusy=true;

  $("chatText").value="";

  const context=getAIContext();

  messages.push({

    id:uid(),

    role:"user",

    text:q,

    createdAt:Date.now()
  });

  drawMessages();

  try{

    const reply=localAIReply(q,context);

    messages.push(reply);

  }catch(error){

    console.error(error);

    messages.push({

      id:uid(),

      role:"assistant",

      text:"暂时无法处理这条指令，请稍后重试。",

      createdAt:Date.now()
    });

  }finally{

    aiBusy=false;

    drawMessages();

    persist();
  }
};

/* 用户确认后的操作 */

function chatAction(i){

  const m=messages.find(
    x=>x.id===i
  );

  if(!m||m.executed)return;

  if(m.action==="task"){

    closeChat();

    const nodeId=find(m.node)
      ?m.node
      :0;

    addTask(

      nodeId,

      false,

      m.value||"",

      m.date||today(),

      $("aiButton")
    );

    return;
  }

  if(m.action==="misc"){

    closeChat();

    miscForm(

      0,

      m.type||"随记",

      m.value||"",

      $("aiButton")
    );

    return;
  }

  if(m.action==="tree"){

    closeChat();

    importOutline(
      find(m.node)
        ?m.node
        :undefined
    );

    return;
  }

  if(m.action==="summary"){

    closeChat();

    reviewMode=m.mode==="month"
      ?"month"
      :"week";

    reviewDate=today();

    render();

    summary($("aiButton"));

    return;
  }

  if(m.action==="list"){

    closeChat();

    selected=m.date||today();

    render();

    taskList($("aiButton"));

    return;
  }

  if(m.action==="done"){

    const t=tasks.find(
      t=>t.id===m.target
    );

    if(!t){

      toast("对应任务已经不存在");

      return;
    }

    t.status="已完成";

    m.executed=true;

    render();

    drawMessages();

    toast("已标记完成");

    return;
  }
}

/* 悬浮球位置 */

function positionAI(left,top){

  const b=$("aiButton");

  const w=b.offsetWidth||46;

  const h=b.offsetHeight||46;

  const minX=12;

  const maxX=Math.max(
    minX,
    innerWidth-w-12
  );

  const minY=55;

  const maxY=Math.max(
    minY,
    innerHeight-h-140
  );

  b.style.left=
    Math.max(
      minX,
      Math.min(maxX,left)
    )+"px";

  b.style.top=
    Math.max(
      minY,
      Math.min(maxY,top)
    )+"px";

  b.style.bottom="auto";

  b.style.right="auto";
}

/* 保存悬浮球偏好位置 */

function saveAIPosition(){

  try{

    const b=$("aiButton");

    const r=b.getBoundingClientRect();

    const pos={

      side:r.left<innerWidth/2
        ?"left"
        :"right",

      ratio:r.top/innerHeight
    };

    localStorage.setItem(
      "huilang.ai.position",
      JSON.stringify(pos)
    );

  }catch(error){

    console.warn(error);
  }
}

/* 恢复悬浮球位置 */

function restoreAIPosition(){

  try{

    const text=localStorage.getItem(
      "huilang.ai.position"
    );

    if(!text)return;

    const pos=JSON.parse(text);

    if(!Number.isFinite(pos.ratio))return;

    positionAI(

      pos.side==="left"
        ?15
        :innerWidth-61,

      innerHeight*pos.ratio
    );

  }catch(error){

    console.warn(error);
  }
}

/* 开始拖动 */

$("aiButton").onpointerdown=e=>{

  if(aiDrag)return;

  const b=$("aiButton");

  const r=b.getBoundingClientRect();

  aiDrag={

    pointer:e.pointerId,

    x:e.clientX,

    y:e.clientY,

    left:r.left,

    top:r.top,

    moved:false
  };

  b.style.transition="none";

  try{

    b.setPointerCapture(
      e.pointerId
    );

  }catch(error){

    console.warn(error);
  }
};

/* 拖动中 */

$("aiButton").onpointermove=e=>{

  if(
    !aiDrag||
    e.pointerId!==aiDrag.pointer
  ){
    return;
  }

  const dx=e.clientX-aiDrag.x;

  const dy=e.clientY-aiDrag.y;

  if(Math.hypot(dx,dy)>7){

    aiDrag.moved=true;
  }

  if(aiDrag.moved){

    positionAI(

      aiDrag.left+dx,

      aiDrag.top+dy
    );
  }
};

/* 松手吸附 */

$("aiButton").onpointerup=e=>{

  if(
    !aiDrag||
    e.pointerId!==aiDrag.pointer
  ){
    return;
  }

  const b=$("aiButton");

  const moved=aiDrag.moved;

  aiDrag=null;

  if(moved){

    const r=b.getBoundingClientRect();

    b.style.transition=
      "left .32s cubic-bezier(.18,.82,.23,1)";

    positionAI(

      e.clientX<innerWidth/2
        ?15
        :innerWidth-r.width-15,

      r.top
    );

    setTimeout(()=>{

      b.style.transition="";

      saveAIPosition();

    },350);

  }else{

    b.style.transition="";

    chat();
  }
};

$("aiButton").onpointercancel=()=>{

  aiDrag=null;

  $("aiButton").style.transition="";
};

/* 键盘操作 */

$("aiButton").onkeydown=e=>{

  if(e.key==="Enter"||e.key===" "){

    e.preventDefault();

    chat();
  }
};

/* 窗口尺寸变化 */

window.addEventListener(

  "resize",

  ()=>{

    if(
      !aiDrag&&
      $("chatLayer").style.display!=="block"
    ){

      restoreAIPosition();
    }
  }
);

/* 聊天窗口适配 */

$("messages").style.overscrollBehavior=
  "contain";

$("messages").style.webkitOverflowScrolling=
  "touch";

$("chatText").setAttribute(
  "enterkeyhint",
  "send"
);

$("aiButton").setAttribute(
  "aria-label",
  "打开智能助手"
);

$("chatBox").setAttribute(
  "role",
  "dialog"
);

/* 初始化悬浮球 */

restoreAIPosition();
