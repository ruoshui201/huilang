/* 回廊 V0.5 · 基础数据与知识体系 */

/* 基础工具 */

const $=id=>document.getElementById(id);

const E=s=>String(s??"").replace(
  /[&<>"']/g,
  c=>({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[c])
);

const pad=n=>String(n).padStart(2,"0");

const key=d=>
  `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

const today=()=>key(new Date());

const date=s=>new Date(s+"T12:00:00");

const md=s=>s.slice(5).replace("-",".");

const weekday=s=>"日一二三四五六"[date(s).getDay()];

const human=s=>
  `${+s.slice(5,7)}月${+s.slice(8)}日　星期${weekday(s)}`;

const val=id=>$(id).value.trim();

function shift(s,n){
  let d=date(s);
  d.setDate(d.getDate()+n);
  return key(d);
}

/* 唯一编号 */

let serial=0;

const uid=()=>++serial;

/* 知识节点 */

function node(name,children=[]){
  return{
    id:uid(),
    name,
    children,
    open:false,
    done:false,
    note:"",
    issues:""
  };
}

function build(name,o){
  return node(
    name,
    Array.isArray(o)
      ?o.map(x=>node(x))
      :Object.entries(o||{}).map(
        ([k,v])=>build(k,v)
      )
  );
}

/* 初始知识树 */

let roots=[

build("数学",{

  "高考数学":{

    "集合与逻辑":[
      "集合运算",
      "充分必要条件",
      "全称与存在量词"
    ],

    "函数":{
      "基本性质":[
        "定义域",
        "值域",
        "奇偶性",
        "单调性",
        "周期性"
      ],
      "基本初等函数":[
        "指数函数",
        "对数函数",
        "幂函数"
      ],
      "函数零点":[
        "存在性",
        "零点个数",
        "根的分布"
      ]
    },

    "导数":[
      "导数运算",
      "几何意义",
      "单调性",
      "极值与最值",
      "含参问题",
      "恒成立问题"
    ],

    "三角函数":[
      "诱导公式",
      "和差角公式",
      "图像与性质",
      "解三角形"
    ],

    "平面向量":[
      "向量运算",
      "数量积",
      "几何应用"
    ],

    "数列":[
      "等差数列",
      "等比数列",
      "递推与通项",
      "数列求和",
      "放缩法"
    ],

    "立体几何":[
      "空间几何体",
      "线面关系",
      "空间向量",
      "空间角",
      "距离"
    ],

    "解析几何":[
      "直线与圆",
      "椭圆",
      "双曲线",
      "抛物线",
      "圆锥曲线综合"
    ],

    "概率统计":[
      "计数原理",
      "二项式定理",
      "条件概率",
      "随机变量",
      "统计分析"
    ],

    "复数":[
      "四则运算",
      "几何意义"
    ]
  },

  "数学竞赛":{

    "代数":{

      "不等式":{

        "均值不等式":[
          "基本形式",
          "权重处理",
          "取等条件"
        ],

        "柯西不等式":[
          "基本形式",
          "分式形式",
          "取等条件",
          "构造技巧",
          "综合应用"
        ],

        "排序不等式":[
          "同序与反序",
          "应用"
        ],

        "Jensen不等式":[
          "凸函数",
          "权重处理"
        ],

        "常用技巧":[
          "齐次化",
          "换元",
          "放缩",
          "配方"
        ]
      },

      "多项式":[
        "因式定理",
        "韦达定理",
        "多项式整除",
        "根的分布",
        "插值"
      ],

      "函数方程":[
        "特殊值代入",
        "单射与满射",
        "构造与迭代"
      ],

      "数列":[
        "递推结构",
        "数学归纳法",
        "估计与界"
      ],

      "复数":[
        "单位根",
        "几何表示"
      ]
    },

    "几何":{

      "三角形":[
        "五心",
        "角平分线",
        "中线与高",
        "面积关系"
      ],

      "圆":[
        "圆周角",
        "共圆",
        "圆幂定理",
        "根轴"
      ],

      "共线与共点":[
        "梅涅劳斯定理",
        "塞瓦定理",
        "辅助线"
      ],

      "几何变换":[
        "旋转",
        "位似",
        "反演初步"
      ],

      "综合方法":[
        "相似",
        "三角法",
        "坐标法",
        "向量法"
      ]
    },

    "数论":{

      "整除":[
        "带余除法",
        "最大公因数",
        "欧几里得算法",
        "唯一分解"
      ],

      "同余":[
        "同余运算",
        "剩余类",
        "中国剩余定理",
        "费马小定理",
        "欧拉定理"
      ],

      "不定方程":[
        "线性方程",
        "因式分解",
        "模数分析",
        "无穷递降"
      ],

      "算术函数":[
        "欧拉函数",
        "约数个数",
        "约数和"
      ]
    },

    "组合":{

      "计数":[
        "排列组合",
        "容斥原理",
        "双计数",
        "递推计数"
      ],

      "组合构造":[
        "抽屉原理",
        "极端原理",
        "不变量",
        "染色"
      ],

      "图论":[
        "度数",
        "路径与连通",
        "树",
        "匹配初步"
      ]
    },

    "联赛训练":[
      "一试专项",
      "二试证明",
      "历年真题",
      "错题重做"
    ]
  }
}),

build("英语",{

  "SAT":{

    "阅读":{

      "信息与观点":[
        "中心思想",
        "细节定位",
        "文本证据",
        "定量证据",
        "推断"
      ],

      "文本结构":[
        "语境词义",
        "结构与目的",
        "跨文本联系"
      ]
    },

    "语法":[
      "句子边界",
      "主谓一致",
      "标点",
      "时态",
      "修辞综合",
      "逻辑衔接"
    ],

    "数学英语":[
      "代数术语",
      "几何术语",
      "数据分析术语"
    ],

    "模考":[
      "官方练习",
      "错因分析",
      "限时训练"
    ]
  },

  "雅思":{

    "听力":[
      "日常对话",
      "独白",
      "学术讨论",
      "学术讲座",
      "听写与拼写"
    ],

    "阅读":[
      "同义替换",
      "判断题",
      "匹配题",
      "填空题",
      "长文限时"
    ],

    "写作":[
      "Task 1",
      "Task 2",
      "论证结构",
      "语法与表达"
    ],

    "口语":[
      "Part 1",
      "Part 2",
      "Part 3",
      "流利度与发音"
    ]
  },

  "英语基础":{

    "词汇":[
      "核心词汇",
      "学术词汇",
      "词根词缀",
      "语境复习"
    ],

    "语法":[
      "句子结构",
      "从句",
      "非谓语",
      "时态与语态"
    ],

    "阅读":[
      "长难句",
      "精读",
      "泛读"
    ]
  },

  "高考英语":[
    "阅读理解",
    "七选五",
    "完形填空",
    "语法填空",
    "应用文",
    "读后续写"
  ]
}),

build("理科",{

  "物理":{

    "力学":[
      "运动学",
      "相互作用",
      "牛顿运动定律",
      "曲线运动",
      "万有引力",
      "机械能",
      "动量"
    ],

    "电磁学":[
      "电场",
      "电路",
      "磁场",
      "电磁感应",
      "交变电流"
    ],

    "热学":[
      "分子动理论",
      "热力学"
    ],

    "波与光":[
      "机械振动",
      "机械波",
      "光学"
    ],

    "近代物理":[
      "原子结构",
      "原子核",
      "光电效应"
    ],

    "实验分析":[
      "力学实验",
      "电学实验",
      "误差分析"
    ]
  },

  "化学":{

    "基础理论":[
      "物质的量",
      "氧化还原",
      "离子反应",
      "元素周期律"
    ],

    "无机化学":[
      "金属及其化合物",
      "非金属及其化合物"
    ],

    "化学反应原理":[
      "反应热",
      "反应速率",
      "化学平衡",
      "水溶液平衡",
      "电化学"
    ],

    "结构与性质":[
      "原子结构",
      "分子结构",
      "晶体结构"
    ],

    "有机化学":[
      "官能团",
      "同分异构",
      "反应类型",
      "结构推断"
    ],

    "实验分析":[
      "实验原理",
      "图表分析",
      "误差判断"
    ]
  },

  "生物":{

    "分子与细胞":[
      "细胞结构",
      "物质运输",
      "酶与ATP",
      "细胞呼吸",
      "光合作用",
      "细胞周期"
    ],

    "遗传与进化":[
      "遗传规律",
      "减数分裂",
      "遗传信息",
      "变异与进化"
    ],

    "稳态与调节":[
      "内环境",
      "神经调节",
      "体液调节",
      "免疫调节",
      "植物激素"
    ],

    "生物与环境":[
      "种群",
      "群落",
      "生态系统",
      "生物多样性"
    ],

    "实验分析":[
      "变量与对照",
      "图表解读",
      "结论评价"
    ]
  }
})

];

/* 用户数据 */

let tasks=[];
let days={};
let misc=[];
let reviews={};
let messages=[];

/* 界面状态 */

let index=0;
let selected=today();
let reviewDate=today();
let reviewMode="week";
let quarter=0;
let demoOn=false;
let adding=false;

const names=[
  "总览",
  "今日",
  "复盘",
  "日历",
  "杂"
];

const moods=[
  "很差",
  "较差",
  "一般",
  "良好",
  "很好"
];

/* 可编辑的初始时间轴 */

let phases=[

  [
    "准备阶段",
    "起点",
    "英语与数学摸底，确认竞赛名额及报名资格。"
  ],

  [
    "一月",
    "建立基础",
    "代数与几何、SAT阅读与语法。"
  ],

  [
    "二月",
    "扩展体系",
    "数论与组合、英语综合能力。"
  ],

  [
    "三月",
    "专项训练",
    "SAT专项，数学联赛一试。"
  ],

  [
    "四月",
    "深入训练",
    "数学证明与英语模考。"
  ],

  [
    "五月",
    "标化准备",
    "雅思专项，查漏补缺。"
  ],

  [
    "六月",
    "学考",
    "学考与阶段复盘。"
  ],

  [
    "七月",
    "竞赛强化",
    "竞赛真题与独立项目。"
  ],

  [
    "八月",
    "集中探索",
    "竞赛模拟、申请素材整理。"
  ],

  [
    "九月",
    "复学与竞赛",
    "核实实际参赛安排。"
  ],

  [
    "十月",
    "申请准备",
    "文书、推荐与个人项目。"
  ],

  [
    "十一月",
    "MIT申请目标",
    "根据当年政策和准备情况决定。"
  ],

  [
    "次年六月",
    "高考与毕业",
    "保留国内升学路线。"
  ]

].map(a=>({
  id:uid(),
  period:a[0],
  name:a[1],
  desc:a[2]
}));

/* 知识树基础运算 */

function flat(n){
  return[
    n,
    ...n.children.flatMap(flat)
  ];
}

function all(){
  return roots.flatMap(flat);
}

function find(i){
  return all().find(n=>n.id===i);
}

function path(i){

  function walk(n,p){

    if(n.id===i){
      return [...p,n];
    }

    for(let c of n.children){
      let a=walk(c,[...p,n]);
      if(a)return a;
    }

    return null;
  }

  for(let n of roots){
    let a=walk(n,[]);
    if(a)return a;
  }

  return [];
}

/* 标记知识点与全部下级节点 */

function mark(n,v){
  n.done=v;
  n.children.forEach(c=>mark(c,v));
}

/* 判断节点是否全部完成 */

function complete(n){
  return n.children.length
    ?n.children.every(complete)
    :n.done;
}

/* 统计末级知识点完成比例 */

function stats(n){
  let a=flat(n).filter(
    x=>!x.children.length
  );

  return[
    a.filter(x=>x.done).length,
    a.length
  ];
}

/* 每日记录 */

function day(s=selected){

  return days[s]??={
    state:0,
    total:"",
    note:"",
    feeling:""
  };
}

/* 按日期查询任务 */

function taskDay(s=selected){

  return tasks.filter(
    t=>t.date===s
  );
}

/* 判断任务是否产生学习记录 */

function recorded(t){

  return Boolean(
    t.status!=="未完成"||
    t.content||
    t.solved||
    t.problem||
    t.next||
    t.difficulty||
    (t.time!==""&&t.time!=null)
  );
}

/* 统计学习时长 */

function minutes(s){

  let d=days[s];

  if(
    d&&
    d.total!==""&&
    d.total!=null
  ){
    return Number(d.total)||0;
  }

  let a=taskDay(s).filter(
    t=>t.time!==""&&t.time!=null
  );

  return a.length
    ?a.reduce(
      (sum,t)=>sum+(Number(t.time)||0),
      0
    )
    :null;
}

/* 简短时间显示 */

function shortTime(n){

  if(n===null||n===undefined){
    return "";
  }

  return n<60
    ?n+"m"
    :+(n/60).toFixed(1)+"h";
}

/* 根据知识节点获取所属学科 */

function subjectOf(i){

  let p=path(i);

  return p[0]?.name==="理科"&&p[1]
    ?p[1].name
    :p[0]?.name||"其他";
}

/* 获取任务所属学科 */

function taskSubject(t){

  return find(t.node)
    ?subjectOf(t.node)
    :t.subject||"其他";
}
