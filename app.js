/* 回廊 V0.5 · 主程序 */

/* 基础界面 */

let toastTimer;
let detailShown=false;
let originRect=null;
let detailMode="zoom";
let saveFn=null;
let detailReturn=null;
let appReady=false;

const reduced=matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

function toast(s){
  $("toast").textContent=s;
  $("toast").style.display="block";
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{
    $("toast").style.display="none";
  },2600);
}

function header(t,b=""){
  return `<div class="header">
    <h1>${E(t)}</h1>${b}
  </div>`;
}

function field(i,l,v="",p="",type="text"){
  return `<label class="field">
    <span>${E(l)}</span>
    <input id="${i}" type="${type}"
      value="${E(v)}"
      placeholder="${E(p)}">
  </label>`;
}

function area(i,l,v="",p=""){
  return `<label class="field">
    <span>${E(l)}</span>
    <textarea id="${i}"
      placeholder="${E(p)}">${E(v)}</textarea>
  </label>`;
}

function choice(i,l,a,v){
  return `<div class="inlineField">
    <label>${E(l)}</label>
    <select id="${i}">
    ${a.map(x=>`
      <option value="${E(x)}"
        ${x===v?"selected":""}>
        ${E(x||"不填写")}
      </option>
    `).join("")}
    </select>
  </div>`;
}

function iconInput(i,l,v="",p="",type="text"){
  return `<div class="inlineField">
    <label>${E(l)}</label>
    <input id="${i}"
      type="${type}"
      value="${E(v)}"
      placeholder="${E(p)}">
  </div>`;
}

function primaryLabel(s){
  return `<h3 class="section">${E(s)}</h3>`;
}

function persist(){
  if(appReady){
    return StorageEngine.save();
  }
  return Promise.resolve(false);
}

/* 小组件原地展开 */

function rectOf(el){
  if(el&&el.getBoundingClientRect){
    return el.getBoundingClientRect();
  }

  return{
    x:innerWidth*.18,
    y:innerHeight*.35,
    width:innerWidth*.64,
    height:innerHeight*.22
  };
}

function zoomTransform(r){
  return `translate(${r.x}px,${r.y}px)
    scale(
      ${Math.max(.08,r.width/innerWidth)},
      ${Math.max(.08,r.height/innerHeight)}
    )`;
}

function expand(el,r,slide=false){

  if(reduced||!el.animate)return;

  el.animate(
    slide
      ?[
        {transform:"translateX(100%)"},
        {transform:"translateX(0)"}
      ]
      :[
        {
          transform:zoomTransform(r),
          borderRadius:"55px",
          opacity:.62
        },
        {
          transform:"translate(0,0) scale(1)",
          borderRadius:"0px",
          opacity:1
        }
      ],
    {
      duration:slide?340:390,
      easing:"cubic-bezier(.18,.82,.23,1)"
    }
  );
}

/* 全屏详情 */

function detail(
  title,
  body,
  submit=null,
  source=null,
  options={}
){

  const already=detailShown;

  if(!already){
    originRect=rectOf(source);
    detailMode=options.slide?"slide":"zoom";
  }

  detailShown=true;
  saveFn=submit;
  detailReturn=options.back||null;

  $("detailBody").innerHTML=`
    <div class="detailInner">

      <div class="top">

        <button class="back"
          onclick="backDetail()">
          ‹　${submit?"取消":"返回"}
        </button>

        ${submit?`
          <button class="confirm"
            onclick="saveDetail()">
            ${E(options.ok||"完成")}
          </button>
        `:"<span></span>"}

      </div>

      <div class="detailTitle">
        <h1>${E(title)}</h1>

        ${options.subtitle
          ?`<p>${E(options.subtitle)}</p>`
          :""}

      </div>

      ${body}

    </div>
  `;

  $("detail").style.display="block";
  $("detailBody").scrollTop=0;

  if(!already){

    expand(
      $("detail"),
      originRect,
      detailMode==="slide"
    );

  }else if(!reduced&&$("detailBody").animate){

    $("detailBody").animate([
      {
        opacity:.25,
        transform:"translateX(20px)"
      },
      {
        opacity:1,
        transform:"translateX(0)"
      }
    ],{
      duration:230,
      easing:"ease-out"
    });
  }

  document.querySelectorAll(
    "#detail textarea:not(#backup)"
  ).forEach(t=>{

    const adjust=()=>{
      t.style.height="auto";
      t.style.height=
        Math.max(100,t.scrollHeight)+"px";
    };

    t.addEventListener("input",adjust);
    adjust();
  });
}

function backDetail(){

  if(detailReturn){

    const f=detailReturn;

    detailReturn=null;
    f();

  }else{

    closeDetail();
  }
}

function saveDetail(){

  if(saveFn&&saveFn()===false)return;

  render();

  if(
    typeof mapId!=="undefined"&&
    mapId&&
    typeof draw==="function"
  ){
    draw(false);
  }

  closeDetail();
}

function closeDetail(){

  if(!detailShown)return;

  detailShown=false;
  saveFn=null;
  detailReturn=null;

  document.activeElement?.blur();

  const d=$("detail");

  if(reduced||!d.animate){
    d.style.display="none";
    return;
  }

  const a=d.animate(
    detailMode==="slide"
      ?[
        {transform:"translateX(0)"},
        {transform:"translateX(100%)"}
      ]
      :[
        {
          transform:"scale(1)",
          opacity:1,
          borderRadius:"0px"
        },
        {
          transform:zoomTransform(originRect),
          opacity:0,
          borderRadius:"50px"
        }
      ],
    {
      duration:270,
      easing:"cubic-bezier(.32,0,.5,1)"
    }
  );

  a.onfinish=()=>{
    if(!detailShown){
      d.style.display="none";
    }
  };
}

/* 边缘右滑返回 */

let edge=null;

$("detail").addEventListener(
  "touchstart",
  e=>{

    const t=e.touches[0];

    edge=t.clientX<26
      ?{x:t.clientX,y:t.clientY}
      :null;
  },
  {passive:true}
);

