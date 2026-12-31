import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const cover=read('cover.svg'),style=read('book.css');
const h=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const two=n=>String(n).padStart(2,'0');
const total=a=>a.reduce((m,n)=>m+n,0);
function link(text,u){
 if(!u||!(u.startsWith('#')||/^https:\/\//.test(u)))throw Error('Invalid link '+u);
 return '<a href="'+h(u)+'">'+h(text)+'</a>';
}
const block=(title,t)=>'<div><h3>'+title+'</h3><p>'+h(t)+'</p></div>';
const callout=(title,t,cl='tip')=>'<div class="'+cl+'"><b>'+title+'</b>'+h(t)+'</div>';
const note=t=>'<div class="note">'+t+'</div>';
const task=(key,name,value)=>'<div class="step"><i>'+key+'</i>'+block(name,value)+'</div>';
const sheet=(head,rows)=>'<table class="sheet"><thead><tr>'+head.map(a=>'<th>'+h(a)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+h(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
function sourceLinks(entries){
 const seen=new Set(),links=[];
 for(const [name,u] of entries){
  if(!u||seen.has(u))continue;
  links.push(link(name,u));seen.add(u);
 }
 return '<div class="sources">'+links.join('')+'</div>';
}
function pathway(good){
 const positions=good?[10,5,6,7,8,9,14]:[10,11,12,13,14];
 let s='<div><div class="grid">';
 for(let i=0;i<25;i++){
  const step=positions.indexOf(i);
  s+='<div class="'+(step<0?'':'on ')+(i===12?'wall':'')+'">'+({10:'S ',14:'G ',12:'墙 '}[i]||'')+(step<0?'':step)+'</div>';
 }
 return s+'</div><span class="small">'+(good?'合法绕行':'第 2 步穿墙')+'</span></div>';
}
function lab(cs,site){
 const url=site+'#exercise';
 if(cs)return '<h2>到达终点就能得分吗？</h2><p class="lead">从 S 走到 G，每步只能上下左右走一格，不能越界或穿墙。先预测两条路线的判定结果，再看下面的表格。</p><div class="spread">'+
 '<div class="pair">'+pathway(true)+pathway(false)+'</div>'+
 sheet(['判分方式','误放 / 非法样本','误拒 / 合法样本'],[['只看终点','3 / 4（75%）','0 / 2（0%）'],['逐步检查','0 / 4（0%）','0 / 2（0%）']])+
 block('先看分母','六条教学路径中，两个合法解都应通过。四条错误路径分别包含穿墙、跨格、起点错误和没有到达终点。只检查终点会漏掉前三种错误。')+
 block('再试一次','在网页实验台依次点选 (0,2)、(1,2)、(3,2)、(4,2)。途中没有踩到墙，为什么依然不合格？请先指出违反规则的那一步。')+
 note('固定合成样例只用于检验判分逻辑，无法据此估计真实视频模型的误差率。')+
 sourceLinks([['在线画路径',url],['VideoGym 论文','https://arxiv.org/abs/2612.19990'],['作者验证器','https://github.com/VideoGym/VideoGym']])+'</div>';
 const repo='https://github.com/METR/Measuring-Early-2025-AI-on-Exp-OSS-Devs';
 return '<h2>同一批任务，耗时多了多少？</h2><p class="lead">METR 在 2025 年上半年按任务随机分配 AI 使用许可。16 位有经验的开发者完成了 246 项任务。下表均值以分钟计。</p><div class="spread">'+
 sheet(['组别','任务数','初次','返工','合计'],[['未允许','110','90.90','9.71','100.61'],['允许','136','119.54','14.94','134.49']])+
 block('先算两个均值比','用允许组均值除以未允许组均值，再减 1。只看初次提交，耗时多 31.51%。按组均值填补 7 条和 9 条缺失返工记录后，含返工的耗时多 33.67%。')+
 block('再按论文口径估计','以总耗时的自然对数为因变量，控制事前预计无 AI 耗时的自然对数。允许使用 AI 的系数约为 0.172608，换算为 exp(0.172608) − 1，约多 18.84%。')+
 callout('三个结果为何不同？','对数尺度和控制变量同时发生了变化。请逐一改动条件再解释结果，别把这组样本的结论推广到所有岗位。')+
 note('点估计按作者数据复算。作者报告按开发者聚类的 95% 区间约为 +1.6% 至 +39.0%，此处未重新估计区间。')+
 sourceLinks([['在线复算',url],['论文附录 D','https://arxiv.org/abs/2507.09089'],['数据',repo+'/blob/main/data_complete.csv'],['回归脚本',repo+'/blob/main/regression.py'],['区间',repo+'#replicating-the-core-regression']])+'</div>';
}
export function render(data,t){
 const cs=t==='cs',name=cs?'计算机':'经济管理',pr=cs?'工程':'应用',d=data[t],items=d.items,w=d.watch;
 const site='https://zizhuangzhao.github.io/campus-research-weekly/'+t+'/';
 const date=data.start.replaceAll('-','.')+' - '+(data.start.slice(0,4)===data.end.slice(0,4)?data.end.slice(5):data.end).replaceAll('-','.');
 const last=4+items.length*2,pages=[];
 const page=(label,theme,body)=>{
  const n=pages.length+1;
  pages.push('<section id="p'+n+'" class="'+theme+'"><header><b>'+h(label)+'</b>'+link('周刊目录','#p2')+'</header>'+body+'<footer>'+link('先想，再问 AI','#p1')+'<span>'+two(n)+' / '+two(last)+'</span></footer></section>');
 };
 const marks=[[2,'阅读导航'],...items.map((x,i)=>[3+i*2,x.field.length<=9?x.field:'选题 '+two(i+1)]),[last-1,'观察与复核'],[last,'随刊实验']];
 const jumps=marks.map(([n,text])=>'<a href="#p'+n+'"><i>'+two(n)+'</i>'+text+'</a>').join('');
 const line=cs?'从论文和代码出发，交付可验证的原型。':'从真实数据出发，检验影响决策的假设。';
 pages.push('<section class="cover" id="p1"><header><b>高校研究周刊</b><span>'+date+'</span></header><h1>先想，再问 AI</h1><h2>'+name+'科研追踪 · 实战版</h2>'+cover+'<p>'+line+'<br>AgentHub 选读　/　自学、组会与课程设计</p><div class="toc">'+jumps+'</div></section>');
 const jump=(n,title,sub)=>'<a class="jump" href="#p'+n+'"><i>'+two(n)+'</i><div><b>'+h(title)+'</b><small>'+h(sub)+'</small></div></a>';
 page('阅读导航','nav','<h2>这周先做哪个问题？</h2><p class="lead">'+h(d.lead)+'</p><div class="spread"><div>'+
 items.map((x,i)=>jump(3+2*i,x.title,x.field+'　·　科研 '+total(x.r)+'/5　'+pr+' '+total(x.p)+'/5')).join('')+
 jump(last-1,'观察与复核','暂缓立项的原因与评分标准')+jump(last,'随刊实验',cs?'比较两种判分方式':'复算任务耗时的变化')+'</div>'+
 callout('读完以后，先做一件事','选一个问题，合上手册写出自己的预测。再看作者的证据和实验边界，列出一个能让你改变判断的结果。')+
 note('本期核对了 '+data.count+' 个去重后的详情链接，入选 '+items.length+' 个方向。目录与下划线文字可点击。核对日期为 '+data.checked+'。')+
 sourceLinks([['AgentHub 本期周报',data.url],['查看在线版',site]])+'</div>');
 for(const [i,x] of items.entries()){
  const n=two(i+1),caption='选题 '+n;
  const refs=sourceLinks([['周报原文',x.source],...x.links]);
  page('研究问题　/　'+n,'intro',
   '<div class="num"><i>'+n+'</i>'+h(x.field)+'</div><h2>'+h(x.title)+'</h2><p class="lead">'+h(x.reason)+'</p><div class="spread">'+
   note('适合 '+h(x.level)+'　 /　 '+h(x.kit))+
   block('先看证据',x.fact)+note(h(x.linktype))+refs+
   callout('哪些结论还不能下？',x.limit)+
   note('科研 '+x.r.join(' + ')+' = '+total(x.r)+'　　 '+pr+' '+x.p.join(' + ')+' = '+total(x.p))+'</div>');
  page(caption+'　/　动手实践','practice',
   '<h2>'+h(x.field)+'实践计划</h2><p class="lead">'+h(x.title)+'</p><div class="spread">'+
   task('01','本科起步 · 第 1 周',x.week)+task('02','研究深化 · 第 2 至 4 周',x.deep)+task('03',cs?'工程交付与验收':'管理工具与验收',x.output)+
   '<div class="prompt"><h3>T'+n+'　和 AI 一起复核</h3><p>'+h(x.prompt)+'</p></div>'+
   note('回到原始线索　'+link(x.signal,x.source))+'</div>');
 }
 const refs=sourceLinks([['周报线索',w.source],['原始论文',w.paper],['项目资料',w.url]]);
 page('观察与复核','amber','<h2>'+h(w.title)+'</h2><p class="lead">'+h(w.text)+'</p><div class="spread">'+refs+
 block('本期选题说明',d.change)+
 sheet(['评分维度','第一项','第二项','第三项'],[['科研','可检验 2','可复核 2','能拓展 1'],[pr,'交付物 2','资源 2','验收 1']])+
 note('各项数字为满分。评分面向高校学生方案。研究质量和发表概率还需要独立判断。样本量与周期用于教学，正式立项前需另做论证。')+
 '<div class="qr">'+read(t+'.svg')+'<div>'+link('查看'+name+'在线版',site)+'<p class="small">扫码回到固定入口。选择刊期后，可下载对应的完整手册。</p></div></div></div>');
 page('随刊实验　/　固定教学案例','amber',lab(cs,site));
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>先想，再问 AI · '+name+'科研追踪 · '+data.end+'</title><style>'+style+'</style><body>'+pages.join('')+'</body></html>';
}
