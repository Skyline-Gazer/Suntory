**Verdict: PASS for the limited activation rehearsal and proposed record.**

- Audited `rehearse.py`, `rehearsal.json` (`88649ffd…`), `restoration.json` (`4306121e…`), `record.md` (`901e024e…`), and `delta.md` (`372f9866…`).
- Tree `9cafc9be2086f29dbee2c34fe5ba2755071ffb72` is exactly candidate tree `1a267026…` plus the inert P15 delta.
- Tree `5602f8cf45e8c180a212fbb0e97a7d283ac5e379` adds only the proposed activation record. The isolated index equals this tree.
- The addendum and record bytes match their Git blobs. Record links resolve, and the candidate, base, audit, proposal, binding, graph, and limitation statements agree with `625063af`.
- The receipt records six rejected byte-mutation controls, inactive missing-record behavior, successful restoration, and rollback to `9cafc9be…`. The receipt logic and actual tree construction are consistent.
- This proves isolated index/tree construction and exact-byte restoration only. It does not prove platform enforcement, a committed activation, integration, or cutover. The candidate remains clean at `9504182b`, and no activation was issued or created.
