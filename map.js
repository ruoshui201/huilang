/* 回廊 V0.5 · 沉浸式知识地图 */

let mapId=0;
let focusId=0;
let coords=new Map();

let scale=1;
let tx=0;
let ty=0;

let anim=null;
let mapOrigin=null;

const measure=document.createElement(
  "canvas"
).getContext("2d");

/* 测量文字宽度 */

function textWidth(s,size){

  measure.font=
    `${size}px -apple-system,"PingFang SC",sans-serif`;

  return measure.measureText(s).width+10;
}

/* 打开知识树 */

function openMap(i,el){

  const root=find(i);

  if(!root)return;

  mapId=i;
  focusId=i;

  mapOrigin=rectOf(el);

  flat(root).forEach(n=>{
    n.open=false;
  });

  $("map").style.display="block";

  $("mapAI").style.display=
    typeof chat==="function"
      ?"block"
      :"none";

  draw(true,true);

  expand($("map"),mapOrigin);
}

/* 关闭知识树 */

function closeMap(){

  cancelAnimationFrame(anim);

  clearTimeout(tapTimer);
  clearTimeout(holdTimer);

  pointers.clear();

  mapId=0;
  focusId=0;

  if(reduced||!$("map").animate){

    $("map").style.display="none";

    render();

    return;
  }

  const a=$("map").animate([

    {
      transform:"scale(1)",
      opacity:1
    },

    {
      transform:zoomTransform(mapOrigin),
      borderRadius:"50px",
      opacity:0
    }

  ],{

    duration:280,

    easing:"cubic-bezier(.3,0,.6,1)"
  });

  a.onfinish=()=>{

    if(!mapId){
      $("map").style.display="none";
    }
  };

  render();
}

$("exitMap").onclick=closeMap;

/* 画布变换 */

function transform(){

  $("world").setAttribute(
    "transform",
    `translate(${tx} ${ty}) scale(${scale})`
  );
}

/* 平滑移动与缩放 */

function move(x,y,s,instant=false){

  cancelAnimationFrame(anim);

  const ax=tx;
  const ay=ty;
  const az=scale;

  const startTime=performance.now();

  if(instant||reduced){

    tx=x;
    ty=y;
    scale=s;

    transform();

    return;
  }

  function frame(t){

    const p=Math.min(
      1,
      (t-startTime)/380
    );

    const v=1-Math.pow(1-p,3);

    tx=ax+(x-ax)*v;
    ty=ay+(y-ay)*v;
    scale=az+(s-az)*v;

    transform();

    if(p<1){
      anim=requestAnimationFrame(frame);
    }
  }

  anim=requestAnimationFrame(frame);
}

/* 绘制知识树 */

