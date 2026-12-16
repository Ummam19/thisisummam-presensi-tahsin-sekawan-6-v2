import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/attendance.functions-CkIDWdr1.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var loadAttendance_createServerFn_handler = createServerRpc({
	id: "d7d94b3dcf0fe5e34f3d2c3d85b2da9eb834414470686f55de7d802e100da0d8",
	name: "loadAttendance",
	filename: "src/lib/attendance.functions.ts"
}, (opts) => loadAttendance.__executeServer(opts));
var loadAttendance = createServerFn({ method: "POST" }).handler(loadAttendance_createServerFn_handler, async () => {
	const { fetchAttendance } = await import("./attendance-fetch.server-3FTwkk7z.mjs");
	return fetchAttendance();
});
export { loadAttendance_createServerFn_handler };