$("detail").addEventListener(
  "touchend",
  e=>{

    if(!edge)return;

    const t=e.changedTouches[0];

    if(
      t.clientX-edge.x>90&&
      Math.abs(t.clientY-edge.y)<75
    ){
      backDetail();
    }

    edge=null;
  },
  {passive:true}
);

/* 底部 Dock 与分页 */

$("dock").insertAdjacentHTML(
  "beforeend",
  names.map((n,i)=>`
    <button onclick="go(${i})">
      ${E(n)}
    </button>
  `).join("")
);

$("dots").innerHTML=names.map((n,i)=>`
  <button aria-label="${E(n)}"
    onclick="go(${i})">
  </button>
`).join("");

function indicate(i){

  index=Math.max(0,Math.min(4,i));

  document.querySelectorAll(
    "#dock button"
  ).forEach((b,k)=>{
    b.classList.toggle("active",k===index);
  });

  document.querySelectorAll(
    "#dots button"
  ).forEach((b,k)=>{
    b.classList.toggle("active",k===index);
  });

  $("glow").style.transform=
    `translateX(${index*100}%)`;
}

function go(i){

  $("pages").scrollTo({
    left:$("pages").clientWidth*i,
    behavior:reduced?"auto":"smooth"
  });

  indicate(i);
}

$("pages").addEventListener(
  "scroll",
  ()=>{

    const w=$("pages").clientWidth;

    if(w){
      indicate(
        Math.round($("pages").scrollLeft/w)
      );
    }
  },
  {passive:true}
);

/* 第一页 · 总览 */

function home(){

  const a=roots[0];

  const [x,y]=a?stats(a):[0,1];

  return header(
    "回廊",
    `<button class="more"
      onclick="settings(this)">•••</button>`
  )+`

    ${a?`

      <button class="widget hero"
        onclick="launchMap(${a.id},this)">

        <span class="arrow">↗</span>

        <h2>${E(a.name)}</h2>

        <div class="full">

          <div class="subtitle">
            ${E(
              a.children.slice(0,3)
                .map(n=>n.name)
                .join(" · ")||"打开知识地图"
            )}
          </div>

          <div class="progress">
            <i style="width:${100*x/y}%"></i>
          </div>

        </div>

      </button>

    `:`
      <button class="widget hero"
        onclick="newSubject(this)">
        <h2>添加学科</h2>
        <small>从一个新的方向开始</small>
      </button>
    `}

    <div class="grid subjectGrid">

      ${roots.slice(1,3).map(n=>`

        <button class="widget"
          onclick="launchMap(${n.id},this)">

          <span class="arrow">↗</span>

          <h2>${E(n.name)}</h2>

          <small>${n.children.length} 个方向</small>

        </button>

      `).join("")}

      ${roots.length<3?`

        <button class="widget"
          onclick="newSubject(this)">
          <h2>＋</h2>
        </button>

      `:""}

    </div>

    <div class="flex between aux">

      <button onclick="newSubject(this)">
        ＋ 添加学科
      </button>

      <button onclick="manage(this)">
        ${roots.length>3
          ?"全部 "+roots.length+" 科"
          :"编辑"}
      </button>

    </div>

    <div style="flex:.4"></div>
  `;
}

function launchMap(i,el){

  if(typeof openMap==="function"){
    openMap(i,el);
  }else{
    toast("知识地图模块尚未加载");
  }
}

/* 设置 */

function settings(el){

  detail("设置",`

    <div class="stack">

      <button class="line flex between"
        onclick="manage()">
        <span>管理学科</span>
        <span class="muted">›</span>
      </button>

      <button class="line flex between"
        onclick="importOutline()">
        <span>导入知识目录</span>
        <span class="muted">›</span>
      </button>

      <button class="line flex between"
        onclick="backup()">
        <span>数据备份与恢复</span>
        <span class="muted">›</span>
      </button>

      <button class="line flex between"
        onclick="storageInfo()">
        <span>本地存储</span>
        <span class="muted">›</span>
      </button>

      <button class="line flex between"
        onclick="demo()">
        <span>${demoOn?"清除":"载入"}复盘模拟数据</span>
        <span class="muted">›</span>
      </button>

      <button class="line flex between"
        onclick="guide()">
        <span>手势与使用说明</span>
        <span class="muted">›</span>
      </button>

      <p class="note" style="margin-top:25px">
        回廊 0.5<br>
        自主学习与探索
        <br><br>
        数据保存在当前设备中，请定期导出备份。
        <br><br>
        初始目录与时间轴均可自行修改。
        AI 功能目前为本地演示。
      </p>

    </div>

  `,null,el,{slide:true});
}

function guide(){

  detail("使用说明",`

    <div class="stack long">

      <h3>主页面</h3>

      <p>左右滑动或点击底部导航切换空间。</p>

      <h3>知识地图</h3>

      <p>单击展开或折叠，双击或长按查看详情。双指缩放，单指拖动，双击空白自适应全图。</p>

      <h3>今日</h3>

      <p>点击＋输入任务，勾选完成。点击任务名称进入学习记录。</p>

      <h3>复盘</h3>

      <p>点击某一天查看学习内容，进入汇总查看各学科的进展与困难。</p>

      <h3>保存</h3>

      <p>编辑结束后点击完成。已提交的数据自动保存在本地。</p>

      <h3>返回</h3>

      <p>左上角返回，或从屏幕左边缘向右滑动。未提交的编辑内容不会保存。</p>

    </div>

  `,null,null,{
    back:()=>settings()
  });
}

/* 存储状态 */