function draw(auto=true,instant=false){

  const root=find(mapId);

  if(!root)return;

  const focus=find(focusId)||root;

  const near=focus.children.map(n=>n.id);

  const parents=path(focus.id).map(n=>n.id);

  coords=new Map();

  const lines=[];

  /* 计算节点尺寸 */

  function shape(n){

    const fs=
      n===root&&!n.open?41:
      n===focus?28:
      n===root?24:
      near.includes(n.id)?19:17;

    const done=complete(n);

    const w=textWidth(
      n.name+(done?" ✓":""),
      fs
    );

    const kids=n.open
      ?n.children.map(shape)
      :[];

    const h=kids.length
      ?Math.max(
        58,
        kids.reduce((s,x)=>s+x.h,0)
      )
      :59;

    return{
      n,
      fs,
      w,
      kids,
      h,
      done
    };
  }

  const r=shape(root);

  r.x=0;
  r.y=0;

  coords.set(root.id,r);

  /* 安排节点位置 */

  function position(o,x,y,dir,p){

    o.x=x;
    o.y=y;

    coords.set(o.n.id,o);

    const a=p.x+dir*(p.w/2+6);

    const b=x-dir*(o.w/2+6);

    const m=(a+b)/2;

    const lineColor=
      p.n===focus||parents.includes(o.n.id)
        ?"#bcbcc0"
        :"#dedee2";

    lines.push(`

      <path
        d="M${a} ${p.y}
           C${m} ${p.y},
            ${m} ${y},
            ${b} ${y}"
        fill="none"
        stroke="${lineColor}"
        stroke-width="1.2"
      />

    `);

    let yy=y-o.h/2;

    o.kids.forEach(c=>{

      position(

        c,

        x+dir*(o.w/2+c.w/2+36),

        yy+c.h/2,

        dir,

        o
      );

      yy+=c.h;
    });
  }

  /* 向左右两侧展开 */

  for(const side of [-1,1]){

    const a=r.kids.filter(
      (c,i)=>i%2===(side===-1?0:1)
    );

    let y=-a.reduce(
      (s,c)=>s+c.h,
      0
    )/2;

    for(const c of a){

      position(

        c,

        side*(r.w/2+c.w/2+33),

        y+c.h/2,

        side,

        r
      );

      y+=c.h;
    }
  }

  /* 绘制文字及点击区域 */

  const nodes=[...coords.values()].map(o=>{

    const n=o.n;

    const color=
      o.done?"#aaa":
      n===focus?"#111":
      near.includes(n.id)?"#252525":
      parents.includes(n.id)?"#555":
      "#a0a0a5";

    return `

      <g
        data-id="${n.id}"
        transform="translate(${o.x} ${o.y})"
        style="cursor:pointer"
      >

        <rect
          x="${-o.w/2-4}"
          y="-24"
          width="${o.w+8}"
          height="48"
          fill="transparent"
        />

        <text
          text-anchor="middle"
          dominant-baseline="central"
          fill="${color}"
          font-size="${o.fs}"
          font-weight="${n===focus?590:430}"
        >${E(n.name)}${o.done?" ✓":""}</text>

      </g>

    `;

  }).join("");

  $("world").innerHTML=
    lines.join("")+nodes;

  if(!auto){

    transform();

    return;
  }

  /* 自动聚焦 */

  const o=coords.get(focus.id)||r;

  const a=[o,...o.kids];

  const w=$("map").clientWidth;

  const h=$("map").clientHeight;

  if(!root.open){

    move(w/2,h/2,1,instant);

    return;
  }

  const x0=Math.min(
    ...a.map(c=>c.x-c.w/2)
  );

  const x1=Math.max(
    ...a.map(c=>c.x+c.w/2)
  );

  const y0=Math.min(
    ...a.map(c=>c.y-25)
  );

  const y1=Math.max(
    ...a.map(c=>c.y+25)
  );

  const s=Math.max(
    .65,
    Math.min(
      1.08,
      (w-34)/Math.max(1,x1-x0),
      (h-118)/Math.max(1,y1-y0)
    )
  );

  move(

    w/2-(x0+x1)/2*s,

    h/2-(y0+y1)/2*s,

    s,

    instant
  );
}

/* 自适应完整地图 */

function fitAll(){

  const a=[...coords.values()];

  if(!a.length)return;

  const w=$("map").clientWidth;

  const h=$("map").clientHeight;

  const x0=Math.min(
    ...a.map(c=>c.x-c.w/2)
  );

  const x1=Math.max(
    ...a.map(c=>c.x+c.w/2)
  );

  const y0=Math.min(
    ...a.map(c=>c.y-30)
  );

  const y1=Math.max(
    ...a.map(c=>c.y+30)
  );

  const s=Math.max(
    .01,
    Math.min(
      1.15,
      (w-34)/Math.max(1,x1-x0),
      (h-110)/Math.max(1,y1-y0)
    )
  );

  move(

    w/2-(x0+x1)/2*s,

    h/2-(y0+y1)/2*s,

    s
  );
}

/* 节点详情 */

