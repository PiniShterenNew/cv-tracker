"use client";

import { useDashboard } from "@/lib/dashboard-context";
import ProfileResult from "@/features/profile-builder/ProfileResult";

export default function ProfileView() {
  const { session, startOver } = useDashboard();
  if (!session) return null;
  return <ProfileResult profile={session.profile} onReset={startOver} />;
}
