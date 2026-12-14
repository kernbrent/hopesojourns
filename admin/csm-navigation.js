// The original CSM tools share the HS cookie and account controls in test.
(()=>{
 let session;
 async function mount(){try{session||=await fetch('/api/interest/admin/session',{cache:'no-store'}).then(r=>r.ok?r.json():null);if(!session?.user?.consolidated_portal){location.replace('/admin/');return;}window.HSMmtNav?.mount(session.user);
  document.querySelectorAll('[id="sign-out-button"],[data-action="logout"]').forEach(b=>b.onclick=()=>document.querySelector('.mmt-signout')?.click());
  document.querySelectorAll('[id="change-password-button"]').forEach(b=>b.onclick=()=>{location.href='/admin/account/#password';});
 }catch{const status=document.querySelector('[role="status"],#login-message');if(status)status.textContent='Open the shared sign-in page to continue.';}}
 document.addEventListener('DOMContentLoaded',mount);window.addEventListener('shared-session',mount);
 const observer=new MutationObserver(()=>{const sidebar=document.querySelector('.csm-portal-sidebar,.admin-sidebar,#sidebar');if(sidebar&&!sidebar.classList.contains('mmt-sidebar')&&session)window.HSMmtNav?.mount(session.user);});observer.observe(document.documentElement,{childList:true,subtree:true});
})();