function nodePanel(i){

  const n=find(i);

  if(!n)return;

  const el=$("world").querySelector(
    `[data-id="${i}"]`
  );

  const hist=tasks.filter(
    t=>t.node===i
  ).sort((a,b)=>
    b.date.localeCompare(a.date)
  );

  const [finished,total]=stats(n);

  detail(n.name,`

    <div class="stack">

      <button class="action"
        onclick="nodeAddTask(${i})">

        加入今日计划

      </button>

      <div class="flex">

        <button class="soft grow"
          onclick="markPanel(${i})">

          ${complete(n)
            ?"取消完成"
            :"标记完成"}

        </button>

        <button class="soft grow"
          onclick="nodeAddBranch(${i})">

          添加分支

        </button>

      </div>

    </div>

    ${n.children.length?`

      <div class="section">

        <div class="flex between">

          <small>知识点进度</small>

          <small>
            ${finished} / ${total}
          </small>

        </div>

        <div class="progress">

          <i style="width:${100*finished/total}%">
          </i>

        </div>

      </div>

    `:""}

    ${field(
      "nodeName",
      "名称",
      n.name
    )}

    ${area(
      "nodeNote",
      "学习笔记",
      n.note||"",
      "记录理解与推导……"
    )}

    ${area(
      "issues",
      "未解决的问题",
      n.issues||"",
      "还有什么值得继续探索？"
    )}

    ${hist.length?`

      ${primaryLabel("学习历史")}

      ${hist.map(t=>`

        <button class="full line"
          onclick="nodeOpenHistory(${i},${t.id})">

          <div class="flex between">

            <small>${E(t.date)}</small>

            <small>${E(t.status)}</small>

          </div>

          <h3 style="margin-top:8px">
            ${E(t.name)}
          </h3>

          ${t.time!==""?`

            <p class="note">
              ${shortTime(t.time)}
            </p>

          `:""}

        </button>

      `).join("")}

    `:""}

    <button class="section muted"
      onclick="removeNode(${i})">

      删除节点

    </button>

  `,()=>{

    return saveNodeFields(i);

  },el,{

    subtitle:path(i)
      .map(n=>n.name)
      .join(" / ")
  });
}

/* 保存节点编辑 */

function saveNodeFields(i){

  const n=find(i);

  if(!n)return false;

  if(!$("nodeName"))return true;

  if(!val("nodeName")){

    toast("知识点名称不能为空");

    return false;
  }

  n.name=val("nodeName");

  n.note=val("nodeNote");

  n.issues=val("issues");

  persist();

  return true;
}

/* 从知识点添加任务 */

function nodeAddTask(i){

  if(!saveNodeFields(i))return;

  draw(false);

  addTask(i,false,"",today());
}

/* 从知识点添加分支 */

function nodeAddBranch(i){

  if(!saveNodeFields(i))return;

  draw(false);

  importOutline(i);
}

/* 查看历史学习记录 */

function nodeOpenHistory(i,taskId){

  if(!saveNodeFields(i))return;

  draw(false);

  editTask(taskId);
}

/* 标记完成 */

function markPanel(i){

  const n=find(i);

  if(!n)return;

  if(!saveNodeFields(i))return;

  const v=!complete(n);

  if(n.children.length){

    detail(

      v?"完成整个分支":"取消整个分支的完成状态",

      `

        <p class="long">
          这将同时修改「${E(n.name)}」
          下的全部知识点。
        </p>

        <p class="note section">
          学习笔记和历史记录不会被删除。
        </p>

      `,()=>{

        mark(n,v);

      },null,{

        ok:"确认",

        back:()=>nodePanel(i)
      });

  }else{

    mark(n,v);

    closeDetail();

    draw(false);

    render();

    toast(v?"已完成":"已取消完成");
  }
}

/* 删除节点 */

function removeNode(i){

  const p=path(i);

  const n=find(i);

  if(!n||!p.length)return;

  const count=flat(n).length;

  detail("删除分支",`

    <p class="long">
      确定删除「${E(n.name)}」吗？
    </p>

    <p class="note section">
      共 ${count} 个知识节点。
      下级节点和对应笔记将一并删除，
      原有学习任务与历史学习记录保留。
    </p>

  `,()=>{

    if(p.length===1){

      roots=roots.filter(n=>n.id!==i);

      if(mapId){
        closeMap();
      }

    }else{

      const parent=p.at(-2);

      parent.children=parent.children.filter(
        n=>n.id!==i
      );

      parent.done=false;

      focusId=parent.id;

      if(mapId){

        setTimeout(()=>{

          if(mapId)draw(true);

        },300);
      }
    }

    toast("已删除节点");

  },null,{

    ok:"确认删除",

    back:()=>nodePanel(i)
  });
}

/* 手势识别 */

const pointers=new Map();

let prev=null;
let pointerStart=null;

let held=false;
let moved=false;

let holdTimer=null;
let tapTimer=null;

let hit=0;
let lastTap=0;
let lastId=-1;

/* 获取双指中心与距离 */

