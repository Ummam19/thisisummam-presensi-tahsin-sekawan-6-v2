import { o as __toESM } from "../_runtime.mjs";
import { d as require_jsx_runtime, f as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as AttendanceScreen, n as Route, r as loadAttendance } from "./router-Qesfv5BU.mjs";
import { n as REFRESH_MS } from "./attendance-source-D8SsTm13.mjs";
import { t as attendanceError } from "./attendance-types-k9EKV2iU.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-CPrSJtAB.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Home() {
	const initial = Route.useLoaderData();
	const [snapshot, setSnapshot] = (0, import_react.useState)(initial);
	const [refreshing, setRefreshing] = (0, import_react.useState)(false);
	const [updateError, setUpdateError] = (0, import_react.useState)(null);
	const snapRef = (0, import_react.useRef)(initial);
	const inFlight = (0, import_react.useRef)(false);
	const lastPull = (0, import_react.useRef)(Date.now());
	snapRef.current = snapshot;
	const pull = (0, import_react.useCallback)(async (force) => {
		if (inFlight.current) return;
		if (!force && Date.now() - lastPull.current < 15e3) return;
		inFlight.current = true;
		setRefreshing(true);
		try {
			const next = await loadAttendance();
			lastPull.current = Date.now();
			const prev = snapRef.current;
			if (next.ok) {
				setSnapshot(next);
				setUpdateError(null);
			} else if (prev.ok) setUpdateError(`Data belum berhasil diperbarui. ${next.error}`);
			else {
				setSnapshot(next);
				setUpdateError(null);
			}
		} catch {
			lastPull.current = Date.now();
			if (snapRef.current.ok) setUpdateError("Data belum berhasil diperbarui. Koneksi terputus saat memuat ulang.");
			else setSnapshot(attendanceError("unreachable"));
		} finally {
			inFlight.current = false;
			setRefreshing(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		const id = window.setInterval(() => {
			if (!document.hidden) pull(false);
		}, REFRESH_MS);
		const onVisible = () => {
			if (!document.hidden) pull(false);
		};
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			window.clearInterval(id);
			document.removeEventListener("visibilitychange", onVisible);
		};
	}, [pull]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AttendanceScreen, {
		data: snapshot,
		refreshing,
		updateError,
		onRefresh: () => void pull(true)
	});
}
export { Home as component };
