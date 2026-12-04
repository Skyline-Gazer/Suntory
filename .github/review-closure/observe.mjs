import { readFileSync } from "node:fs";
import { evaluate, botPolicy } from "./gate.mjs";

const repository = "Skyline-Gazer/Suntory";
const root = "https://api.github.com";
const token = process.env.GITHUB_TOKEN;
async function api(path, body) {
  if (!token) throw new Error("GITHUB_TOKEN missing");
  const res = await fetch(root + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20000), redirect: "error"
  });
  if (!res.ok) throw new Error("GitHub API returned " + res.status + " for " + path.split("?")[0]);
  const data = await res.json();
  if (data.errors?.length) throw new Error("GraphQL response contains errors");
  return { data, next: /rel="next"/.test(res.headers.get("link") ?? "") };
}
async function pages(path, field) {
  const out = [];
  for (let page=1; page<=100; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const {data,next} = await api(path + sep + "per_page=100&page=" + page);
    const items = field ? data[field] : data;
    if (!Array.isArray(items)) throw new Error("Incomplete API list");
    out.push(...items);
    if (!next) return out;
  }
  throw new Error("REST pagination limit exceeded");
}
function actor(u) {
  if (!u || !Number.isSafeInteger(Number(u.id)) || typeof u.login !== "string") return null;
  return { login:u.login,id:Number(u.id),type:u.type??null };
}
function graphResolver(u) {
  if (!u) return null;
  const id=Number(u.databaseId);
  const bot=botPolicy.find(b=>b.id===id && (u.login===b.login || u.login===b.login.replace("[bot]","")));
  return bot ? {login:bot.login,id,type:"Bot"} : actor({login:u.login,id});
}
async function threadList(n, inline) {
  const byNode = new Map(inline.map(c=>[c.node_id,c]));
  const seen = new Set();
  const out=[];
  let cursor=null;
  const query = "query($number:Int!,$cursor:String){repository(owner:\"Skyline-Gazer\",name:\"Suntory\"){pullRequest(number:$number){reviewThreads(first:50,after:$cursor){pageInfo{hasNextPage endCursor} nodes{id isResolved isOutdated resolvedBy{login databaseId} comments(first:100){pageInfo{hasNextPage} nodes{id}}}}}}}";
  for (let page=0;page<100;page++) {
    const {data}=await api("/graphql",{query,variables:{number:n,cursor}});
    const conn=data.data?.repository?.pullRequest?.reviewThreads;
    if (!conn || !Array.isArray(conn.nodes) || !conn.pageInfo) throw new Error("Missing thread data");
    for (const t of conn.nodes) {
      if (!t.comments || t.comments.pageInfo?.hasNextPage!==false || !Array.isArray(t.comments.nodes)) throw new Error("Incomplete thread comments");
      const comments=t.comments.nodes.map(c=>{
        const actual=byNode.get(c.id);
        if (!actual || seen.has(c.id)) throw new Error("REST/GraphQL inline comment mismatch");
        seen.add(c.id);
        return {id:actual.id,actor:actor(actual.user),body:actual.body,sha:actual.commit_id};
      });
      if (comments.some(c=>!c.actor)) throw new Error("Missing inline comment actor");
      out.push({id:t.id,resolved:t.isResolved,outdated:t.isOutdated,resolvedBy:graphResolver(t.resolvedBy),complete:true,comments});
    }
    if (!conn.pageInfo.hasNextPage) {
      if(seen.size!==inline.length)throw new Error("Unmapped inline comments");
      return out;
    }
    if (!conn.pageInfo.endCursor || cursor===conn.pageInfo.endCursor) throw new Error("Invalid pagination cursor");
    cursor=conn.pageInfo.endCursor;
  }
  throw new Error("GraphQL pagination limit exceeded");
}
function normalizePR(p) {
  return {repository:p.base?.repo?.full_name,number:p.number,headSha:p.head?.sha,baseSha:p.base?.sha,
    headRef:p.head?.ref,headRepository:p.head?.repo?.full_name,baseRef:p.base?.ref,state:p.state,draft:p.draft};
}
const ordered = a => a.sort((x,y)=>String(x.id).localeCompare(String(y.id),"en"));
async function collect(n) {
  const r="/repos/"+repository;
  const {data:p}=await api(r+"/pulls/"+n);
  const pr=normalizePR(p);
  if(pr.repository!==repository || !/^[a-f0-9]{40}$/.test(pr.headSha??"")) throw new Error("Unexpected PR scope");
  const [rawChecks,rawSuites,rawStatuses,rawReviews,rawIssue,inline]=await Promise.all([
    pages(r+"/commits/"+pr.headSha+"/check-runs?filter=all","check_runs"),
    pages(r+"/commits/"+pr.headSha+"/check-suites","check_suites"),
    pages(r+"/commits/"+pr.headSha+"/statuses"),
    pages(r+"/pulls/"+n+"/reviews"),
    pages(r+"/issues/"+n+"/comments"),
    pages(r+"/pulls/"+n+"/comments")
  ]);
  const threads=await threadList(n,inline);
  const {data:end}=await api(r+"/pulls/"+n);
  if(JSON.stringify(pr)!==JSON.stringify(normalizePR(end)))throw new Error("PR changed during collection");
  if ([...rawStatuses.map(x=>x.creator),...rawReviews.map(x=>x.user),...rawIssue.map(x=>x.user)].some(u=>!actor(u))) throw new Error("Missing API actor");
  return {pr,complete:true,stable:true,
    checks:ordered(rawChecks.filter(c=>botPolicy.some(b=>b.context===c.name)).map(c=>({id:c.id,context:c.name,app:c.app?.id,sha:c.head_sha,result:c.conclusion,status:c.status,suiteId:c.check_suite?.id}))),
    suites:ordered(rawSuites.filter(c=>botPolicy.some(b=>b.app!==null&&b.app===c.app?.id)).map(c=>({id:c.id,app:c.app?.id,sha:c.head_sha,result:c.conclusion,status:c.status}))),
    statuses:ordered(rawStatuses.filter(c=>botPolicy.some(b=>b.context===c.context)).map(c=>({id:c.id,context:c.context,actor:actor(c.creator),sha:pr.headSha,result:c.state}))),
    reviews:ordered(rawReviews.map(c=>({id:c.id,actor:actor(c.user),state:c.state,body:c.body,sha:c.commit_id}))),
    issueComments:ordered(rawIssue.map(c=>({id:c.id,actor:actor(c.user),body:c.body}))),
    threads:ordered(threads)};
}
async function main(){
  const event=process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,"utf8")) : {};
  const n=Number(process.argv[2]??event.pull_request?.number??event.inputs?.pr_number);
  if (!Number.isSafeInteger(n)||n<1)throw new Error("A valid PR number is required");
  const first=await collect(n);
  const second=await collect(n);
  second.stable=JSON.stringify(first)===JSON.stringify(second);
  const result=evaluate(second);
  // Read-only shadow mode. No commit status, check-run or thread mutations.
  // A green observation job only certifies that a report was generated.
  console.log(JSON.stringify({mode:"SHADOW_ONLY",observedAt:new Date().toISOString(),mergeAuthorization:false,...result},null,2));
}
main().catch(error=>{console.error(JSON.stringify({mode:"SHADOW_ONLY",verdict:"BLOCKED",error:String(error.message)}));process.exitCode=1;});
