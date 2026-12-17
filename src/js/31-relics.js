/* 组合池。触发条件保存在模块内，存档只写遗物编号。 */
function factorH(parts,p,kind,size){
 if(traitH('deal'))parts.push({l:'并购专家',v:1.4});
 if(traitH('expert'))parts.push({l:'长线投资',v:.9});
 if(traitH('lev')&&RUN.debt>0)parts.push({l:'杠杆收购',v:1.6});
 if(traitH('risk'))parts.push({l:'逆势投机',v:[.65,1.1,2][Math.floor(rollH()*3)]});
 const ids=Object.keys(p.stocks).filter(id=>p.stocks[id]>0),shares=ids.reduce((s,id)=>s+p.stocks[id],0);
 for(const id of RUN.relics){
 const r=RELIC_MAP[id];
 if(r?.when&&r.when(p,kind,size,ids,shares))parts.push({l:r.name,v:r.mul})
 }
 if(hasRelic('mirror')&&parts.length){const x=parts.filter(x=>x.v>1).at(-1);if(x)parts.push({l:'复写纸',v:x.v})}
}
function expandH(){
 function add(id,name,desc,short,rarity='common',when,mul){
 const r={id,name,desc,short,rarity,tag:when?'倍率':'资源',when,mul};RELICS.push(r);RELIC_MAP[id]=r
 }
 for(const b of BRANDS.slice(0,7))add('trust_'+b.id,b.zh+'信托','持有至少 2 股'+b.zh+' 时，并购分红 DP ×1.55',b.zh[0],'common',p=>p.stocks[b.id]>=2,1.55);
 const triggers=[
 ['孤注一掷','只持有一家公司的股票',2.2,(p,k,s,ids)=>ids.length===1],
 ['多元经营','持有至少三家公司',1.6,(p,k,s,ids)=>ids.length>=3],
 ['小盘猎手','存续规模不超过 6 格',1.9,(p,k,s)=>s<=6],
 ['超级都市','存续规模达到 12 格',1.7,(p,k,s)=>s>=12],
 ['大宗交易','合计持有至少 10 股',1.55,(p,k,s,ids,n)=>n>=10],
 ['轻资产','合计持有不超过 3 股',1.5,(p,k,s,ids,n)=>n<=3],
 ['清偿证明','没有银行负债',1.3,()=>!RUN.debt],
 ['高杠杆','银行负债达到 ¥3,000',1.7,()=>RUN.debt>=3000],
 ['逆风翻盘','本年分数不足目标的一半',1.45,()=>RUN.dp<RUN.target/2],
 ['乘胜追击','本年已达目标的一半',1.5,()=>RUN.dp>=RUN.target/2],
 ['开盘钟','前 4 轮',1.75,()=>RUN.playerTurns<=4],
 ['尾盘突袭','最后 3 轮',1.85,()=>RUN.playerTurns>RULES.turnsPerYear-3],
 ['监管套利','监管财年',1.8,()=>!!RUN.reg],
 ['风口','市场事件生效期间',1.65,()=>!!S.news&&!S.news.cancelled],
 ['提前布局','已有下轮市场预告',1.8,()=>!!S.newsForecast],
 ['借力打力','AI 行动期间',1.5,()=>CP().isAI],
 ['主动出击','本人行动期间',1.4,p=>p===CP()],
 ['储蓄凭证','持有未到期理财',1.55,()=>RUN.deposits.length>0],
 ['债券经理','持有未到期债券',1.65,()=>RUN.bonds.length>0],
 ['绝对控股','持有被并购公司至少 5 股',1.75,p=>p.stocks[S.acquiredH]>=5],
 ['一股之力','仅持有被并购公司 1 股',1.9,p=>p.stocks[S.acquiredH]===1],
 ['同舟共济','获得少数股分红',1.7,(p,k)=>k==='min'],
 ['首席董事','获得多数股分红',1.35,(p,k)=>k==='maj'],
 ['奇数地块','存续规模为奇数',1.55,(p,k,s)=>s%2],
 ['偶数地块','存续规模为偶数',1.55,(p,k,s)=>!(s%2)],
 ['紧密合作','本年已有完成的委托',1.6,()=>Object.values(RUN.orders).some(o=>o.won)||RUN.h?.orderWon],
 ['连环交易','本次由本人连续经营触发',1.5,p=>p===CP()&&S.linkBonus>1],
 ['逆向投资','登场的公司至少四家',1.75,()=>activeChains().length>=4],
 ['寡头市场','登场的公司仅两家',1.55,()=>activeChains().length===2],
 ['满载而归','五个遗物槽全部占用',1.5,()=>RUN.relics.length===5]
 ];
 triggers.forEach(([name,desc,mul,when],i)=>add('factor'+i,name,desc+'时，并购分红 DP ×'+mul,name[0],mul>=1.7?'rare':'common',when,mul));
 add('mirror','复写纸','重复最后一个大于 1 的分红倍率一次','复','legend');
 add('buildH','新城补贴','落子创立公司时获得 ¥450','新');
 add('rentH','沿街商铺','每次落子扩张时获得 ¥120','铺');
 add('orderH','金牌经纪','完成委托额外获得 300 DP','经');
 add('comboH','节拍器','第 2 张起的连续经营奖励翻倍','拍','rare');
 add('cashH','现金回流','每次获得并购分红时，额外获得基础分红的 10% 现金','流','rare');
 add('grantH','年度津贴','从下一财年起，每年额外获得 ¥1,600','津');
 add('shieldH','成本管控','真人每轮基础运营费减免 25%','控','rare');
 add('saleH','内部折扣','董事会后续采购价格降低 25%','折');
}
expandH()
