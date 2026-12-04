import snapshot from './checklist.snapshot.json' with { type: 'json' };
export { snapshot };
export function compileEvidence(input,context,previous=[]){
  const hold=reason=>({state:"HOLD",reason,authority_effect:"NONE",accepted:false,dispatch:false});
  if(!input||typeof input!=="object"||Array.isArray(input)||!context||typeof context!=="object")return hold("INVALID_INPUT");
  const fields=["gate_id","build_sha","environment","submission_id","status","observation"];
  if(Object.keys(input).length!==fields.length||!fields.every(k=>Object.prototype.hasOwnProperty.call(input,k)&&typeof input[k]==="string"))return hold("INVALID_INPUT");
  if(context.environment!=="synthetic-local"||input.environment!==context.environment)return hold("ENVIRONMENT_NOT_ALLOWED");
  if(!/^[a-f0-9]{40}$/.test(context.build_sha)||input.build_sha!==context.build_sha)return hold("STALE_OR_INVALID_BUILD");
  if(context.snapshot_revision!==snapshot.source_updated_at)return hold("STALE_CHECKLIST");
  const gate=snapshot.gates.find(g=>g.id===input.gate_id);
  if(!gate)return hold("UNKNOWN_GATE");
  if(!/^fixture-[a-z0-9-]{1,48}$/.test(input.submission_id))return hold("INVALID_SUBMISSION_ID");
  const mapping={PASS:["expected-observed","REVIEW"],FAIL:["ordinary-mismatch","BUG"],BLOCKED:["resource-missing","ESCALATE"],UNKNOWN:["not-tested","HOLD"]};
  if(!Object.prototype.hasOwnProperty.call(mapping,input.status)||input.observation!==mapping[input.status][0])return hold("INVALID_OBSERVATION");
  if(!Array.isArray(previous))return hold("INVALID_HISTORY");
  const key=[gate.id,input.build_sha,input.environment,input.submission_id].join(":");
  const packet={key,gate_id:gate.id,requirement:gate.requirement,build_sha:input.build_sha,environment:input.environment,submission_id:input.submission_id,status:input.status,observation:input.observation,kind:mapping[input.status][1],checklist_revision:snapshot.source_updated_at,reviewer:"PENDING",accepted:false,dispatch:false,authority_effect:"NONE"};
  const matches=previous.filter(p=>p&&p.key===key);
  if(matches.length>1)return hold("HISTORY_CONFLICT");
  if(matches.length===1){
    const prior=matches[0];
    const same=Object.keys(packet).length===Object.keys(prior).length&&Object.entries(packet).every(([k,v])=>prior[k]===v);
    return hold(same?"DUPLICATE":"SUBMISSION_CONFLICT");
  }
  if(input.status==="UNKNOWN")return hold("NOT_TESTED");
  if(input.status==="BLOCKED")return {state:"ESCALATION_DRAFT",packet};
  return {state:"REVIEW_DRAFT",packet};
}