async function storageInfo(){

  const info=await StorageEngine.info();

  const size=n=>
    (n/1024/1024).toFixed(2)+" MB";

  detail("本地存储",`

    <div class="inlineField">
      <label>数据库状态</label>
      <span>${info.ready?"正常":"异常"}</span>
    </div>

    <div class="inlineField">
      <label>保存版本</label>
      <span>${info.revision}</span>
    </div>

    <div class="inlineField">
      <label>站点占用空间</label>
      <span>${size(info.used)}</span>
    </div>

    <div class="inlineField">
      <label>持久存储权限</label>
      <span>${info.persistent?"已获得":"未获得"}</span>
    </div>

    ${info.lastError?`
      <p class="note section">
        ${E(info.lastError)}
      </p>
    `:""}

    <div class="stack section">

      <button class="soft"
        onclick="StorageEngine.requestPersistence()">
        申请持久存储
      </button>

      <button class="action"
        onclick="StorageEngine.exportFile()">
        导出数据备份
      </button>

      <p class="note">
        本地存储不是云端同步。卸载应用或清理网站数据可能导致记录丢失，请定期备份。
      </p>

    </div>

  `,null,null,{
    back:()=>settings()
  });
}

/* 备份与恢复 */

function backup(){

  detail("备份与恢复",`

    <div class="stack">

      <button class="action"
        onclick="StorageEngine.exportFile()">
        导出备份文件
      </button>

      <button class="soft"
        onclick="StorageEngine.importFile()">
        从文件恢复
      </button>

      <button class="soft"
        onclick="StorageEngine.copyBackup()">
        复制备份文本
      </button>

    </div>

    ${primaryLabel("文本备份")}

    <textarea id="backup"
      style="height:25dvh;min-height:140px;
      overflow:auto;font-size:13px;
      background:#f5f5f7;border-radius:14px;
      padding:14px">${E(StorageEngine.backupText())}</textarea>

    <div class="stack section">

      <button class="soft"
        onclick="$('backup').select()">
        全选备份内容
      </button>

      <button class="soft"
        onclick="restore()">
        恢复粘贴的数据
      </button>

      <button class="soft"
        onclick="recoverPrevious()">
        恢复上一次保存的快照
      </button>

      <p class="note">
        恢复将替换当前数据。
        建议操作前先导出一份备份。
      </p>

    </div>

  `,null,null,{
    back:()=>settings()
  });
}

async function restore(){

  if(!confirm("确定替换当前全部数据吗？")){
    return;
  }

  const ok=await StorageEngine.restoreText(
    val("backup")
  );

  if(ok)closeDetail();
}

async function recoverPrevious(){

  const ok=await StorageEngine.recoverPrevious();

  if(ok)closeDetail();
}

/* 学科管理 */

function manage(el){

  detail("学科管理",

    roots.map((n,i)=>`

      <div class="line flex">

        <button class="grow"
          onclick="enterSubject(${n.id})">
          ${E(n.name)}
        </button>

        ${i?`
          <button class="muted"
            onclick="promote(${i})">
            置顶
          </button>
        `:""}

        <button class="muted"
          onclick="renameSubject(${n.id})">
          编辑
        </button>

      </div>

    `).join("")+`

      <button class="line full"
        onclick="newSubject()">
        ＋ 添加学科
      </button>

      <p class="note section">
        第一项显示为大组件，第二、三项显示为小组件。
        点击名称进入对应知识树。
      </p>

  `,null,el,{slide:true});
}

function enterSubject(i){

  closeDetail();

  setTimeout(()=>{
    launchMap(i);
  },290);
}

function promote(i){

  roots.unshift(
    roots.splice(i,1)[0]
  );

  render();
  manage();
}

function renameSubject(i){

  const n=find(i);

  if(!n)return;

  detail("编辑学科",

    field("rename","名称",n.name)+`

    <button class="line full"
      onclick="enterSubject(${i})">
      进入知识树　›
    </button>

    <button class="muted section"
      onclick="deleteSubject(${i})">
      删除学科
    </button>

  `,()=>{

    if(!val("rename"))return false;

    n.name=val("rename");

  },null,{
    back:()=>manage()
  });
}

function deleteSubject(i){

  detail("删除学科",`

    <p>删除后，该学科的全部知识节点和笔记将一并删除，历史学习任务保留。</p>

  `,()=>{

    roots=roots.filter(n=>n.id!==i);

  },null,{
    ok:"确认删除",
    back:()=>renameSubject(i)
  });
}

/* 文本目录解析 */

function parse(n,s){

  const stack=[{n,d:-1}];

  for(const line of s.split("\n")){

    const name=line.trim()
      .replace(/^[-•*]\s*/,"")
      .slice(0,80);

    if(!name)continue;

    const d=line.match(/^\s*/)[0]
      .replace(/\t/g,"  ").length;

    while(
      stack.length>1&&
      stack.at(-1).d>=d
    ){
      stack.pop();
    }

    if(stack.length>=90){
      stack.pop();
    }

    const x=node(name);

    stack.at(-1).n.children.push(x);

    stack.push({n:x,d});
  }
}

function newSubject(el){

  detail("新的学科",`

    <input class="bigText"
      id="sn"
      placeholder="学科名称">

    ${area(
      "so",
      "目录（选填）",
      "",
      "每行一个知识点，缩进表示下一级"
    )}

  `,()=>{

    if(!val("sn")){
      toast("请填写学科名称");
      return false;
    }

    const n=node(val("sn"));

    parse(n,$("so").value);

    roots.push(n);

    toast("已添加学科");

  },el);
}

function nodeOptions(i){

  const output=[];

  function walk(n,p=[]){

    const list=[...p,n.name];

    output.push(`
      <option value="${n.id}"
        ${n.id===i?"selected":""}>
        ${E(list.join(" / "))}
      </option>
    `);

    n.children.forEach(c=>walk(c,list));
  }

  roots.forEach(n=>walk(n));

  return output.join("");
}

function importOutline(i){

  if(!roots.length){
    newSubject();
    return;
  }

  detail("添加知识目录",`

    <div class="inlineField">

      <label>添加至</label>

      <select id="parent">
        ${nodeOptions(i)}
      </select>

    </div>

    ${area(
      "outline",
      "粘贴目录",
      "",
      "不等式\n  柯西不等式\n    基本形式\n    取等条件\n  排序不等式"
    )}

    <p class="note section">
      每行一个知识点，两个空格表示下一级。
      只追加，不覆盖原内容。
    </p>

  `,()=>{

    const n=find(+val("parent"));

    if(!n||!val("outline")){
      toast("请填写目录");
      return false;
    }

    if(
      path(n.id).length+
      $("outline").value.split("\n").reduce(
        (max,line)=>Math.max(
          max,
          Math.ceil(
            line.match(/^\s*/)[0]
              .replace(/\t/g,"  ").length/2
          )
        ),0
      )>90
    ){
      toast("目录层级过深");
      return false;
    }

    parse(n,$("outline").value);

    n.open=true;

    if(
      typeof mapId!=="undefined"&&
      mapId&&
      typeof draw==="function"
    ){

      focusId=n.id;

      path(n.id).forEach(x=>x.open=true);

      setTimeout(()=>draw(true),300);
    }

    toast("已添加知识目录");

  },null,{ok:"添加"});
}