function geom(){

  const a=[...pointers.values()];

  const p=a[0];

  if(!p){
    return{x:0,y:0,d:0};
  }

  const q=a[1]||p;

  return{

    x:(p.x+q.x)/2,

    y:(p.y+q.y)/2,

    d:Math.hypot(
      p.x-q.x,
      p.y-q.y
    )
  };
}

/* 以手指所在位置为中心缩放 */

function zoom(f,x,y){

  const z=Math.min(
    3,
    Math.max(.01,scale*f)
  );

  tx=x-(x-tx)*z/scale;

  ty=y-(y-ty)*z/scale;

  scale=z;

  transform();
}

/* 手指按下 */

$("board").onpointerdown=e=>{

  cancelAnimationFrame(anim);

  if(!pointers.size){

    held=false;
    moved=false;

    pointerStart={

      x:e.clientX,

      y:e.clientY
    };

    hit=+(
      e.target.closest("[data-id]")
        ?.dataset.id||0
    );

    holdTimer=setTimeout(()=>{

      if(
        !moved&&
        pointers.size===1&&
        hit
      ){

        held=true;

        clearTimeout(tapTimer);

        lastTap=0;

        nodePanel(hit);
      }

    },520);

  }else{

    moved=true;

    clearTimeout(holdTimer);

    clearTimeout(tapTimer);
  }

  pointers.set(e.pointerId,{

    x:e.clientX,

    y:e.clientY
  });

  try{

    $("board").setPointerCapture(
      e.pointerId
    );

  }catch(err){

    console.warn(err);
  }

  prev=geom();
};

/* 手指移动 */

$("board").onpointermove=e=>{

  if(!pointers.has(e.pointerId))return;

  pointers.set(e.pointerId,{

    x:e.clientX,

    y:e.clientY
  });

  const g=geom();

  if(
    pointerStart&&
    Math.hypot(
      e.clientX-pointerStart.x,
      e.clientY-pointerStart.y
    )>6
  ){

    moved=true;

    clearTimeout(holdTimer);

    clearTimeout(tapTimer);
  }

  if(moved&&!held&&prev){

    tx+=g.x-prev.x;

    ty+=g.y-prev.y;

    if(pointers.size>1&&prev.d){

      zoom(
        g.d/prev.d,
        g.x,
        g.y
      );

    }else{

      transform();
    }
  }

  prev=g;
};

/* 手指松开 */

function endMapPointer(e){

  if(!pointers.has(e.pointerId))return;

  clearTimeout(holdTimer);

  pointers.delete(e.pointerId);

  if(pointers.size){

    prev=geom();

    return;
  }

  if(
    moved||
    held||
    e.type==="pointercancel"
  ){

    lastTap=0;

    return;
  }

  const t=Date.now();

  const i=hit;

  /* 双击节点或空白区域 */

  if(t-lastTap<280&&i===lastId){

    clearTimeout(tapTimer);

    lastTap=0;

    if(i){

      nodePanel(i);

    }else{

      fitAll();
    }

    return;
  }

  lastTap=t;
  lastId=i;

  clearTimeout(tapTimer);

  /* 单击节点 */

  tapTimer=setTimeout(()=>{

    if(!mapId||!i)return;

    const n=find(i);

    if(!n)return;

    if(!n.children.length){

      nodePanel(i);

      return;
    }

    n.open=!n.open;

    focusId=i;

    draw(true);

  },280);
}

$("board").onpointerup=endMapPointer;

$("board").onpointercancel=endMapPointer;

$("board").oncontextmenu=e=>{
  e.preventDefault();
};

/* 兼容触控板与鼠标滚轮 */

$("board").addEventListener(

  "wheel",

  e=>{

    e.preventDefault();

    cancelAnimationFrame(anim);

    zoom(

      e.deltaY>0?.9:1.1,

      e.clientX,

      e.clientY
    );
  },

  {passive:false}
);

/* 防止画布触发浏览器缩放 */

$("board").addEventListener(

  "gesturestart",

  e=>e.preventDefault(),

  {passive:false}
);

$("board").addEventListener(

  "gesturechange",

  e=>e.preventDefault(),

  {passive:false}
);

/* 应用切入后台时清理手势 */

document.addEventListener(

  "visibilitychange",

  ()=>{

    if(document.visibilityState==="hidden"){

      pointers.clear();

      clearTimeout(holdTimer);

      clearTimeout(tapTimer);

      lastTap=0;

      held=false;

      moved=false;
    }
  }
);
