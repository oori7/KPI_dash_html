const countries = [
  {name:"중국",code:"CN",imports:142.8,exports:132.4,share:19.2},
  {name:"미국",code:"US",imports:98.5,exports:128.7,share:15.8},
  {name:"일본",code:"JP",imports:54.2,exports:29.8,share:8.4},
  {name:"베트남",code:"VN",imports:31.6,exports:58.3,share:6.7},
  {name:"대만",code:"TW",imports:26.4,exports:42.1,share:5.1}
];
const products = [
  {hs:"8542",name:"전자집적회로",imports:76.3,exports:112.8},
  {hs:"2711",name:"석유가스",imports:48.1,exports:8.4},
  {hs:"8541",name:"반도체 디바이스",imports:19.7,exports:32.5},
  {hs:"8703",name:"승용자동차",imports:14.2,exports:28.9},
  {hs:"2709",name:"원유",imports:41.6,exports:0.3}
];
const monthly = [
  {m:"1월",i:52.4,e:49.1},{m:"2월",i:48.8,e:50.7},{m:"3월",i:55.2,e:53.4},
  {m:"4월",i:51.7,e:54.9},{m:"5월",i:57.1,e:56.2},{m:"6월",i:54.3,e:58.1},
  {m:"7월",i:59.6,e:57.4},{m:"8월",i:56.8,e:60.2},{m:"9월",i:61.2,e:59.7},
  {m:"10월",i:58.9,e:62.1},{m:"11월",i:63.4,e:61.5},{m:"12월",i:60.7,e:64.3}
];
const palette = ["#173b63","#5c7fa6","#91aac5","#b6c8da","#d8e2ec"];
const fmt = n => new Intl.NumberFormat("ko-KR").format(Math.round(n));
const usd = n => "$" + fmt(n);
let charts = {};

