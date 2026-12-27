// Session metadata and backend routing must agree on the enabled environment.
export function consolidationEnabled(env:{ENVIRONMENT?:string;CONSOLIDATED_PORTAL?:string}) {
 return ['test','production'].includes(env.ENVIRONMENT||'')&&env.CONSOLIDATED_PORTAL==='enabled';
}
