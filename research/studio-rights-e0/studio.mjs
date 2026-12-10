import {assets,grants,model,fixtureNow,placement,handoff} from "./core.mjs";
const $=id=>document.getElementById(id);
const regions={"torso":[112,100,76,125],"left-arm":[191,111,34,137],"right-arm":[75,111,34,137],"left-leg":[153,230,37,160],"right-leg":[110,230,37,160]};
for(const a of assets){const o=document.createElement("option");o.value=a.id;o.textContent=a.label+" (synthetic"+(a.permission==="deny"?"; blocked":"")+")";$("asset").append(o);}
function inputs(){const a=assets.find(a=>a.id===$("asset").value);return {data:{asset_id:a?.id,revision:a?.revision,body_model_version:model,zone:$("zone").value,x:Number($("x").value),y:Number($("y").value),scale:Number($("scale").value),angle:Number($("angle").value)},grant:grants.find(g=>g.asset_id===a?.id)};}
function refresh(){
  for(const key of ["x","y","scale"]) $(key+"out").textContent=Number($(key).value).toFixed(2);
  $("angleout").textContent=$("angle").value+"°";
  $("receipt").textContent="No reference prepared.";
  $("projection").setAttribute("visibility","hidden");
  $("mark").removeAttribute("href");
  $("export").disabled=true;
  if(!$("asset").value){$("status").textContent="Select a synthetic study.";return;}
  try{
    const {data,grant}=inputs(),p=placement(data,grant,fixtureNow);
    const [x,y,w,h]=regions[p.zone];
    $("projection").setAttribute("clip-path","url(#clip-"+p.zone+")");
    $("mark-transform").setAttribute("transform","translate("+(x+p.x*w)+" "+(y+p.y*h)+") rotate("+p.angle+") scale("+p.scale+")");
    $("mark").setAttribute("href","#"+p.asset_id);
    $("projection").setAttribute("visibility","visible");
    $("status").textContent="Synthetic preview permitted for this fixture only.";
    $("export").disabled=false;
  }catch{$("status").textContent="Preview unavailable. Missing, denied or invalid synthetic permission or placement.";}
}
for(const key of ["asset","zone","x","y","scale","angle"]) $(key).addEventListener("input",refresh);
$("export").addEventListener("click",()=>{
  try{const {data,grant}=inputs();$("receipt").textContent=JSON.stringify(handoff(data,grant,fixtureNow),null,2);}
  catch{$("receipt").textContent="Reference unavailable.";refresh();}
});
refresh();