function chartOptions() {
  return {responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{backgroundColor:"#172b43",padding:10,titleFont:{family:"Noto Sans KR"},bodyFont:{family:"Noto Sans KR"}}},scales:{x:{grid:{display:false},ticks:{color:"#94a3b8",font:{size:10}},border:{display:false}},y:{grid:{color:"#edf1f5"},ticks:{color:"#94a3b8",font:{size:10}},border:{display:false}}}};
}
function createCharts() {
  if (!window.Chart) { showToast("차트 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요."); return; }
  Object.values(charts).forEach(c=>c.destroy()); charts={};
  const common=chartOptions();
  charts.trend=new Chart(document.getElementById("trendChart"),{type:"line",data:{labels:monthly.map(x=>x.m),datasets:[{label:"수입",data:monthly.map(x=>x.i),borderColor:"#91aac5",backgroundColor:"#91aac5",borderWidth:2.5,tension:.35,pointRadius:0},{label:"수출",data:monthly.map(x=>x.e),borderColor:"#173b63",backgroundColor:"#173b63",borderWidth:2.5,tension:.35,pointRadius:0}]},options:{...common,scales:{...common.scales,y:{...common.scales.y,beginAtZero:false}}}});
  charts.share=new Chart(document.getElementById("shareChart"),{type:"doughnut",data:{labels:countries.map(x=>x.name),datasets:[{data:countries.map(x=>x.share),backgroundColor:palette,borderWidth:3,borderColor:"#fff",hoverOffset:5}]},options:{responsive:true,maintainAspectRatio:false,cutout:"68%",plugins:{legend:{display:false},tooltip:common.plugins.tooltip}}});
  charts.country=new Chart(document.getElementById("countryChart"),{type:"bar",data:{labels:countries.map(x=>x.name),datasets:[{label:"수입",data:countries.map(x=>x.imports),backgroundColor:"#91aac5",borderRadius:4},{label:"수출",data:countries.map(x=>x.exports),backgroundColor:"#173b63",borderRadius:4}]},options:{...common,scales:{...common.scales,x:{...common.scales.x,grid:{display:false}}}}});
  charts.importCountry=new Chart(document.getElementById("importCountryChart"),{type:"bar",data:{labels:countries.map(x=>x.name),datasets:[{label:"수입액",data:countries.map(x=>x.imports),backgroundColor:"#31577f",borderRadius:4}]},options:common});
  charts.exportCountry=new Chart(document.getElementById("exportCountryChart"),{type:"bar",data:{labels:countries.map(x=>x.name),datasets:[{label:"수출액",data:countries.map(x=>x.exports),backgroundColor:"#173b63",borderRadius:4}]},options:common});
}
function renderRanks(target, key) {
  const sorted=[...products].sort((a,b)=>b[key]-a[key]);
  document.getElementById(target).innerHTML=sorted.map(p=>`<div><div class="rank-item-head"><b>${p.name}</b><span>HS ${p.hs} · $${p[key].toFixed(1)}B</span></div><div class="rank-track"><div class="rank-fill" style="width:${Math.max(3,p[key]/Math.max(...sorted.map(x=>x[key]))*100)}%"></div></div></div>`).join("");
}
function renderTables() {
  document.getElementById("importTable").innerHTML=countries.map(c=>`<tr><td>${c.name}</td><td>${c.code}</td><td>$${c.imports.toFixed(1)}B</td><td>${c.share.toFixed(1)}%</td></tr>`).join("");
  document.getElementById("exportTable").innerHTML=products.map(p=>`<tr><td>${p.hs}</td><td>${p.name}</td><td>$${p.exports.toFixed(1)}B</td><td>$${p.imports.toFixed(1)}B</td></tr>`).join("");
  document.getElementById("countryLegend").innerHTML=countries.map((c,i)=>`<div><i style="background:${palette[i]}"></i>${c.name}<b style="margin-left:auto;color:#536174">${c.share}%</b></div>`).join("");
}
function showToast(message) {
  const el=document.getElementById("toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer=setTimeout(()=>el.classList.remove("show"),2600);
}
const pageContent={
  overview:["대한민국 무역 흐름을 한눈에","국가별·품목별 무역 데이터를 기반으로 시장 흐름과 리스크를 분석합니다."],
  import:["수입 구조와 공급망 리스크 분석","수입 의존도와 공급국 집중도를 확인하고 공급망 리스크를 탐색합니다."],
  export:["수출 성장 시장과 품목 발굴","국가별·품목별 수출 성과를 바탕으로 성장 기회를 분석합니다."],
  "korea-tariff":["한국 수입 관세 및 세수 시뮬레이션","품목별 적용 관세율을 확인하고 관세 변화 시나리오를 계산합니다."],
  "overseas-tariff":["해외 시장의 한국산 제품 관세 비교","해외 수입국의 한국산 제품 기본세율과 FTA 협정세율을 비교합니다."]
};
function setPage(id) {
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===id));
  document.querySelectorAll(".page-section").forEach(s=>s.classList.toggle("active",s.id===`page-${id}`));
  document.getElementById("breadcrumb").textContent=document.querySelector(`.nav-item[data-page="${id}"]`).textContent.trim();
  document.getElementById("pageTitle").textContent=pageContent[id][0];
  document.getElementById("pageDescription").textContent=pageContent[id][1];
  document.getElementById("filterRow").style.display=id==="overview"||id==="import"||id==="export"?"flex":"none";
  if(id==="import") renderRanks("importProductRanks","imports");
  if(id==="overview") renderRanks("productRanks","exports");
  document.getElementById("sidebar").classList.remove("open");
}
function updateTariff() {
  const base=Math.max(0,Number(document.getElementById("taxBase").value)||0);
  const rate=Number(document.getElementById("taxRate").value)||0;
  const amount=base*rate/100;
  document.getElementById("taxRateLabel").textContent=rate.toFixed(1)+"%";
  document.getElementById("taxBaseKpi").textContent=usd(base);
  document.getElementById("taxRateKpi").textContent=rate.toFixed(1)+"%";
  document.getElementById("taxAmountKpi").textContent=usd(amount);
  document.getElementById("taxResult").textContent=usd(amount);
}
function applyFilters() {
  const c=document.getElementById("countryFilter").value;
  const p=document.getElementById("productFilter").value;
  const selected=c==="all"?countries:countries.filter(x=>x.code===c);
  const chosen=p==="all"?products:products.filter(x=>x.hs===p);
  if(charts.country){charts.country.data.labels=selected.map(x=>x.name);charts.country.data.datasets[0].data=selected.map(x=>x.imports);charts.country.data.datasets[1].data=selected.map(x=>x.exports);charts.country.update();}
  if(charts.importCountry){charts.importCountry.data.labels=selected.map(x=>x.name);charts.importCountry.data.datasets[0].data=selected.map(x=>x.imports);charts.importCountry.update();}
  if(charts.exportCountry){charts.exportCountry.data.labels=selected.map(x=>x.name);charts.exportCountry.data.datasets[0].data=selected.map(x=>x.exports);charts.exportCountry.update();}
  const i=selected.reduce((s,x)=>s+x.imports,0), e=selected.reduce((s,x)=>s+x.exports,0);
  if(c!=="all"){document.getElementById("overviewImport").textContent="$"+i.toFixed(1)+"B";document.getElementById("overviewExport").textContent="$"+e.toFixed(1)+"B";document.getElementById("overviewBalance").textContent=(e-i>=0?"+":"-")+"$"+Math.abs(e-i).toFixed(1)+"B";}
  else {document.getElementById("overviewImport").textContent="$684.2B";document.getElementById("overviewExport").textContent="$702.8B";document.getElementById("overviewBalance").textContent="+$18.6B";}
  if(p!=="all"){renderFilteredProduct(chosen);}
  else {renderRanks("productRanks","exports");renderRanks("importProductRanks","imports");}
}
function renderFilteredProduct(items){
  const target=document.getElementById("productRanks");
  target.innerHTML=items.map(p=>`<div><div class="rank-item-head"><b>${p.name}</b><span>HS ${p.hs} · $${p.exports.toFixed(1)}B</span></div><div class="rank-track"><div class="rank-fill" style="width:100%"></div></div></div>`).join("");
}
document.addEventListener("DOMContentLoaded",()=>{
  createCharts();renderTables();renderRanks("productRanks","exports");renderRanks("importProductRanks","imports");
  document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>setPage(btn.dataset.page)));
  document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
  document.getElementById("taxBase").addEventListener("input",updateTariff);
  document.getElementById("taxRate").addEventListener("input",updateTariff);
  document.getElementById("countryFilter").addEventListener("change",applyFilters);
  document.getElementById("productFilter").addEventListener("change",applyFilters);
  
  
  updateTariff();
});

