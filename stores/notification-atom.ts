import { atom } from "jotai";
import { NotificationItem } from "@/types/notification";

const initialNotifications: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Portal Theme Updated",
    message: "Prime Wealth Care workspace is online and synchronized.",
    type: "SUCCESS",
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
  },
  {
    id: "notif-2",
    title: "Policy Renewal Due",
    message: "42 policies are approaching their renewal window within 15 days.",
    type: "WARNING",
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    link: "/admin/policy/renew",
  },
  {
    id: "notif-3",
    title: "Pending Claim Review",
    message: "Claim #CLM-4819 has updated medical documentation ready for review.",
    type: "INFO",
    read: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    link: "/claim/pending",
  },
];

export const notificationsAtom = atom<NotificationItem[]>(initialNotifications);

export const unreadNotificationsCountAtom = atom((get) => {
  const list = get(notificationsAtom);
  return list.filter((n) => !n.read).length;
});
