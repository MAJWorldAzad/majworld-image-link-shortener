const form = document.getElementById("createForm");
const notice = document.getElementById("notice");
const linksBox = document.getElementById("links");
function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function loadLinks(){
  const r=await fetch("/api/admin/links");
  if(!r.ok){linksBox.textContent="লিংক লোড করা যায়নি।";return;}
  const data=await r.json();
  if(!data.length){linksBox.innerHTML='<p class="muted">এখনো কোনো লিংক তৈরি হয়নি।</p>';return;}
  linksBox.innerHTML=data.map(x=>`<article class="linkrow"><img src="${esc(x.image)}"><div class="linkinfo"><b>${esc(x.title)}</b><small>${esc(x.code)} · ${x.clicks||0} clicks</small><a target="_blank" rel="noopener" href="/${encodeURIComponent(x.code)}">${location.origin}/${esc(x.code)}</a><small>Destination: ${esc(x.destination)}</small></div><button class="delete" data-code="${esc(x.code)}">Delete</button></article>`).join("");
}
form.addEventListener("submit",async e=>{
  e.preventDefault();notice.textContent="তৈরি হচ্ছে...";
  const r=await fetch("/api/admin/links",{method:"POST",body:new FormData(form)});
  const d=await r.json();
  if(!r.ok){notice.textContent=d.error||"সমস্যা হয়েছে";return;}
  notice.innerHTML=`তৈরি হয়েছে: <a href="${esc(d.link)}" target="_blank">${esc(d.link)}</a> <button type="button" id="copy">Copy</button><p>Facebook-এ এই লিংক পোস্ট করো।</p>`;
  document.getElementById("copy").onclick=()=>navigator.clipboard.writeText(d.link);
  form.reset();loadLinks();
});
linksBox.addEventListener("click",async e=>{
  if(e.target.matches(".delete")){if(!confirm("এই লিংকটি মুছে ফেলবে?"))return;await fetch("/api/admin/links/"+encodeURIComponent(e.target.dataset.code),{method:"DELETE"});loadLinks();}
});
document.getElementById("refresh").onclick=loadLinks;
loadLinks();
