const $=id=>document.getElementById(id);let token=null,role=null,data=null,cycleId=null;
const money=n=>'฿'+Number(n||0).toLocaleString('th-TH',{maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cfg=window.DEKDUE_CONFIG||{};const ready=cfg.SUPABASE_URL?.startsWith('https://')&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.startsWith('ใส่_');
async function rpc(name,args={}){if(!ready)throw Error('ยังไม่ได้ตั้งค่า Supabase ใน config.js');let r=await fetch(cfg.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.SUPABASE_ANON_KEY,'Authorization':'Bearer '+cfg.SUPABASE_ANON_KEY},body:JSON.stringify(args)});let j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.message||j.details||j.hint||'เรียก Supabase ไม่สำเร็จ');return j}
function show(id,on){$(id).classList.toggle('hidden',!on)}
function normalizeRole(value){const r=String(value??'').trim().toLowerCase();if(['admin','administrator','ผู้ดูแลระบบ'].includes(r))return 'admin';if(['member','สมาชิก'].includes(r))return 'member';return r}
function isAdmin(){return role==='admin'}
function updateRoleMenu(){const admin=isAdmin();document.querySelectorAll('[data-admin-only]').forEach(el=>{el.classList.toggle('hidden',!admin);el.setAttribute('aria-hidden',String(!admin));if(!admin)el.setAttribute('tabindex','-1');else el.removeAttribute('tabindex')});show('adminTools',admin);const manageHead=$('manageHead');if(manageHead)manageHead.classList.toggle('hidden',!admin)}function notice(id,s){$(id).textContent=s;$(id).style.display='block'}function fail(e,id='msg'){notice(id,e.message||String(e))}
$('password').addEventListener('keydown',e=>{if(e.key==='Enter')$('loginBtn').click()});
$('loginBtn').onclick=async()=>{try{$('loginBtn').disabled=true;$('loginMsg').style.display='none';let x=await rpc('api_login',{p_password:$('password').value,p_admin_name:$('adminName').value||'Admin',p_client_key:'dekdue-web'});if(!x.success)throw Error(x.message||'เข้าสู่ระบบไม่สำเร็จ');token=x.token;role=normalizeRole(x.role);if(!['admin','member'].includes(role))throw Error('ระบบไม่ได้รับประเภทบัญชีจาก Supabase กรุณาตรวจสอบผล api_login');updateRoleMenu();show('login',false);show('app',true);show('logout',true);$('welcome').textContent=isAdmin()?'ยินดีต้อนรับผู้ดูแลระบบ':'ยินดีต้อนรับสมาชิก';show('adminTools',isAdmin());await load()}catch(e){fail(e,'loginMsg')}finally{$('loginBtn').disabled=false}};
async function load(){try{data=await rpc('api_get_dashboard',{p_token:token,p_cycle_id:cycleId});cycleId=data.selected_cycle?.id||null;let s=data.summary||{};$('required').textContent=money(s.total_required);$('collected').textContent=money(s.total_collected);$('paid').textContent=s.paid_count||0;$('unpaid').textContent=s.unpaid_count||0;$('cycleTitle').textContent=data.selected_cycle?.title||'ยังไม่มีรอบปัจจุบัน';$('amount').value=data.selected_cycle?.required_amount??'';$('cycleSelect').innerHTML=(data.cycles||[]).map(c=>`<option value="${c.id}" ${c.id===cycleId?'selected':''}>${esc(c.title)}</option>`).join('');$('deleteCycleSelect').innerHTML='<option value="">เลือกรอบที่ต้องการลบ</option>'+(data.cycles||[]).map(c=>`<option value="${c.id}" ${c.id===cycleId?'selected':''}>${esc(c.title)}</option>`).join('');$('payMember').innerHTML='<option value="">เลือกสมาชิก</option>'+(data.members||[]).map(m=>`<option value="${m.member_id}">${esc(m.name)}</option>`).join('');render()}catch(e){fail(e)}}
function render(){
 let q=$('search').value.trim().toLowerCase();
 $('members').innerHTML=(data.members||[])
  .filter(m=>String(m.name||'').toLowerCase().includes(q))
  .map((m,index)=>`<tr>
   <td>${index+1}</td>
   <td><b>${esc(m.name)}</b></td>
   <td>${money(m.paid_amount)}<div class="muted">จาก ${money(data.selected_cycle?.required_amount)}</div></td>
   <td><span class="pill ${m.is_paid?'ok':''}">${m.is_paid?'ส่งครบแล้ว':'ยังไม่ส่งครบ'}</span></td>
   <td>${m.paid_at?new Date(m.paid_at).toLocaleString('th-TH'):'-'}</td>
   <td>${isAdmin()?`<div class="actions" style="margin:0;gap:6px">
    <button type="button" class="secondary" data-action="choose" data-id="${m.member_id}">เลือก</button>
    <button type="button" class="secondary" data-action="edit" data-id="${m.member_id}" data-name="${esc(m.name)}">แก้ไขชื่อ</button>
    <button type="button" class="danger" data-action="delete" data-id="${m.member_id}" data-name="${esc(m.name)}">ลบชื่อ</button>
   </div>`:'-'}</td>
  </tr>`).join('')||'<tr><td colspan="5">ไม่พบสมาชิก</td></tr>';
}
$('members').onclick=async ev=>{
 const btn=ev.target.closest('button[data-action]');
 if(!btn)return;
 const id=btn.dataset.id, action=btn.dataset.action, name=btn.dataset.name||'';
 if(action==='choose'){
  $('payMember').value=id;
  $('payMember').dispatchEvent(new Event('change',{bubbles:true}));
  $('payMember').focus();
  notice('msg','เลือก '+name+' สำหรับบันทึกการส่งเงินแล้ว');
  $('payMember').scrollIntoView({behavior:'smooth',block:'center'});
  return;
 }
 if(action==='edit'){
  const next=prompt('แก้ไขชื่อสมาชิก:',name);
  if(next===null)return;
  if(!next.trim()){alert('กรุณากรอกชื่อสมาชิก');return;}
  try{
   btn.disabled=true;
   await rpc('api_admin_manage_member',{p_token:token,p_action:'EDIT',p_member_id:id,p_name:next.trim()});
   await load();notice('msg','แก้ไขชื่อสมาชิกเรียบร้อยแล้ว');
  }catch(e){fail(e)}finally{btn.disabled=false}
  return;
 }
 if(action==='delete'){
  if(!confirm(`ยืนยันนำ "${name}" ออกจากรายชื่อปัจจุบัน?\nประวัติการชำระเงินเดิมจะยังคงอยู่`))return;
  try{
   btn.disabled=true;
   await rpc('api_admin_manage_member',{p_token:token,p_action:'DELETE',p_member_id:id,p_name:null});
   await load();notice('msg','นำสมาชิกออกจากรายชื่อปัจจุบันแล้ว (เก็บประวัติเดิมไว้)');
  }catch(e){fail(e)}finally{btn.disabled=false}
 }
};
$('search').oninput=render;$('cycleSelect').onchange=async()=>{cycleId=$('cycleSelect').value;await load()};
$('addMember').onclick=async()=>{try{await rpc('api_admin_manage_member',{p_token:token,p_action:'ADD',p_member_id:null,p_name:$('newMember').value.trim()});$('newMember').value='';await load();notice('msg','เพิ่มสมาชิกแล้ว')}catch(e){fail(e)}};
$('markPaid').onclick=async()=>{try{let id=$('payMember').value;if(!id)throw Error('กรุณาเลือกสมาชิก');let dt=$('paidAt').value?new Date($('paidAt').value).toISOString():new Date().toISOString();await rpc('api_admin_toggle_payment',{p_token:token,p_cycle_id:cycleId,p_member_id:id,p_mark_paid:true,p_paid_at:dt});await load();notice('msg','บันทึกการส่งเงินแล้ว')}catch(e){fail(e)}};
$('markUnpaid').onclick=async()=>{try{let id=$('payMember').value;if(!id)throw Error('กรุณาเลือกสมาชิก');if(!confirm('ยืนยันยกเลิกสถานะส่งเงิน?'))return;await rpc('api_admin_toggle_payment',{p_token:token,p_cycle_id:cycleId,p_member_id:id,p_mark_paid:false,p_paid_at:null});await load();notice('msg','ยกเลิกสถานะแล้ว')}catch(e){fail(e)}};
$('updateAmount').onclick=async()=>{try{await rpc('api_admin_update_cycle_amount',{p_token:token,p_cycle_id:cycleId,p_new_amount:Number($('amount').value)});await load();notice('msg','เปลี่ยนยอดเรียบร้อย')}catch(e){fail(e)}};
$('newCycle').onclick=async()=>{try{let a=Number($('amount').value);if(!confirm('เริ่มรอบใหม่ตามยอดที่กรอกใช่ไหม?'))return;await rpc('api_admin_start_new_cycle',{p_token:token,p_title:$('newCycleTitle').value,p_required_amount:a});$('newCycleTitle').value='';cycleId=null;await load();notice('msg','เริ่มรอบใหม่เรียบร้อย')}catch(e){fail(e)}};
$('deleteCycle').onclick=async()=>{
 const deleteId=$('deleteCycleSelect').value;
 const selected=(data?.cycles||[]).find(c=>c.id===deleteId);
 if(!deleteId||!selected){alert('กรุณาเลือกรอบที่ต้องการลบจากช่องข้างปุ่มลบก่อน');return}
 const ok=confirm(`ยืนยันลบรอบ "${selected.title}" ใช่ไหม?\n\nข้อมูลการชำระเงินของรอบนี้จะถูกลบถาวร และไม่สามารถกู้คืนได้`);
 if(!ok)return;
 try{
  $('deleteCycle').disabled=true;
  await rpc('api_admin_delete_cycle',{p_token:token,p_cycle_id:deleteId});
  cycleId=null;
  await load();
  notice('msg',`ลบรอบ "${selected.title}" เรียบร้อยแล้ว`);
 }catch(e){fail(e)}finally{$('deleteCycle').disabled=false}
};
$('logout').onclick=async()=>{try{if(token)await rpc('api_logout',{p_token:token})}catch{}token=null;role=null;data=null;updateRoleMenu();show('app',false);show('login',true);show('logout',false);$('password').value=''};
$('paidAt').value=(()=>{let d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)})();
if(!ready)notice('loginMsg','ยังไม่ได้ใส่ค่า Supabase กรุณาทำตาม README ก่อนใช้งาน');