/* 第二页 · 今日 */

function taskRow(t){

  return `

    <div class="task">

      <button
        class="check ${t.status==="已完成"?"yes":""}"
        onclick="toggleTask(${t.id})">

        ${t.status==="已完成"
          ?"✓"
          :t.status==="部分完成"?"−":""}

      </button>

      <button
        class="taskName ${t.status==="已完成"?"strike":""}"
        onclick="editTask(${t.id},this)">

        ${E(t.name)}

      </button>

    </div>
  `;
}

function todayPage(){

  const d=day();

  const list=taskDay();

  const unfinished=list.filter(
    t=>t.status!=="已完成"
  );

  const done=list.length-unfinished.length;

  const limit=innerHeight<700?2:3;

  return header(

    selected===today()?"今日":"当日",

    `<button class="muted"
      onclick="pickDate(this)">

      ${+selected.slice(5,7)}月${+selected.slice(8)}日
     　周${weekday(selected)}

    </button>`

  )+`

    <div class="widget mood">

      <h3>今天感觉怎么样？</h3>

      <div class="moods">

        ${moods.map((m,i)=>`

          <button
            class="${d.state===i+1?"on":""}"
            onclick="setMood(${i+1})">

            ${m}

          </button>

        `).join("")}

      </div>

    </div>

    <div class="widget taskPanel" id="taskPanel">

      <div class="flex between">

        <h2>今日计划</h2>

        <button class="plus"
          onclick="quickInput()">
          ${adding?"×":"＋"}
        </button>

      </div>

      <div class="taskArea">

        ${adding?`

          <form class="quick"
            onsubmit="quickAdd(event)">

            <input id="q"
              placeholder="输入任务名称…"
              autocomplete="off">

            <button>添加</button>

          </form>

        `:""}

        ${unfinished.slice(
          0,
          Math.max(1,limit-(adding?1:0))
        ).map(taskRow).join("")||(!adding?`

          <button class="empty"
            onclick="quickInput()">

            ${done
              ?"今天的计划已经完成"
              :"添加一件想做的事"}

          </button>

        `:"")}

      </div>

      <button class="flex between full"
        style="padding-top:10px"
        onclick="taskList(this)">

        <span class="muted">
          已完成 ${done}
        </span>

        <span class="muted">
          ${unfinished.length>limit
            ?"全部 "+list.length+" 项　"
            :""}›
        </span>

      </button>

    </div>

    <button class="widget record"
      onclick="dayRecord(this)">

      <span>记录今日学习</span>

      <span class="muted">
        ${shortTime(minutes(selected))}　›
      </span>

    </button>

  `;
}

function setMood(i){

  const d=day();

  d.state=d.state===i?0:i;

  render();
}

function pickDate(el){

  detail("选择日期",

    iconInput(
      "sel",
      "日期",
      selected,
      "",
      "date"
    )+`

      <button class="line full"
        onclick="returnToday()">
        回到今天
      </button>

    `,()=>{

      if(!val("sel"))return false;

      selected=val("sel");
      adding=false;

    },el);
}

function returnToday(){

  selected=today();
  adding=false;

  closeDetail();
  render();
}

function quickInput(){

  adding=!adding;

  $("p1").innerHTML=todayPage();

  if(adding)$("q").focus();
}

function guessSubject(q){

  if(/数学|代数|几何|数论|组合|不等式|数列|函数/.test(q)){
    return "数学";
  }

  if(/英语|单词|词汇|阅读|雅思|sat|语法|听力|口语/i.test(q)){
    return "英语";
  }

  for(const x of ["物理","化学","生物"]){
    if(q.includes(x))return x;
  }

  return "其他";
}

function makeTask(name,i,s,done=false){

  const n=find(i);

  return{
    id:uid(),
    node:n?.id||0,
    name,
    date:s,
    subject:n?subjectOf(i):guessSubject(name),
    original:n
      ?path(i).map(x=>x.name).join(" / ")
      :"",
    status:done?"已完成":"未完成",
    time:"",
    difficulty:"",
    content:"",
    solved:"",
    problem:"",
    next:""
  };
}

function quickAdd(e){

  e.preventDefault();

  const s=val("q");

  if(!s)return;

  const matches=all().filter(n=>n.name===s);

  const n=matches.length===1?matches[0]:null;

  tasks.push(
    makeTask(s,n?.id||0,selected)
  );

  adding=false;

  render();

  toast("已添加");
}

function taskList(el){

  const a=taskDay();

  const t=a.filter(x=>x.status!=="已完成");

  const d=a.filter(x=>x.status==="已完成");

  detail("今日计划",`

    ${primaryLabel("待完成 · "+t.length)}

    ${t.map(taskRow).join("")||
      '<p class="empty">暂无待办</p>'}

    ${primaryLabel("已完成 · "+d.length)}

    ${d.map(taskRow).join("")||
      '<p class="empty">暂无已完成记录</p>'}

    <div class="stack section">

      <button class="soft"
        onclick="addTask(0,false,'',selected,this)">
        ＋ 添加任务
      </button>

      <button class="muted center"
        onclick="addTask(0,true,'',selected,this)">
        补记已完成事项
      </button>

    </div>

  `,null,el,{
    subtitle:human(selected)
  });
}

function toggleTask(i){

  const t=tasks.find(t=>t.id===i);

  if(!t)return;

  t.status=t.status==="已完成"
    ?"未完成"
    :"已完成";

  render();

  if(detailShown){
    taskList();
  }else{
    toast(
      t.status==="已完成"
        ?"已完成"
        :"已恢复"
    );
  }
}

