// Fixtures that write into the source tree must not survive a crash
// (Ctrl-C, SIGTERM from the test runner, process.exit in a spec). Registers
// one-shot process handlers that run the fixture cleanup first, then re-raise
// the signal so the process still dies the way it would have.
export function registerCrashCleanup(cleanup) {
	const onExit = () => cleanup();
	const onSignal = (signal) => {
		cleanup();
		// `once` 已注销本处理器，重新投递信号走默认处置。
		process.kill(process.pid, signal);
	};
	process.once("exit", onExit);
	process.once("SIGINT", onSignal);
	process.once("SIGTERM", onSignal);
	return () => {
		process.removeListener("exit", onExit);
		process.removeListener("SIGINT", onSignal);
		process.removeListener("SIGTERM", onSignal);
	};
}
