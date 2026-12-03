#!/usr/bin/env node
// suntory.checkpoint/v2 fenced checkpoint writer — B2-W0-GM-POC (N7).
// Monotonic fence_epoch + lease_id; stale writers rejected; never force-cleans work.
'use strict';
const fs = require('node:fs');

const STATE = process.env.CKPT_STATE || './checkpoint-state.json';
const leaseId = process.env.LEASE_ID;
const wp = process.env.WP_ID || 'B2-W0-GM-POC';
const event = process.argv[2] || 'manual';
const payload = process.argv[3] ? JSON.parse(process.argv[3]) : {};

const st = fs.existsSync(STATE)
  ? JSON.parse(fs.readFileSync(STATE, 'utf8'))
  : { active_fence_epoch: 1, active_lease_id: leaseId, wp_id: wp, events: [] };

// stale-writer rejection: epoch below active, or wrong lease at active epoch
if (st.fence_epoch_input) { /* unreachable */ }
const epoch = Number(process.env.FENCE_EPOCH || st.active_fence_epoch);
if (epoch < st.active_fence_epoch) {
  console.log(JSON.stringify({ decision: 'REJECTED', reason: 'stale_writer_epoch', input_epoch: epoch, active_fence_epoch: st.active_fence_epoch }));
  process.exit(2);
}
if (epoch === st.active_fence_epoch && st.active_lease_id && leaseId !== st.active_lease_id) {
  console.log(JSON.stringify({ decision: 'REJECTED', reason: 'stale_writer_lease', input_lease: leaseId, active_lease_id: st.active_lease_id }));
  process.exit(2);
}
st.events.push({
  at: new Date().toISOString(),
  event,
  fence_epoch: st.active_fence_epoch,
  lease_id: st.active_lease_id,
  payload,
});
fs.writeFileSync(STATE, JSON.stringify(st, null, 2));
console.log(JSON.stringify({ decision: 'ACCEPTED', fence_epoch: st.active_fence_epoch, lease_id: st.active_lease_id, event, events: st.events.length }));
