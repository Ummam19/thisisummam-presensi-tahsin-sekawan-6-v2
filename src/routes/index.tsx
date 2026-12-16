import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AttendanceScreen } from "@/components/attendance-screen";
import { loadAttendance } from "@/lib/attendance.functions";
import { REFRESH_MS } from "@/lib/attendance-source";
import { attendanceError, type AttendanceResponse } from "@/lib/attendance-types";

export const Route = createFileRoute("/")({
  loader: () => loadAttendance(),
  pendingComponent: Pending,
  component: Home,
});

function Pending() {
  return <AttendanceScreen data={null} refreshing={false} updateError={null} onRefresh={() => {}} />;
}

function Home() {
  const initial = Route.useLoaderData();
  const [snapshot, setSnapshot] = useState<AttendanceResponse>(initial);
  const [refreshing, setRefreshing] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const snapRef = useRef(initial);
  const inFlight = useRef(false);
  const lastPull = useRef(Date.now());
  snapRef.current = snapshot;

  const pull = useCallback(async (force: boolean) => {
    if (inFlight.current) return;
    if (!force && Date.now() - lastPull.current < 15_000) return;
    inFlight.current = true;
    setRefreshing(true);
    try {
      const next = await loadAttendance();
      lastPull.current = Date.now();
      const prev = snapRef.current;
      if (next.ok) {
        setSnapshot(next);
        setUpdateError(null);
      } else if (prev.ok) {
        setUpdateError(`Data belum berhasil diperbarui. ${next.error}`);
      } else {
        setSnapshot(next);
        setUpdateError(null);
      }
    } catch {
      lastPull.current = Date.now();
      if (snapRef.current.ok) {
        setUpdateError("Data belum berhasil diperbarui. Koneksi terputus saat memuat ulang.");
      } else {
        setSnapshot(attendanceError("unreachable"));
      }
    } finally {
      inFlight.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) void pull(false);
    }, REFRESH_MS);
    const onVisible = () => {
      if (!document.hidden) void pull(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pull]);

  return (
    <AttendanceScreen
      data={snapshot}
      refreshing={refreshing}
      updateError={updateError}
      onRefresh={() => void pull(true)}
    />
  );
}
