'use strict';
/* =====================================================================
   TAMPILAN (Tahap 14): panel pengaturan, mode kilatan, dan (14b–d) pintasan, HP, mode tampilan
   ===================================================================== */
function uiApply(){$('#ui-flash').value=UI.flash;
 $('#ui-rm').textContent=RM.matches&&UI.flash==='full'?'Sistem Anda meminta gerak dikurangi, jadi kilatan latar otomatis menjadi kilatan teks.':''}
function uiToggle(open){const pop=$('#ui-pop'),b=$('#ui-btn');open=open==null?pop.hidden:open;pop.hidden=!open;b.setAttribute('aria-expanded',String(open));b.classList.toggle('on',open);if(open)uiApply()}
$('#ui-btn').addEventListener('click',e=>{e.stopPropagation();uiToggle()});
$('#ui-pop').addEventListener('click',e=>{if(e.target.closest('[data-x]'))uiToggle(false);e.stopPropagation()});
document.addEventListener('click',()=>{if(!$('#ui-pop').hidden)uiToggle(false)});
$('#ui-flash').addEventListener('change',e=>{UI.flash=e.target.value;saveUI();uiApply()});
RM.addEventListener&&RM.addEventListener('change',uiApply);
addEventListener('hashchange',()=>{if(!$('#ui-pop').hidden)uiToggle(false)});/* review: panel tidak boleh menutupi tab lain */
uiApply();
