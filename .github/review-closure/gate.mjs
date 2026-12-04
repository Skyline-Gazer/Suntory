// Deterministic review evidence evaluator; no mutation or network access.
const repository = "Skyline-Gazer/Suntory";
const botPolicy = [
  {
    "name": "CodeRabbit",
    "login": "coderabbitai[bot]",
    "id": 136622811,
    "context": "CodeRabbit",
    "app": 347564
  },
  {
    "name": "Sourcery",
    "login": "sourcery-ai[bot]",
    "id": 58596630,
    "context": "Sourcery review",
    "app": 48477
  },
  {
    "name": "Devin",
    "login": "devin-ai-integration[bot]",
    "id": 158243242,
    "context": "Devin Review",
    "app": null
  }
];
function identity(actor,bot){return actor?.login===bot.login && Number(actor.id)===bot.id;}
function devinPositive(review,pr){
 const exactStart="## ✅ Devin Review: No Issues Found\n\nDevin Review analyzed this PR and found no bugs or issues to report.";
 // Only recognize the exact observed template (including the PR-specific link).
 const exact=exactStart+'\n\n<!-- devin-review-badge-begin -->\n<a href="https://app.devin.ai/review/skyline-gazer/suntory/pull/'+pr+'" target="_blank"><picture><source media="(prefers-color-scheme: dark)" srcset="https://static.devin.ai/assets/gh-devin-review-dark.svg?v=4"><img src="https://static.devin.ai/assets/gh-devin-review-light.svg?v=4" alt="Devin Review"></picture></a>\n<!-- devin-review-badge-end -->\n\n<!-- devin-review-summary -->';
 return review.state==="COMMENTED" && String(review.body??"").trim()===exact;
}
function isPositive(review,bot,pr){
 if(bot.name==="Devin")return devinPositive(review,pr);
 // A formal approval is positive only as to the review submission; unknown
 // standalone comments and historical non-approval bodies are checked separately.
 return review.state==="APPROVED" && !String(review.body??"").trim();
}
export function evaluate(s){
 const blockers=[];
 const add=(code,detail="")=>blockers.push({code,detail});
 const p=s?.pr;
 if(!p || p.repository!==repository || !Number.isSafeInteger(p.number) || p.number<1 ||
 !/^[a-f0-9]{40}$/.test(p.headSha??"") || !/^[a-f0-9]{40}$/.test(p.baseSha??"") ||
 p.state!=="open" || p.draft!==false || !["dev","main"].includes(p.baseRef)){
   add("INVALID_PR_SCOPE");return {verdict:"BLOCKED",blockers};
 }
 const result={repository:p.repository,pr:p.number,headSha:p.headSha,baseSha:p.baseSha,baseRef:p.baseRef,
 context:p.baseRef==="main"?"suntory-release-closure-main":"suntory-review-closure-dev",blockers};
 if(p.baseRef==="main"&&(p.headRef!=="dev"||p.headRepository!==repository))add("MAIN_REQUIRES_SAME_REPO_DEV");
 if(s.complete!==true||s.stable!==true||!["checks","statuses","reviews","threads","issueComments"].every(k=>Array.isArray(s[k]))){
   add("INCOMPLETE_OR_CHANGED_EVIDENCE");return {...result,verdict:"BLOCKED"};
 }
 const allComments=[...s.issueComments,...s.threads.flatMap(t=>Array.isArray(t.comments)?t.comments:[])];
 for(const c of allComments){
  if(!botPolicy.some(b=>identity(c.actor,b)) && /(?:@sourcery-ai\s+(?:resolve|dismiss)\b|@coderabbitai\s+resolve\b)/i.test(String(c.body??""))) add("MASS_RESOLUTION_COMMAND",String(c.id??""));
 }
 for(const t of s.threads){
   if(!t.complete||!Array.isArray(t.comments)||!t.comments.length||t.comments.some(c=>!c.actor)){add("THREAD_EVIDENCE_INCOMPLETE",String(t.id));continue;}
   if(t.resolved!==true)add("UNRESOLVED_THREAD",String(t.id));
   const root=t.comments[0];
   const bot=botPolicy.find(b=>identity(root.actor,b));
   if(bot && (!identity(t.resolvedBy,bot)||t.resolved!==true))add("BOT_THREAD_NOT_BOT_CONFIRMED",String(t.id));
   // Mixed-bot threads cannot be treated as a single bot's acknowledgment.
   if(t.comments.some(c=>botPolicy.some(b=>identity(c.actor,b)&&(!bot||b.id!==bot.id))))
      add("AMBIGUOUS_BOT_THREAD",String(t.id));
 }
 for(const bot of botPolicy){
   const observations=bot.app===null
     ?s.statuses.filter(c=>c.context===bot.context&&identity(c.actor,bot)&&c.sha===p.headSha)
     :s.checks.filter(c=>c.context===bot.context&&c.app===bot.app&&c.sha===p.headSha);
   const latest=observations.slice().sort((a,b)=>Number(b.id)-Number(a.id))[0];
   if(!latest||latest.result!=="success"||(bot.app!==null&&latest.status!=="completed"))add("BOT_CHECK_NOT_SUCCESS",bot.name);
   const reviews=s.reviews.filter(r=>identity(r.actor,bot)).slice().sort((a,b)=>Number(b.id)-Number(a.id));
   const last=reviews[0];
   if(!last||last.sha!==p.headSha||!isPositive(last,bot,p.number))add("BOT_LATEST_REVIEW_NOT_POSITIVE",bot.name);
   // Non-approval review bodies can contain findings outside inline threads.
   // Do not infer that a later green status closes them.
   for(const r of reviews)if(!isPositive(r,bot,p.number)&&String(r.body??"").trim())add("UNCLASSIFIED_REVIEW_BODY",bot.name+":"+r.id);
   // Standalone bot text may contain findings, walkthroughs or skipped notices.
   // No arbitrary keyword matcher or PR-author-provided waiver is trusted.
   for(const c of s.issueComments)if(identity(c.actor,bot))add("UNCLASSIFIED_BOT_COMMENT",bot.name+":"+c.id);
 }
 return {...result,verdict:blockers.length?"BLOCKED":"REVIEW_EVIDENCE_PASS"};
}
export { botPolicy };
