import namespaces from './namespaces.json';
export function namespacedDatabase(db:D1Database,kind:'migrations'|'ledger-migrations'):D1Database {
 const names=namespaces[kind] as Record<string,string>;
 const rewrite=(sql:string)=>sql.replace(/'(?:''|[^'])*'|\b[a-z_][a-z_0-9]*\b/gi,token=>names[token]||token);
 const unwrap=new WeakMap<object,D1PreparedStatement>();
 return {prepare(sql:string){
  let underlying=db.prepare(rewrite(sql));
  const statement={bind(...values:unknown[]){underlying=underlying.bind(...values);unwrap.set(statement,underlying);return statement;},first:(...args:unknown[])=>(underlying.first as Function)(...args),all:()=>underlying.all(),run:()=>underlying.run(),raw:()=>underlying.raw()};
  unwrap.set(statement,underlying);return statement;
 },batch:(statements:object[])=>db.batch(statements.map(s=>{const statement=unwrap.get(s);if(!statement)throw Error('Foreign statement in namespace batch');return statement;}))} as unknown as D1Database;
}