function addTask(
  i=0,
  done=false,
  initial="",
  s=selected,
  el=null
){

  const t=makeTask(
    initial||find(i)?.name||"",
    i,
    s,
    done
  );

  taskEditor(t,el,true);
}

function editTask(i,el){

  const t=tasks.find(x=>x.id===i);

  if(t)taskEditor(t,el,false);
}

/* 任务编辑器 */

function taskEditor(t,el,isNew){

  const subjects=[...new Set([
    t.subject,
    ...roots.map(n=>n.name),
    "物理",
    "化学",
    "生物",
    "其他"
  ])];

  detail(isNew?"新的任务":"学习记录",`

    <input id="taskName"
      class="bigText"
      value="${E(t.name)}"
      placeholder="写下任务名称">

    <div class="inlineField">

      <label>知识点</label>

      <select id="taskNode">

        <option value="0">不关联</option>

        ${nodeOptions(t.node)}

      </select>

    </div>

    ${choice(
      "taskSubject",
      "学科",
      subjects,
      t.subject
    )}

    ${iconInput(
      "taskDate",
      "日期",
      t.date,
      "",
      "date"
    )}

    ${choice(
      "status",
      "完成情况",
      ["未完成","部分完成","已完成"],
      t.status
    )}

    ${iconInput(
      "time",
      "实际用时",
      t.time,
      "分钟",
      "number"
    )}

    ${choice(
      "level",
      "难度",
      ["","简单","适中","困难","暂时无法解决"],
      t.difficulty
    )}

    ${primaryLabel("学习内容")}

    <textarea id="content"
      placeholder="今天研究了什么？">${E(t.content)}</textarea>

    ${area(
      "solved",
      "解决的问题",
      t.solved,
      "理解了哪些内容？"
    )}

    ${area(
      "problem",
      "仍然存在的困难",
      t.problem,
      "哪些地方还没有想明白？"
    )}

    ${area(
      "next",
      "下一步",
      t.next,
      "下次从哪里开始？"
    )}

    <label class="inlineField">

      <span>同时完成末级知识点</span>

      <input id="also"
        style="width:20px"
        type="checkbox"
        ${find(t.node)?.done?"checked":""}>

    </label>

    ${!isNew?`

      <button class="muted section"
        onclick="deleteTask(${t.id})">
        删除任务
      </button>

    `:""}

  `,()=>{

    if(!val("taskName")||!val("taskDate")){

      toast("请填写任务与日期");

      return false;
    }

    const i=+val("taskNode");

    const n=find(i);

    Object.assign(t,{

      name:val("taskName"),

      node:i,

      subject:n
        ?subjectOf(i)
        :val("taskSubject"),

      original:n
        ?path(i).map(x=>x.name).join(" / ")
        :"",

      date:val("taskDate"),

      status:val("status"),

      time:val("time")===""
        ?""
        :Math.min(
          1440,
          Math.max(0,Math.round(+val("time")||0))
        ),

      difficulty:val("level"),

      content:val("content"),

      solved:val("solved"),

      problem:val("problem"),

      next:val("next")
    });

    if(isNew)tasks.push(t);

    if(n&&!n.children.length){
      n.done=$("also").checked;
    }

    toast("已记入学习记录");

  },el,{
    subtitle:t.original||human(t.date)
  });

  function syncNode(){

    const n=find(+val("taskNode"));

    $("also").checked=!!n?.done;

    $("also").disabled=
      !n||n.children.length>0;

    if(n){
      $("taskSubject").value=subjectOf(n.id);
    }
  }

  $("taskNode").onchange=syncNode;

  syncNode();
}

function deleteTask(i){

  detail("删除任务",`

    <p>这条任务及对应学习记录将被删除。</p>

  `,()=>{

    tasks=tasks.filter(t=>t.id!==i);

  },null,{
    ok:"确认删除",
    back:()=>editTask(i)
  });
}

/* 每日学习记录 */

function dayRecord(el){

  const d=day();

  detail("今日记录",`

    ${iconInput(
      "total",
      "实际学习时间",
      d.total,
      "分钟",
      "number"
    )}

    <p class="note" style="margin-top:10px">
      留空时按各任务用时汇总，不会重复计算。
    </p>

    ${primaryLabel("学习后的感受")}

    <div class="chips" id="feelings">

      ${["满足","平静","疲惫","不适"]
        .map(x=>`

        <button
          class="${d.feeling===x?"on":""}"
          onclick="pickFeeling(this)">
          ${x}
        </button>

      `).join("")}

    </div>

    <input type="hidden"
      id="feeling"
      value="${E(d.feeling)}">

    ${primaryLabel("随记")}

    <textarea id="dailyNote"
      placeholder="今天有什么新的发现？"
      style="min-height:180px">${E(d.note)}</textarea>

    <button class="line full"
      onclick="supplementTask()">
      ＋ 补记一项学习内容
    </button>

  `,()=>{

    saveDayFields();

    toast("已整理至复盘");

  },el,{
    subtitle:human(selected)
  });
}

function saveDayFields(){

  const d=day();

  d.total=val("total")===""
    ?""
    :Math.min(
      1440,
      Math.max(0,Math.round(+val("total")||0))
    );

  d.note=val("dailyNote");

  d.feeling=val("feeling");
}

function supplementTask(){

  saveDayFields();

  persist();

  addTask(0,true,"",selected);
}

function pickFeeling(b){

  const s=b.textContent.trim();

  $("feeling").value=
    $("feeling").value===s?"":s;

  document.querySelectorAll(
    "#feelings button"
  ).forEach(x=>{

    x.classList.toggle(
      "on",
      x.textContent.trim()===$("feeling").value
    );
  });
}

/* 第三页 · 复盘 */

