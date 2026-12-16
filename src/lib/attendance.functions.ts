import { createServerFn } from "@tanstack/react-start";
import type { AttendanceResponse } from "./attendance-types";

export const loadAttendance = createServerFn({ method: "POST" }).handler(
  async (): Promise<AttendanceResponse> => {
    const { fetchAttendance } = await import("./attendance-fetch.server");
    return fetchAttendance();
  },
);
