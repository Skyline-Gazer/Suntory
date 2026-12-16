# Independent review — task 5.5

Pre-activation verdict: **PASS** for the cold pair, R8 comparison, negative controls, telemetry thresholds, fingerprint and debt behavior.

Post-activation verdict: **UNPROVEN / NOT CREDITED**.

The cold pair is bound to candidate `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`. Both builds were cold, exited 0, and produced identical XML inventories and bytes. The R8 comparison passed 6/6. Wall-clock drift and doubled-prefix controls failed their intended assertions. The unchanged performance gate remained fail-closed on the recorded 53,256 ms wall time and retained registered debts and telemetry values.

Prospective R8.5 one-build payload assertions, R8.3 demo-prose exclusion, paired qualifying metadata and RC controls require authorized activation or cutover and fresh evidence for that scope. No activation or cutover authority exists. Those predicates are not credited.
