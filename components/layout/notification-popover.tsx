"use client";

import React from "react";
import { useAtom } from "jotai";
import { Bell, Check, Info, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { notificationsAtom, unreadNotificationsCountAtom } from "@/stores/notification-atom";
import { formatRelativeTime } from "@/lib/formatters/date";
import { NotificationType } from "@/types/notification";

export function NotificationPopover() {
  const [notifications, setNotifications] = useAtom(notificationsAtom);
  const [unreadCount] = useAtom(unreadNotificationsCountAtom);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case "SUCCESS":
        return <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />;
      case "WARNING":
        return <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />;
      case "ERROR":
        return <XCircle className="h-4 w-4 text-[var(--error)]" />;
      case "INFO":
      default:
        return <Info className="h-4 w-4 text-[var(--info)]" />;
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-2xs hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          aria-label="View notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-bold text-white shadow-xs ring-2 ring-[var(--surface)] animate-in zoom-in">
              {unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 sm:w-96 p-0">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] p-3.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              Notifications
            </span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[var(--teal-light)] text-[var(--teal-dark)] px-2 py-0.5 text-xs font-semibold">
                {unreadCount} new
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Check className="h-3 w-3" />
              Mark all read
            </button>
          )}
        </div>

        {/* List */}
        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-light)]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No notifications at this time
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                onClick={() => markAsRead(item.id)}
                className={`p-3.5 transition-colors cursor-pointer flex gap-3 items-start ${item.read
                  ? "bg-[var(--surface)] opacity-75"
                  : "bg-[var(--surface-secondary)]/50"
                  } hover:bg-[var(--surface-secondary)]`}
              >
                <div className="mt-0.5 shrink-0">{getIcon(item.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </p>
                    <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                    {item.message}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