// Local API integration. The local desktop launcher keeps the service key out of browser code.
let liveApiConnected = false;
let liveProductRows = [];
const apiValue = (row, names) => {
  for (const name of names) {
    const value = row[name.toLowerCase()];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return '';
};
const asNumber = value => {
  const n = Number(String(value ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};
function apiPeriod() {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const months = Number(document.getElementById('periodSelect').value || 12);
  const start = new Date(end.getFullYear(), end.getMonth() - months + 1, 1);
  const fmtMonth = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
  return { start: fmtMonth(start), end: fmtMonth(end) };
}
function setApiStatus(connected, label) {
  const dot = document.getElementById('apiStatusDot');
  const text = document.getElementById('apiStatusText');
  dot.classList.toggle('connected', !!connected);
  text.textContent = label || (connected ? 'LIVE API' : 'DEMO DATA');
}
function showLiveMode() {
  const banner = document.getElementById('demoBanner');
  banner.classList.add('live');
  banner.innerHTML = '<b>LIVE DATA</b><span>관세청 OpenAPI에서 조회한 실제 통계입니다. 통계 기준과 업데이트 시점을 확인해 활용하세요.</span>';
  document.getElementById('filterHint').textContent = '※ 국가를 선택하면 해당 국가의 품목별 수출입 상세를 조회합니다.';
}
function showDemoMode() {
  const banner = document.getElementById('demoBanner');
  banner.classList.remove('live');
  banner.innerHTML = '<b>DEMO MODE</b><span>화면 구성 확인을 위한 예시 데이터입니다. 실제 관세청 통계가 아닙니다. API 설정 후 새로고침하면 실제 통계를 조회합니다.</span>';
  document.getElementById('filterHint').textContent = '※ 실제 데이터 조회 시 국가 선택에 따라 품목별 상세 조회가 가능합니다.';
}
async function apiFetch(path, options) {
  const response = await fetch(path, options || {});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `요청 실패 (${response.status})`);
  return data;
}
async function loadLiveData() {
  const refresh = document.getElementById('refreshButton');
  refresh.disabled = true;
  refresh.textContent = '조회 중…';
  try {
    const period = apiPeriod();
    const data = await apiFetch(`/api/trade/nations?start=${period.start}&end=${period.end}`);
    if (!data.items || !data.items.length) throw new Error('선택한 기간에 국가별 데이터가 없습니다. 조회 기간을 바꿔 다시 시도해 주세요.');
    const byCountry = new Map();
    const byMonth = new Map();
    data.items.forEach(row => {
      const code = String(apiValue(row, ['statcd', 'cntycd', 'countrycode', 'country_code'])).trim();
      const name = String(apiValue(row, ['statcdcntnkor1', 'cntynm', 'countryname', 'country_name', 'statkor']) || code).trim();
      const monthRaw = String(apiValue(row, ['year', 'yyyymm', 'yearmonth', 'ym']));
      const digits = monthRaw.replace(/[^0-9]/g, '');
      const month = digits.length >= 6 ? digits.slice(0, 6) : digits.length === 4 ? `${digits}01` : '';
      const imp = asNumber(apiValue(row, ['impdlr', 'importvalue', 'import_value', 'imp_dlr']));
      const exp = asNumber(apiValue(row, ['expdlr', 'exportvalue', 'export_value', 'exp_dlr']));
      if (!code && !name) return;
      const current = byCountry.get(code || name) || { name, code, imports: 0, exports: 0 };
      current.imports += imp; current.exports += exp; byCountry.set(code || name, current);
      if (month) {
        const m = byMonth.get(month) || { imports: 0, exports: 0 };
        m.imports += imp; m.exports += exp; byMonth.set(month, m);
      }
    });
    const countryRows = [...byCountry.values()].filter(x => x.imports || x.exports).sort((a,b) => b.imports + b.exports - a.imports - a.exports);
    if (!countryRows.length) throw new Error('응답은 받았지만 국가·수입·수출 항목을 확인하지 못했습니다. API 응답 항목명을 확인해야 합니다.');
    countries.splice(0, countries.length, ...countryRows);
    const totalImport = countryRows.reduce((s,x)=>s+x.imports,0);
    const totalExport = countryRows.reduce((s,x)=>s+x.exports,0);
    const fmtB = n => `$${(n / 1e9).toFixed(1)}B`;
    document.getElementById('overviewImport').textContent = fmtB(totalImport);
    document.getElementById('overviewExport').textContent = fmtB(totalExport);
    document.getElementById('overviewBalance').textContent = `${totalExport-totalImport >= 0 ? '+' : '-'}${fmtB(Math.abs(totalExport-totalImport))}`;
    document.getElementById('importTotalKpi').textContent = fmtB(totalImport);
    document.getElementById('exportTotalKpi').textContent = fmtB(totalExport);
    const maxImport = [...countryRows].sort((a,b)=>b.imports-a.imports)[0];
    const maxExport = [...countryRows].sort((a,b)=>b.exports-a.exports)[0];
    document.getElementById('importMaxCountry').textContent = maxImport?.name || '—';
    document.getElementById('importMaxShare').textContent = maxImport ? `점유율 ${((maxImport.imports/Math.max(totalImport,1))*100).toFixed(1)}%` : '—';
    document.getElementById('exportMaxCountry').textContent = maxExport?.name || '—';
    const hhi = countryRows.reduce((sum,c)=>sum+Math.pow(c.imports/Math.max(totalImport,1),2),0);
    document.getElementById('importHhi').textContent = hhi.toFixed(3);
    const labels = [...byMonth.keys()].sort();
    const monthLabel = m => `${Number(m.slice(4,6))}월`;
    if (charts.trend) {
      charts.trend.data.labels = labels.map(monthLabel);
      charts.trend.data.datasets[0].data = labels.map(m => byMonth.get(m).imports / 1e9);
      charts.trend.data.datasets[1].data = labels.map(m => byMonth.get(m).exports / 1e9);
      charts.trend.update();
    }
    if (charts.country) {
      charts.country.data.labels = countryRows.slice(0,10).map(x=>x.name);
      charts.country.data.datasets[0].data = countryRows.slice(0,10).map(x=>x.imports/1e9);
      charts.country.data.datasets[1].data = countryRows.slice(0,10).map(x=>x.exports/1e9);
      charts.country.update();
    }
    if (charts.importCountry) {
      charts.importCountry.data.labels = countryRows.slice(0,10).map(x=>x.name);
      charts.importCountry.data.datasets[0].data = countryRows.slice(0,10).map(x=>x.imports/1e9);
      charts.importCountry.update();
    }
    if (charts.exportCountry) {
      charts.exportCountry.data.labels = countryRows.slice(0,10).map(x=>x.name);
      charts.exportCountry.data.datasets[0].data = countryRows.slice(0,10).map(x=>x.exports/1e9);
      charts.exportCountry.update();
    }
    const totalTrade = totalImport + totalExport || 1;
    if (charts.share) {
      charts.share.data.labels = countryRows.slice(0,5).map(x=>x.name);
      charts.share.data.datasets[0].data = countryRows.slice(0,5).map(x=>(x.imports+x.exports)/totalTrade*100);
      charts.share.update();
    }
    document.getElementById('countryLegend').innerHTML = countryRows.slice(0,5).map((c,i)=>`<div><i style="background:${palette[i%palette.length]}"></i>${c.name}<b style="margin-left:auto;color:#536174">${((c.imports+c.exports)/totalTrade*100).toFixed(1)}%</b></div>`).join('');
    document.getElementById('importTable').innerHTML = countryRows.slice(0,30).map(c=>`<tr><td>${c.name}</td><td>${c.code}</td><td>${fmtB(c.imports)}</td><td>${((c.imports/Math.max(totalImport,1))*100).toFixed(1)}%</td></tr>`).join('');
    document.getElementById('exportTable').innerHTML = '<tr><td colspan="4">품목별 상세를 보려면 국가를 선택해 주세요.</td></tr>';
    document.getElementById('exportTopProduct').textContent = '국가 선택 필요';
    const countrySelect = document.getElementById('countryFilter');
    const selectedCode = countrySelect.value;
    countrySelect.innerHTML = '<option value="all">전체 국가</option>' + countryRows.map(c=>`<option value="${c.code}">${c.name}</option>`).join('');
    if (countryRows.some(c=>c.code===selectedCode)) countrySelect.value = selectedCode;
    liveApiConnected = true;
    setApiStatus(true, 'LIVE API'); showLiveMode();
    await loadLiveProducts();
    showToast(`관세청 국가별 통계 ${data.count}건을 조회했습니다.`);
  } catch (error) {
    liveApiConnected = false;
    setApiStatus(false, 'API 오류');
    const banner = document.getElementById('demoBanner');
    banner.classList.remove('live');
    banner.innerHTML = '<b>API ERROR</b><span>실제 데이터 조회에 실패했습니다. API 설정과 연결 상태를 확인해 주세요. 화면에 남아 있는 값은 마지막 조회 결과일 수 있습니다.</span>';
    showToast(error.message);
  } finally {
    refresh.disabled = false;
    refresh.textContent = '↻ 데이터 새로고침';
  }
}
async function loadLiveProducts() {
  const country = document.getElementById('countryFilter').value;
  const target = document.getElementById('productRanks');
  const importTarget = document.getElementById('importProductRanks');
  if (!country || country === 'all') {
    liveProductRows = [];
    document.getElementById('exportTable').innerHTML = '<tr><td colspan="4">품목별 상세를 보려면 국가를 선택해 주세요.</td></tr>';
    target.innerHTML = '<div class="empty-state"><p>품목별 상세를 보려면 먼저 국가를 선택해 주세요.</p></div>';
    importTarget.innerHTML = '<div class="empty-state"><p>국가 선택 후 품목별 수입 데이터를 조회할 수 있습니다.</p></div>';
    return;
  }
  const period = apiPeriod();
  const hs = document.getElementById('productFilter').value;
  const query = new URLSearchParams({start:period.start,end:period.end,country});
  const data = await apiFetch(`/api/trade/items?${query.toString()}`);
  liveProductRows = (data.items || []).map(row=>({
    hs:String(apiValue(row,['hscd','hssgn','hs_cd'])),
    name:String(apiValue(row,['statkor','itemname','productname']) || '품목명 미제공'),
    imports:asNumber(apiValue(row,['impdlr','importvalue','import_value'])),
    exports:asNumber(apiValue(row,['expdlr','exportvalue','export_value']))
  })).filter(x=>x.hs || x.imports || x.exports).sort((a,b)=>b.exports-a.exports);
  const productSelect = document.getElementById('productFilter');
  const previous = productSelect.value;
  productSelect.innerHTML = '<option value="all">전체 품목</option>' + liveProductRows.slice(0,500).map(p=>`<option value="${p.hs}">${p.name} (${p.hs})</option>`).join('');
  if (liveProductRows.some(p=>p.hs===previous)) productSelect.value = previous;
  const visible = liveProductRows.filter(p=>productSelect.value==='all'||p.hs===productSelect.value);
  const draw = (items,key,el) => { const sorted=[...items].sort((a,b)=>b[key]-a[key]).slice(0,10); el.innerHTML=sorted.length?sorted.map(p=>`<div><div class="rank-item-head"><b>${p.name}</b><span>HS ${p.hs} · $${(p[key]/1e9).toFixed(2)}B</span></div><div class="rank-track"><div class="rank-fill" style="width:${Math.max(3,p[key]/Math.max(...sorted.map(x=>x[key]),1)*100)}%"></div></div></div>`).join(''):'<p>조회된 품목 데이터가 없습니다.</p>'; };
  draw(visible,'exports',target); draw(visible,'imports',importTarget);
  document.getElementById('exportTable').innerHTML = visible.slice(0,50).map(p=>`<tr><td>${p.hs}</td><td>${p.name}</td><td>$${(p.exports/1e9).toFixed(2)}B</td><td>$${(p.imports/1e9).toFixed(2)}B</td></tr>`).join('');
  document.getElementById('exportTopProduct').textContent = [...liveProductRows].sort((a,b)=>b.exports-a.exports)[0]?.name || '데이터 없음';
  document.getElementById('filterHint').textContent = `※ ${country} 국가의 품목별 통계 ${data.count}건 · 조회기간 ${period.start}~${period.end}`;
}
async function initLocalApi() {
  try {
    const status = await apiFetch('/api/status');
    if (status.configured) setApiStatus(false, 'API 설정됨');
    else setApiStatus(false, 'API 키 필요');
  } catch (_) { setApiStatus(false, '로컬 연결 확인 필요'); }
  document.getElementById('apiSettingsButton').addEventListener('click', async () => {
    const key = window.prompt('공공데이터포털의 관세청 API 일반 인증키(Decoding)를 입력해 주세요.\n키는 이 컴퓨터의 사용자 AppData 폴더에 저장됩니다.');
    if (!key) return;
    try {
      await apiFetch('/api/config', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({serviceKey:key.trim()})});
      setApiStatus(false, 'API 키 저장됨');
      showToast('인증키를 저장했습니다. 데이터 새로고침을 눌러 연결을 확인해 주세요.');
    } catch (error) { showToast(error.message); }
  });
  document.getElementById('refreshButton').addEventListener('click', loadLiveData);
  document.getElementById('countryFilter').addEventListener('change', () => { if (liveApiConnected) loadLiveData(); });
  document.getElementById('productFilter').addEventListener('change', () => { if (liveApiConnected) loadLiveData(); });
  document.getElementById('periodSelect').addEventListener('change', () => { if (liveApiConnected) loadLiveData(); });
}
document.addEventListener('DOMContentLoaded', initLocalApi);