function range(){

  const d=date(reviewDate);

  if(reviewMode==="week"){

    const s=shift(
      reviewDate,
      -((d.getDay()+6)%7)
    );

    return[s,shift(s,6)];
  }

  return[
    key(new Date(
      d.getFullYear(),
      d.getMonth(),
      1
    )),
    key(new Date(
      d.getFullYear(),
      d.getMonth()+1,
      0
    ))
  ];
}

function turn(n){

  const d=date(reviewDate);

  reviewDate=reviewMode==="week"
    ?shift(reviewDate,n*7)
    :key(new Date(
      d.getFullYear(),
      d.getMonth()+n,
      1
    ));

  render();
}

function brief(s){

  const a=s.match(
    /SAT|雅思|几何|代数|数论|组合|听力|阅读|物理|生物|化学|圆幂|电场|词汇|单词|柯西|遗传|同余/
  );

  return a?a[0]:s.slice(0,2);
}

function reviewPage(){

  const [s,e]=range();

  const dates=[];

  for(let x=s;x<=e;x=shift(x,1)){
    dates.push(x);
  }

  const w=reviewMode==="week";

  const d=date(s);

  const label=w
    ?`${md(s)} — ${md(e)}`
    :`${d.getFullYear()}年 ${d.getMonth()+1}月`;

  const wk=`

    <div class="widget reviewCard">

      ${dates.map(a=>{

        const ts=taskDay(a).filter(recorded);

        return `

          <button class="weekrow"
            onclick="dateDetail('${a}',this)">

            <div class="wd">

              <span class="wn">${a.slice(8)}</span>

              <small>${weekday(a)}</small>

            </div>

            <span class="wtext">

              ${ts.length
                ?E(ts[0].name)+(
                  ts.length>1
                    ?" 等"+ts.length+"项"
                    :""
                )
                :E(days[a]?.note||"")}

            </span>

            <span class="wtime">
              ${shortTime(minutes(a))}
            </span>

          </button>
        `;

      }).join("")}

    </div>
  `;

  const offset=(date(s).getDay()+6)%7;

  const rows=Math.ceil(
    (offset+dates.length)/7
  );

  const mo=`

    <div class="widget calbox">

      <div class="calheader">

        ${"一二三四五六日".split("")
          .map(x=>`<span>${x}</span>`)
          .join("")}

      </div>

      <div class="calgrid"
        style="grid-template-rows:
        repeat(${rows},minmax(0,1fr))">

        ${"<div></div>".repeat(offset)}

        ${dates.map(a=>{

          const ts=taskDay(a).filter(recorded);

          return `

            <button
              class="cell ${a===today()?"current":""}"
              onclick="dateDetail('${a}',this)">

              <span class="cn">
                ${+a.slice(8)}
              </span>

              ${ts.slice(0,2).map(t=>`

                <span class="ct">
                  ${E(brief(t.name))}
                </span>

              `).join("")}

            </button>
          `;

        }).join("")}

      </div>

    </div>
  `;

  return header("复盘",`

    <div class="segment">

      <button class="${w?"on":""}"
        onclick="reviewMode='week';render()">
        周
      </button>

      <button class="${!w?"on":""}"
        onclick="reviewMode='month';render()">
        月
      </button>

    </div>

  `)+`

    <div class="period">

      <button onclick="turn(-1)">‹</button>

      <button onclick="reviewDate=today();render()">
        <strong>${label}</strong>
      </button>

      <button onclick="turn(1)">›</button>

    </div>

    ${w?wk:mo}

    <div class="flex between">

      <button onclick="summary(this)">
        ${w?"本周":"本月"}汇总　›
      </button>

      <button class="muted"
        onclick="demo()">
        ${demoOn?"清除模拟数据":"预览示例"}
      </button>

    </div>
  `;
}

function dateDetail(s,el){

  const d=days[s]||{};

  const ts=taskDay(s).filter(recorded);

  detail(md(s),`

    <div class="flex between">

      <h3>${moods[d.state-1]||"未记录状态"}</h3>

      <span>${shortTime(minutes(s))}</span>

    </div>

    ${ts.some(t=>t.demo)
      ?'<p class="note">模拟示例数据</p>'
      :""}

    ${ts.map(t=>`

      <div class="line">

        <button onclick="editTask(${t.id},this)">
          <h2>${E(t.name)}</h2>
        </button>

        <p class="note">
          ${E(taskSubject(t))}
          　${E(t.status)}
          　${E(t.difficulty)}
          　${t.time!==""?shortTime(t.time):""}
        </p>

        ${[
          ["学习内容",t.content],
          ["解决的问题",t.solved],
          ["仍有困难",t.problem],
          ["后续安排",t.next]
        ].filter(x=>x[1]).map(x=>`

          <p class="long" style="margin-top:12px">
            <small>${x[0]}</small><br>${E(x[1])}
          </p>

        `).join("")}

      </div>

    `).join("")||
      '<p class="empty">暂无学习记录</p>'}

    ${d.feeling?`

      <p class="note section">
        反馈：${E(d.feeling)}
      </p>

    `:""}

    <p class="long">${E(d.note||"")}</p>

    <button class="soft full section"
      onclick="selected='${s}';closeDetail();render();go(1)">
      进入这一天
    </button>

  `,null,el,{
    subtitle:human(s)
  });
}

/* 周月汇总 */

