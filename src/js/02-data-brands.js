/* ===== 连锁品牌 ===== */
/* ---------- 连锁品牌（原创矢量重绘，配色参照经典版观感） ---------- */
const SYMS = {
  tower:'<rect x="9" y="33" width="30" height="9" rx="1"/><rect x="13" y="23" width="22" height="8" rx="1"/><rect x="18" y="13" width="12" height="8" rx="1"/>',
  obelisk:'<polygon points="24,5 34,42 14,42"/>',
  shield:'<path d="M24 5 L41 11 V25 Q41 39 24 45 Q7 39 7 25 V11 Z"/>',
  globe:'<circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="4"/><ellipse cx="24" cy="24" rx="7" ry="16" fill="none" stroke="currentColor" stroke-width="3"/><line x1="8" y1="24" x2="40" y2="24" stroke="currentColor" stroke-width="3"/>',
  star:'<polygon points="24,4 29.5,18 44,19 32.5,28.5 36.5,43.5 24,34.5 11.5,43.5 15.5,28.5 4,19 18.5,18"/>',
  crown:'<polygon points="7,38 4,11 16,21 24,6 32,21 44,11 41,38"/>',
  orbit:'<circle cx="24" cy="24" r="9.5"/><ellipse cx="24" cy="24" rx="20" ry="8" fill="none" stroke="currentColor" stroke-width="3.5" transform="rotate(-22 24 24)"/>',
  peak:'<polygon points="4,41 19,9 27,26 33,17 44,41"/>',
  diamond:'<polygon points="24,4 44,24 24,44 4,24"/>',
  wave:'<path d="M4 30 Q13 15 24 24 Q35 33 44 18 L44 34 Q35 45 24 37 Q13 29 4 40 Z"/>',
  hex:'<polygon points="24,5 40,14.5 40,33.5 24,43 8,33.5 8,14.5"/>',
  sun:'<circle cx="24" cy="24" r="11"/><g stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><line x1="24" y1="2" x2="24" y2="8"/><line x1="24" y1="40" x2="24" y2="46"/><line x1="2" y1="24" x2="8" y2="24"/><line x1="40" y1="24" x2="46" y2="24"/><line x1="8" y1="8" x2="12" y2="12"/><line x1="36" y1="36" x2="40" y2="40"/><line x1="40" y1="8" x2="36" y2="12"/><line x1="12" y1="36" x2="8" y2="40"/></g>',
  key:'<circle cx="24" cy="15" r="9" fill="none" stroke="currentColor" stroke-width="4.5"/><rect x="21.5" y="23" width="5" height="20" rx="1"/><rect x="21.5" y="32" width="13" height="5" rx="1"/>',
  leaf:'<path d="M9 41 Q8 12 40 6 Q42 34 15 41 Z"/>',
  anchor:'<circle cx="24" cy="9" r="5" fill="none" stroke="currentColor" stroke-width="4"/><rect x="21.5" y="14" width="5" height="26"/><path d="M9 28 Q11 43 24 43 Q37 43 39 28" fill="none" stroke="currentColor" stroke-width="4"/>'
};
const BRANDS = [
  {id:'tower',      en:'Tower',       zh:'塔楼',   tier:0, color:'#E8A03C', sym:'tower'},
  {id:'luxor',      en:'Luxor',       zh:'卢克索', tier:0, color:'#4EA64F', sym:'obelisk'},
  {id:'american',   en:'American',    zh:'美利坚', tier:1, color:'#DE5040', sym:'shield'},
  {id:'continental',en:'Continental', zh:'大陆',   tier:1, color:'#3D7CD0', sym:'globe'},
  {id:'festival',   en:'Festival',    zh:'嘉年华', tier:1, color:'#C64C88', sym:'star'},
  {id:'imperial',   en:'Imperial',    zh:'帝国',   tier:2, color:'#D7B040', sym:'crown'},
  {id:'worldwide',  en:'Worldwide',   zh:'环球',   tier:2, color:'#2BA39A', sym:'orbit'},
  /* —— 无限模式扩展品牌（原创） —— */
  {id:'zenith',     en:'Zenith',      zh:'天穹',   tier:2, color:'#8A9BC4', sym:'peak'},
  {id:'meridian',   en:'Meridian',    zh:'子午',   tier:1, color:'#4FA0B8', sym:'diamond'},
  {id:'aurora',     en:'Aurora',      zh:'极光',   tier:0, color:'#9C6BD6', sym:'wave'},
  {id:'nimbus',     en:'Nimbus',      zh:'云庭',   tier:1, color:'#6E7E96', sym:'hex'},
  {id:'vega',       en:'Vega',        zh:'织星',   tier:2, color:'#E07B4A', sym:'sun'},
  {id:'orion',      en:'Orion',       zh:'猎户',   tier:0, color:'#7BA05B', sym:'key'},
  {id:'solstice',   en:'Solstice',    zh:'至日',   tier:1, color:'#B5633F', sym:'leaf'}
];
const BMAP = {}; BRANDS.forEach(b => BMAP[b.id] = b);
const brandOf = id => BMAP[id];
const symSVG = s => `<svg viewBox="0 0 48 48" width="100%" height="100%" fill="currentColor">${SYMS[s] || ''}</svg>`;
/* 迷你集团牌：与棋盘 .tile.chain 完全同款（品牌色渐变底 + 符号 + 斜纹高光），只是缩小 */
const brandTile = (id, size) => {
  const b = brandOf(id);
  const st = `background:linear-gradient(160deg, ${b.color}, ${shade(b.color, -18)})` + (size ? `;width:${size}px;height:${size}px` : '');
  return `<span class="cico bt" style="${st}"><span class="sym">${symSVG(b.sym)}</span></span>`;
};