function summary(el){

  const [s,e]=range();

  const a=tasks.filter(t=>
    t.date>=s&&
    t.date<=e&&
    recorded(t)
  ).sort((a,b)=>a.date.localeCompare(b.date));

  const groups=new Map();

  for(const t of a){

    const k=taskSubject(t);

    if(!groups.has(k)){
      groups.set(k,[]);
    }

    groups.get(k).push(t);
  }

  let total=0;
  let has=false;

  for(let x=s;x<=e;x=shift(x,1)){

    const m=minutes(x);

    if(m!==null){
      total+=m;
      has=true;
    }
  }

  const k=reviewMode+s;

  const blocks=[...groups].map(([name,ts])=>{

    function part(l,items){

      return items.length?`

        <div class="section">

          <small>${E(l)}</small>

          ${items.map(x=>`

            <p class="long"
              style="margin-top:7px">· ${E(x)}</p>

          `).join("")}

        </div>

      `:"";
    }

    const history=new Map();

    for(const t of ts){

      if(!t.difficulty)continue;

      const title=t.original||t.name;

      if(!history.has(title)){
        history.set(title,[]);
      }

      history.get(title).push(t.difficulty);
    }

    return `

      <div class="line">

        <h2>${E(name)}</h2>

        ${part(
          "学习板块",
          ts.map(t=>t.content||t.name)
        )}

        ${part(
          "已解决的问题",
          ts.filter(t=>t.solved).map(t=>t.solved)
        )}

        ${part(
          "记录过的困难",
          ts.filter(t=>t.problem).map(t=>t.problem)
        )}

        ${part(
          "难度变化",
          [...history].map(
            ([k,v])=>k+"："+v.join(" → ")
          )
        )}

        ${part(
          "下一步",
          ts.filter(t=>t.next).map(t=>t.next)
        )}

      </div>
    `;

  }).join("");

  detail(

    reviewMode==="week"
      ?"本周复盘"
      :"本月复盘",

    `

      ${a.some(t=>t.demo)
        ?'<p class="note">包含模拟示例数据</p>'
        :""}

      ${blocks||
        '<p class="empty">本期尚未留下学习记录。</p>'}

      ${area(
        "summaryText",
        "个人总结",
        reviews[k]||"",
        "我需要继续什么，又需要改变什么？"
      )}

    `,()=>{

      reviews[k]=val("summaryText");

      toast("已保存总结");

    },el,{

      subtitle:
        `${md(s)} — ${md(e)}　${has?shortTime(total):""}`

    });
}

/* 模拟数据 */

function demo(){

  tasks=tasks.filter(t=>!t.demo);

  if(demoOn){

    demoOn=false;

    if(detailShown)closeDetail();

    render();

    toast("已清除模拟数据");

    return;
  }

  const monday=shift(
    reviewDate,
    -((date(reviewDate).getDay()+6)%7)
  );

  const samples=[

    [0,"数学","柯西不等式",80,
      "困难","理解了基本形式",
      "不知道何时构造","练习三道构造题"],

    [0,"英语","SAT阅读",40,
      "适中","辨认证据句","",""],

    [1,"数学","圆幂定理",90,
      "适中","理解圆幂定义",
      "辅助线选择","独立证明"],

    [1,"英语","学术词汇",30,
      "简单","词汇复习","",""],

    [2,"物理","电场与电势",60,
      "困难","","场强方向判断","复习向量"],

    [3,"数学","同余",85,
      "适中","理解剩余类","",""],

    [4,"英语","雅思听力",35,
      "适中","听懂对话",
      "拼写速度","听写"],

    [4,"数学","柯西不等式",65,
      "适中","掌握分式构造","",""],

    [5,"生物","遗传规律",70,
      "简单","厘清遗传概率","",""]
  ];

  samples.forEach(([
    i,subject,name,time,
    difficulty,solved,problem,next
  ])=>{

    tasks.push({
      id:uid(),
      node:0,
      name,
      subject,
      time,
      difficulty,
      solved,
      problem,
      next,
      content:name,
      date:shift(monday,i),
      demo:true,
      status:"已完成",
      original:""
    });
  });

  demoOn=true;

  if(detailShown)closeDetail();

  render();

  go(2);

  toast("已载入模拟示例");
}

/* 第四页 · 时间轴 */

function axisPage(){

  const max=Math.max(
    1,
    Math.ceil(phases.length/3)
  );

  quarter=Math.min(quarter,max-1);

  return header("日历",`

    <button class="plus"
      onclick="phaseForm(0,this)">
      ＋
    </button>

  `)+`

    <div class="period">

      <button
        onclick="quarter=Math.max(0,quarter-1);render()">
        ‹
      </button>

      <strong>
        阶段 ${pad(quarter+1)} / ${pad(max)}
      </strong>

      <button
        onclick="quarter=Math.min(${max-1},quarter+1);render()">
        ›
      </button>

    </div>

    <div class="widget axis">

      ${phases.slice(
        quarter*3,
        quarter*3+3
      ).map(m=>`

        <button
          class="phase ${
            ["九月","十一月","次年六月"]
              .includes(m.period)?"major":""
          }"
          onclick="phaseForm(${m.id},this)">

          <small>${E(m.period)}</small>

          <h3>${E(m.name)}</h3>

          <p>${E(m.desc)}</p>

        </button>

      `).join("")||`

        <button class="empty"
          onclick="phaseForm(0,this)">
          ＋ 添加阶段
        </button>

      `}

    </div>

    <button class="muted"
      onclick="allPhases(this)">
      完整时间轴　›
    </button>
  `;
}

function allPhases(el){

  detail("时间轴",

    phases.map(m=>`

      <button class="line full"
        onclick="phaseForm(${m.id},this)">

        <small>${E(m.period)}</small>

        <h2>${E(m.name)}</h2>

        <p class="note">${E(m.desc)}</p>

      </button>

    `).join("")+`

      <button class="soft section full"
        onclick="phaseForm(0,this)">
        ＋ 添加阶段
      </button>

    `,null,el);
}

function phaseForm(i=0,el){

  const m=phases.find(x=>x.id===i)||{
    period:"",
    name:"",
    desc:""
  };

  detail(i?"编辑阶段":"新增阶段",

    field("period","时间",m.period)+

    field("phaseName","阶段名称",m.name)+

    area("desc","具体安排",m.desc)+

    iconInput(
      "pos",
      "排列位置",
      i?phases.indexOf(m)+1:phases.length+1,
      "",
      "number"
    )+

    (i?`

      <button class="muted section"
        onclick="deletePhase(${i})">
        删除阶段
      </button>

    `:""),

    ()=>{

      if(!val("phaseName")){

        toast("请填写阶段名称");

        return false;
      }

      Object.assign(m,{

        id:i||uid(),

        period:val("period"),

        name:val("phaseName"),

        desc:val("desc")
      });

      phases=phases.filter(x=>x.id!==i);

      const pos=Math.max(
        0,
        Math.min(
          phases.length,
          Math.floor(+val("pos")||1)-1
        )
      );

      phases.splice(pos,0,m);

      quarter=Math.floor(pos/3);

    },el);
}

function deletePhase(i){

  if(!confirm("确定删除这个阶段吗？"))return;

  phases=phases.filter(x=>x.id!==i);

  closeDetail();

  render();
}

/* 第五页 · 杂 */

function miscPage(){

  const m=misc.at(-1);

  return header("杂",`

    <button class="plus"
      onclick="miscForm(0,'随记','',this)">
      ＋
    </button>

  `)+`

    <button class="widget miscHero"
      onclick="miscForm(${m?.id||0},'随记','',this)">

      <small>
        ${m?E(m.date):"随记"}
      </small>

      <h2>
        ${m
          ?E(m.title||m.text.slice(0,20))
          :"记下些什么。"}
      </h2>

      <span class="muted">
        ${m?E(m.type):"＋ 添加记录"}
      </span>

    </button>

    <div class="grid miscGrid">

      ${["阅读","影视","游历","随记"].map(c=>`

        <button class="widget"
          onclick="miscList('${c}',this)">

          ${c}

          <small>
            ${misc.filter(x=>x.type===c).length}
          </small>

        </button>

      `).join("")}

    </div>

    <button class="muted"
      onclick="miscList('',this)">
      全部记录　›
    </button>

    <div style="flex:.3"></div>
  `;
}

function miscList(c="",el){

  const list=misc.filter(
    m=>!c||m.type===c
  ).reverse();

  detail(c||"所有记录",

    list.map(m=>`

      <button class="line full"
        onclick="miscForm(${m.id},'随记','',this)">

        <small>
          ${E(m.date)}　${E(m.type)}
        </small>

        <h2>${E(m.title)}</h2>

        <p class="long">${E(m.text)}</p>

      </button>

    `).join("")+`

      <button class="soft full section"
        id="newMiscEntry">
        ＋ 记一笔
      </button>

    `,null,el);

  $("newMiscEntry").onclick=function(){

    miscForm(0,c||"随记","",this);
  };
}

function miscForm(
  i=0,
  c="随记",
  text="",
  el
){

  const m=misc.find(x=>x.id===i)||{

    title:"",
    text,
    type:c,
    date:today()
  };

  detail(m.type,`

    <input id="mt"
      class="bigText"
      placeholder="标题"
      value="${E(m.title)}">

    <textarea id="mx"
      style="min-height:38dvh;font-size:18px"
      placeholder="写下你的想法……">${E(m.text)}</textarea>

    ${iconInput(
      "mc",
      "分类",
      m.type
    )}

    ${iconInput(
      "md",
      "日期",
      m.date,
      "",
      "date"
    )}

    ${i?`

      <button class="muted section"
        onclick="deleteMisc(${i})">
        删除记录
      </button>

    `:""}

  `,()=>{

    if(
      !val("md")||
      (!val("mt")&&!val("mx"))
    ){

      toast("先写点什么吧");

      return false;
    }

    Object.assign(m,{

      id:i||uid(),

      title:val("mt"),

      text:val("mx"),

      type:val("mc")||"随记",

      date:val("md")
    });

    if(!i)misc.push(m);

    toast("已保存");

  },el,{
    subtitle:human(m.date)
  });
}

function deleteMisc(i){

  if(!confirm("确定删除这条记录吗？")){
    return;
  }

  misc=misc.filter(x=>x.id!==i);

  closeDetail();

  render();
}

/* 全局渲染 */

function render(){

  if(!appReady)return;

  $("p0").innerHTML=home();

  $("p1").innerHTML=todayPage();

  $("p2").innerHTML=reviewPage();

  $("p3").innerHTML=axisPage();

  $("p4").innerHTML=miscPage();

  indicate(index);

  persist();
}

/* 屏幕尺寸变化 */

window.addEventListener("resize",()=>{

  if(!appReady)return;

  if(
    typeof mapId!=="undefined"&&
    mapId&&
    !detailShown&&
    typeof draw==="function"
  ){

    draw(true,true);

  }else if(!detailShown&&!adding){

    $("pages").scrollLeft=
      index*$("pages").clientWidth;
  }
});

/* 日期切换 */

let lastDay=today();

function refreshDate(){

  if(!appReady)return;

  const now=today();

  if(now===lastDay)return;

  if(detailShown||adding)return;

  if(selected===lastDay){
    selected=now;
  }

  if(reviewDate===lastDay){
    reviewDate=now;
  }

  lastDay=now;

  render();
}

document.addEventListener(
  "visibilitychange",
  ()=>{

    if(document.visibilityState==="visible"){
      refreshDate();
    }
  }
);

setInterval(refreshDate,60000);

/* 应用启动 */

async function startApp(){

  $("aiButton").style.display="none";

  $("p0").innerHTML=`

    <div style="
      flex:1;
      display:flex;
      align-items:center;
      justify-content:center;
      flex-direction:column;
      gap:15px">

      <h1>回廊</h1>

      <small>正在读取本地数据</small>

    </div>
  `;

  try{

    if(typeof StorageEngine==="undefined"){

      throw new Error("存储模块尚未加载");
    }

    const ok=await StorageEngine.init();

    if(!ok){

      throw new Error("无法打开本地数据库");
    }

    appReady=true;

    render();

    if(typeof chat==="function"){
      $("aiButton").style.display="grid";
    }

  }catch(error){

    appReady=false;

    console.error(error);

    $("p0").innerHTML=`

      <div style="
        flex:1;
        display:flex;
        align-items:center;
        justify-content:center;
        flex-direction:column;
        gap:20px">

        <h1>回廊</h1>

        <p class="note center">
          ${E(error.message)}
          <br>
          请检查网络与程序文件。
          <br>
          为保护原有数据，暂不开放编辑。
        </p>

        <button class="soft"
          onclick="location.reload()">
          重新加载
        </button>

      </div>
    `;
  }
}

if(document.readyState==="loading"){

  document.addEventListener(
    "DOMContentLoaded",
    startApp,
    {once:true}
  );

}else{

  startApp();
}
