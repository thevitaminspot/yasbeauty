"use client";

import Image from "next/image";
import Link from "next/link";
import {
  type ComponentType,
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArchiveIcon,
  ArrowLeftIcon,
  CheckSquareIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FileTextIcon,
  ForwardIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MailIcon,
  type MailIconProps,
  MailOpenIcon,
  MenuIcon,
  MoreVerticalIcon,
  PaperclipIcon,
  PencilIcon,
  RefreshCwIcon,
  ReplyAllIcon,
  ReplyIcon,
  SearchIcon,
  SendIcon,
  SettingsIcon,
  SquareIcon,
  StarIcon,
  Trash2Icon,
  UsersIcon,
  XIcon,
} from "@/components/mail/icons";
import type { MailAttachment } from "@/lib/mail-attachments";
import {
  attachmentDownloadPath,
  MAX_MAIL_ATTACHMENT_BYTES,
  MAX_MAIL_ATTACHMENTS,
  MAX_MAIL_TOTAL_ATTACHMENT_BYTES,
  parseMailAttachments,
} from "@/lib/mail-attachments";
import {
  cleanSnippetPreview,
  splitQuotedReply,
  stripSubjectPrefix,
} from "@/lib/mailboxes";

export type AccessibleMailbox = {
  localPart: string;
  label: string;
  address: string;
};

type FolderKey =
  | "inbox"
  | "unread"
  | "starred"
  | "sent"
  | "drafts"
  | "archive"
  | "all"
  | "trash"
  | "settings";

type MailListItem = {
  id: string;
  mailbox: string;
  direction: "INBOUND" | "OUTBOUND";
  folder: "INBOX" | "SENT" | "DRAFTS" | "ARCHIVE" | "TRASH";
  starred: boolean;
  fromAddress: string;
  toAddresses: string[];
  ccAddresses?: string[];
  bccAddresses?: string[];
  subject: string;
  snippet?: string | null;
  hasAttachments?: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
  threadKey: string;
  participants?: string[];
  messageCount?: number;
  unreadCount?: number;
  latestAt?: string;
};

type MailDetail = MailListItem & {
  textBody: string | null;
  htmlBody: string | null;
  attachments?: MailAttachment[] | null;
};

type ThreadItem = {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  folder: string;
  fromAddress: string;
  toAddresses: string[];
  ccAddresses?: string[];
  subject: string;
  textBody: string | null;
  htmlBody: string | null;
  hasAttachments?: boolean;
  attachments?: MailAttachment[] | null;
  createdAt: string;
  readAt: string | null;
  starred: boolean;
};

type MailSettings = {
  compact: boolean;
  markReadOnOpen: boolean;
  defaultMailbox: string;
};

type PendingFile = {
  id: string;
  file: File;
  name: string;
  bytes: number;
};

const SETTINGS_KEY = "yba-mail-settings";
const MAX_DETAIL_CACHE = 25;

const FOLDERS: Array<{
  key: FolderKey;
  label: string;
  icon: ComponentType<MailIconProps>;
  section: "main" | "more";
}> = [
  { key: "inbox", label: "Inbox", icon: InboxIcon, section: "main" },
  { key: "unread", label: "Unread", icon: MailIcon, section: "main" },
  { key: "starred", label: "Starred", icon: StarIcon, section: "main" },
  { key: "sent", label: "Sent", icon: SendIcon, section: "main" },
  { key: "drafts", label: "Drafts", icon: PencilIcon, section: "main" },
  { key: "archive", label: "Archive", icon: ArchiveIcon, section: "more" },
  { key: "all", label: "All mail", icon: MailOpenIcon, section: "more" },
  { key: "trash", label: "Trash", icon: Trash2Icon, section: "more" },
  { key: "settings", label: "Settings", icon: SettingsIcon, section: "more" },
];

const WHITE_CHEVRON_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23d4d4d8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")";

function folderTitle(folder: FolderKey) {
  return FOLDERS.find((item) => item.key === folder)?.label ?? folder;
}

function loadSettings(fallbackMailbox: string): MailSettings {
  if (typeof window === "undefined") {
    return {
      compact: false,
      markReadOnOpen: true,
      defaultMailbox: fallbackMailbox,
    };
  }
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return {
        compact: false,
        markReadOnOpen: true,
        defaultMailbox: fallbackMailbox,
      };
    }
    const parsed = JSON.parse(raw) as Partial<MailSettings>;
    return {
      compact: Boolean(parsed.compact),
      markReadOnOpen: parsed.markReadOnOpen !== false,
      defaultMailbox: parsed.defaultMailbox || fallbackMailbox,
    };
  } catch {
    return {
      compact: false,
      markReadOnOpen: true,
      defaultMailbox: fallbackMailbox,
    };
  }
}

function formatWhen(value: string) {
  const date = new Date(value);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return new Intl.DateTimeFormat("en-NG", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }
  if (date.getFullYear() === now.getFullYear()) {
    return new Intl.DateTimeFormat("en-NG", {
      month: "short",
      day: "numeric",
    }).format(date);
  }
  return new Intl.DateTimeFormat("en-NG", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatFullWhen(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function displayName(email: string) {
  const local = email.split("@")[0] || email;
  return (
    local
      .replace(/[._+-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim() || email
  );
}

function formatBytes(bytes: number) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function replySubject(subject: string) {
  return subject.toLowerCase().startsWith("re:") ? subject : `Re: ${subject}`;
}

function forwardSubject(subject: string) {
  return /^(fwd|fw):/i.test(subject.trim())
    ? subject
    : `Fwd: ${stripSubjectPrefix(subject)}`;
}

function buildForwardBody(item: {
  fromAddress: string;
  toAddresses: string[];
  createdAt: string;
  subject: string;
  textBody?: string | null;
  snippet?: string | null;
}) {
  const quoted = (item.textBody || item.snippet || "").trim();
  return [
    "",
    "",
    "---------- Forwarded message ---------",
    `From: ${item.fromAddress}`,
    `Date: ${formatFullWhen(item.createdAt)}`,
    `Subject: ${item.subject}`,
    `To: ${item.toAddresses.join(", ")}`,
    "",
    quoted,
  ].join("\n");
}

function initialExpandedIds(items: ThreadItem[]) {
  if (items.length <= 3) return new Set(items.map((item) => item.id));
  const ids = new Set<string>();
  if (items[0]) ids.add(items[0].id);
  for (const item of items.slice(-2)) ids.add(item.id);
  for (const item of items) {
    if (item.direction === "INBOUND" && !item.readAt) ids.add(item.id);
  }
  return ids;
}

function senderLabel(
  item: { direction: string; fromAddress: string },
  mailboxAddr?: string,
) {
  if (
    item.direction === "OUTBOUND" ||
    (mailboxAddr &&
      item.fromAddress.toLowerCase() === mailboxAddr.toLowerCase())
  ) {
    return "You";
  }
  return displayName(item.fromAddress);
}

function selectionKey(message: MailListItem) {
  return message.threadKey || message.id;
}

function AttachmentList({
  items,
  messageId,
}: {
  items: MailAttachment[];
  messageId: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.publicId}
          className="flex items-center gap-3 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5"
        >
          <FileTextIcon className="size-4 shrink-0 text-neutral-600" />
          <div className="min-w-0 flex-1">
            <a
              href={attachmentDownloadPath(messageId, item)}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-sm font-medium text-ink hover:underline"
            >
              {item.filename}
            </a>
            <p className="text-[11px] text-muted">{formatBytes(item.bytes)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PendingFileList({
  items,
  onRemove,
}: {
  items: PendingFile[];
  onRemove: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-3 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2"
        >
          <FileTextIcon className="size-4 shrink-0 text-neutral-600" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-ink">{item.name}</p>
            <p className="text-[11px] text-muted">
              {formatBytes(item.bytes)} · sent via Resend
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="rounded-full p-1 text-muted hover:bg-neutral-200 hover:text-ink"
            aria-label={`Remove ${item.name}`}
          >
            <XIcon className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function MailListSkeleton({
  compact = false,
  stacked = false,
}: {
  compact?: boolean;
  stacked?: boolean;
}) {
  const pad = compact ? "py-2.5" : "py-3.5";
  return (
    <ul aria-busy="true" aria-label="Loading messages">
      {[70, 56, 80, 62, 74, 52, 66].map((width, index) => (
        <li key={index} className="border-b border-line/70">
          {stacked ? (
            <div className={`space-y-2 px-4 ${pad}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="h-3.5 w-32 animate-pulse rounded bg-neutral-200" />
                <div className="h-3 w-10 animate-pulse rounded bg-neutral-100" />
              </div>
              <div
                className="h-3.5 animate-pulse rounded bg-neutral-100"
                style={{ width: `${width}%` }}
              />
            </div>
          ) : (
            <div
              className={`grid grid-cols-[28px_28px_minmax(0,1fr)_auto] items-center gap-2 px-3 ${pad} sm:grid-cols-[28px_28px_172px_minmax(0,1fr)_auto] sm:px-4`}
            >
              <div className="mx-auto size-4 animate-pulse rounded bg-neutral-200" />
              <div className="mx-auto size-4 animate-pulse rounded-full bg-neutral-200" />
              <div
                className="hidden h-3.5 animate-pulse rounded bg-neutral-200 sm:block"
                style={{ width: `${55 + (index % 3) * 12}%` }}
              />
              <div
                className="h-3.5 animate-pulse rounded bg-neutral-100"
                style={{ width: `${width}%` }}
              />
              <div className="h-3 w-10 animate-pulse rounded bg-neutral-100" />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function MailApp({
  initialMailboxes,
  userEmail,
  isAdmin = false,
  domain = "yasbeautyallure.com",
}: {
  initialMailboxes: AccessibleMailbox[];
  userEmail: string;
  isAdmin?: boolean;
  domain?: string;
}) {
  const [mailboxes, setMailboxes] = useState(initialMailboxes);
  const [settings, setSettings] = useState<MailSettings>(() =>
    loadSettings(initialMailboxes[0]?.localPart || ""),
  );
  const [mailbox, setMailbox] = useState(
    () =>
      initialMailboxes.find((box) => box.localPart === settings.defaultMailbox)
        ?.localPart ||
      initialMailboxes[0]?.localPart ||
      "",
  );
  const [folder, setFolder] = useState<FolderKey>("inbox");
  const [messages, setMessages] = useState<MailListItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [counts, setCounts] = useState({ unread: 0, drafts: 0, archive: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedThreadKey, setSelectedThreadKey] = useState<string | null>(
    null,
  );
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<MailDetail | null>(null);
  const [thread, setThread] = useState<ThreadItem[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [htmlIds, setHtmlIds] = useState<Set<string>>(new Set());
  const [quotedIds, setQuotedIds] = useState<Set<string>>(new Set());
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [composeTo, setComposeTo] = useState("");
  const [composeCc, setComposeCc] = useState("");
  const [composeBcc, setComposeBcc] = useState("");
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [composeFiles, setComposeFiles] = useState<PendingFile[]>([]);
  const [replyFiles, setReplyFiles] = useState<PendingFile[]>([]);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [forwardOfId, setForwardOfId] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [menuKey, setMenuKey] = useState<string | null>(null);
  const composeFileRef = useRef<HTMLInputElement>(null);
  const replyFileRef = useRef<HTMLInputElement>(null);

  /** Session LRU cache of opened conversations — re-opening threads costs 0 API calls. */
  const detailCacheRef = useRef<
    Map<string, { detail: MailDetail; thread: ThreadItem[] }>
  >(new Map());

  const activeMailbox = mailbox || mailboxes[0]?.localPart || "";
  const activeBox = mailboxes.find((box) => box.localPart === activeMailbox);
  const reading = Boolean(
    selectedId &&
      detail &&
      detail.folder !== "DRAFTS" &&
      folder !== "settings",
  );
  const useThreads = folder !== "drafts" && folder !== "settings";
  const showingSettings = folder === "settings";

  const replyTarget = useMemo(() => {
    if (!thread.length) return detail;
    return thread[thread.length - 1] || detail;
  }, [thread, detail]);

  const conversationSubject = useMemo(() => {
    if (!thread.length && detail) return stripSubjectPrefix(detail.subject);
    if (!thread.length) return "";
    return stripSubjectPrefix(thread[0]?.subject || detail?.subject || "");
  }, [thread, detail]);

  const conversationOthers = useMemo(() => {
    const myAddr = activeBox?.address?.toLowerCase();
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of thread) {
      const candidates =
        item.direction === "OUTBOUND"
          ? item.toAddresses
          : [item.fromAddress];
      for (const addr of candidates) {
        const lower = addr.toLowerCase();
        if (!lower || lower === myAddr || seen.has(lower)) continue;
        seen.add(lower);
        list.push(addr);
      }
    }
    return list;
  }, [thread, activeBox?.address]);

  const allVisibleKeys = useMemo(() => messages.map(selectionKey), [messages]);
  const allChecked =
    allVisibleKeys.length > 0 &&
    allVisibleKeys.every((key) => checked.has(key));
  const someChecked = checked.size > 0;

  const setCachedDetail = useCallback(
    (id: string, value: { detail: MailDetail; thread: ThreadItem[] }) => {
      const cache = detailCacheRef.current;
      cache.delete(id);
      cache.set(id, value);
      while (cache.size > MAX_DETAIL_CACHE) {
        const oldest = cache.keys().next().value;
        if (oldest === undefined) break;
        cache.delete(oldest);
      }
    },
    [],
  );

  const persistSettings = useCallback((next: MailSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const closeReading = useCallback(() => {
    setSelectedId(null);
    setSelectedThreadKey(null);
    setDetail(null);
    setThread([]);
    setReplyText("");
    setReplyFiles([]);
    setExpandedIds(new Set());
  }, []);

  const fetchMessages = useCallback(
    async (
      nextMailbox: string,
      nextFolder: FolderKey,
      nextSearch = "",
      options?: { cursor?: string; clearCache?: boolean },
    ) => {
      if (!nextMailbox || nextFolder === "settings") {
        setMessages([]);
        setNextCursor(null);
        setLoadingList(false);
        return;
      }
      if (options?.clearCache) detailCacheRef.current.clear();

      try {
        const params = new URLSearchParams({
          mailbox: nextMailbox,
          folder: nextFolder,
        });
        if (nextSearch) params.set("q", nextSearch);
        if (options?.cursor) params.set("cursor", options.cursor);

        const res = await fetch(`/api/mail?${params}`, {
          credentials: "same-origin",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to load mail.");

        if (Array.isArray(data.mailboxes) && data.mailboxes.length > 0) {
          setMailboxes(data.mailboxes);
        }
        const incoming: MailListItem[] = Array.isArray(data.items)
          ? data.items
          : [];
        setMessages((prev) => {
          if (!options?.cursor) return incoming;
          const seen = new Set(prev.map(selectionKey));
          return [
            ...prev,
            ...incoming.filter((item) => !seen.has(selectionKey(item))),
          ];
        });
        setNextCursor(data.nextCursor ?? null);
        setCounts({
          unread: data.counts?.unread || 0,
          drafts: data.counts?.drafts || 0,
          archive: data.counts?.archive || 0,
        });
        if (!options?.cursor) setChecked(new Set());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load mail.");
      } finally {
        setLoadingList(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  const loadMessages = useCallback(
    async (
      nextMailbox: string,
      nextFolder: FolderKey,
      nextSearch = "",
      options?: { cursor?: string; clearCache?: boolean },
    ) => {
      if (options?.cursor) setLoadingMore(true);
      else setLoadingList(true);
      setError(null);
      await fetchMessages(nextMailbox, nextFolder, nextSearch, options);
    },
    [fetchMessages],
  );

  const loadDetail = useCallback(
    async (id: string, markReadOnOpen = true, bypassCache = false) => {
      const cached = !bypassCache ? detailCacheRef.current.get(id) : undefined;
      if (cached) {
        setDetail(cached.detail);
        setThread(cached.thread);
        setSelectedThreadKey(cached.detail.threadKey || null);
        setExpandedIds(initialExpandedIds(cached.thread));
        setHtmlIds(new Set());
        setQuotedIds(new Set());
        return;
      }

      setLoadingDetail(true);
      setError(null);
      try {
        const params = markReadOnOpen ? "" : "?markRead=0";
        const res = await fetch(`/api/mail/${id}${params}`, {
          credentials: "same-origin",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to load message.");
        const nextDetail: MailDetail = data.message;
        const nextThread: ThreadItem[] = data.thread || [];

        setCachedDetail(id, { detail: nextDetail, thread: nextThread });
        setDetail(nextDetail);
        setThread(nextThread);
        setSelectedThreadKey(nextDetail?.threadKey || null);
        setExpandedIds(initialExpandedIds(nextThread));
        setHtmlIds(new Set());
        setQuotedIds(new Set());

        if (markReadOnOpen) {
          let decremented = 0;
          setMessages((prev) =>
            prev.map((item) => {
              if (item.threadKey === nextDetail?.threadKey || item.id === id) {
                decremented +=
                  item.unreadCount ||
                  (!item.readAt && item.direction === "INBOUND" ? 1 : 0);
                return {
                  ...item,
                  readAt: item.readAt || new Date().toISOString(),
                  unreadCount: 0,
                };
              }
              return item;
            }),
          );
          if (decremented > 0) {
            setCounts((prev) => ({
              ...prev,
              unread: Math.max(0, prev.unread - decremented),
            }));
          }
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load message.",
        );
      } finally {
        setLoadingDetail(false);
      }
    },
    [setCachedDetail],
  );

  useEffect(() => {
    if (!activeMailbox || folder === "settings") return;
    let cancelled = false;
    const params = new URLSearchParams({ mailbox: activeMailbox, folder });
    if (search) params.set("q", search);

    fetch(`/api/mail?${params}`, { credentials: "same-origin" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to load mail.");
        if (cancelled) return;
        if (Array.isArray(data.mailboxes) && data.mailboxes.length > 0) {
          setMailboxes(data.mailboxes);
        }
        setMessages(Array.isArray(data.items) ? data.items : []);
        setNextCursor(data.nextCursor ?? null);
        setCounts({
          unread: data.counts?.unread || 0,
          drafts: data.counts?.drafts || 0,
          archive: data.counts?.archive || 0,
        });
        setChecked(new Set());
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load mail.");
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeMailbox, folder, search]);

  useEffect(() => {
    if (!menuKey) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-mail-menu]")) return;
      setMenuKey(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuKey(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuKey]);

  const openThread = useCallback(
    (message: MailListItem) => {
      setSelectedThreadKey(message.threadKey);
      setSelectedId(message.id);
      void loadDetail(message.id, settings.markReadOnOpen);
    },
    [loadDetail, settings.markReadOnOpen],
  );

  const folderBadge = useMemo(
    () =>
      ({
        inbox: counts.unread || undefined,
        unread: counts.unread || undefined,
        drafts: counts.drafts || undefined,
        archive: counts.archive || undefined,
      }) as Partial<Record<FolderKey, number>>,
    [counts],
  );

  function stagePendingFiles(files: FileList | File[], current: PendingFile[]) {
    const list = Array.from(files).filter((file) => file.size > 0);
    if (list.length === 0) return current;

    const remaining = MAX_MAIL_ATTACHMENTS - current.length;
    if (remaining <= 0) {
      setError(`Up to ${MAX_MAIL_ATTACHMENTS} attachments per message.`);
      return current;
    }

    const selected = list.slice(0, remaining);
    let totalBytes = current.reduce((sum, item) => sum + item.bytes, 0);
    for (const file of selected) {
      if (file.size > MAX_MAIL_ATTACHMENT_BYTES) {
        setError(`${file.name} is larger than 3.5MB.`);
        return current;
      }
      totalBytes += file.size;
      if (totalBytes > MAX_MAIL_TOTAL_ATTACHMENT_BYTES) {
        setError("Total attachments must stay under 4MB.");
        return current;
      }
    }

    setError(null);
    const staged: PendingFile[] = selected.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      name: file.name,
      bytes: file.size,
    }));
    return [...current, ...staged].slice(0, MAX_MAIL_ATTACHMENTS);
  }

  function openCompose(options?: {
    to?: string;
    cc?: string;
    bcc?: string;
    subject?: string;
    body?: string;
    draftId?: string;
    replyToId?: string;
    forwardOfId?: string;
  }) {
    setComposeTo(options?.to || "");
    setComposeCc(options?.cc || "");
    setComposeBcc(options?.bcc || "");
    setShowCcBcc(Boolean(options?.cc || options?.bcc));
    setComposeSubject(options?.subject || "");
    setComposeBody(options?.body || "");
    setComposeFiles([]);
    setDraftId(options?.draftId || null);
    setReplyToId(options?.replyToId || null);
    setForwardOfId(options?.forwardOfId || null);
    setComposeOpen(true);
  }

  function openReplyAll(
    item: Pick<
      MailListItem,
      "id" | "direction" | "fromAddress" | "toAddresses" | "ccAddresses" | "subject"
    >,
  ) {
    const self = (activeBox?.address || "").toLowerCase();
    const to =
      item.direction === "INBOUND"
        ? item.fromAddress
        : item.toAddresses[0] || "";
    const others = [
      ...(item.direction === "INBOUND"
        ? item.toAddresses
        : item.toAddresses.slice(1)),
      ...(item.ccAddresses || []),
    ]
      .map((value) => value.toLowerCase())
      .filter((value) => value && value !== self && value !== to.toLowerCase());
    openCompose({
      to,
      cc: [...new Set(others)].join(", "),
      subject: replySubject(item.subject),
      replyToId: item.id,
    });
  }

  function openForward(
    item: Pick<
      MailListItem,
      "id" | "fromAddress" | "toAddresses" | "subject" | "snippet" | "createdAt"
    > & { textBody?: string | null },
  ) {
    openCompose({
      subject: forwardSubject(item.subject),
      body: buildForwardBody(item),
      forwardOfId: item.id,
    });
  }

  async function openDraft(message: MailListItem) {
    try {
      const res = await fetch(`/api/mail/${message.id}?markRead=0`, {
        credentials: "same-origin",
      });
      const data = await res.json();
      const full: MailDetail = res.ok && data?.message ? data.message : message;
      openCompose({
        to: full.toAddresses.join(", "),
        cc: (full.ccAddresses || []).join(", "),
        bcc: (full.bccAddresses || []).join(", "),
        subject: full.subject === "(no subject)" ? "" : full.subject,
        body: full.textBody || full.snippet || "",
        draftId: full.id,
      });
    } catch {
      openCompose({
        to: message.toAddresses.join(", "),
        subject: message.subject === "(no subject)" ? "" : message.subject,
        body: message.snippet || "",
        draftId: message.id,
      });
    }
  }

  async function patchMessage(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/mail/${id}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "Update failed.");
    return data.message as MailDetail;
  }

  async function runBulk(
    action:
      | "archive"
      | "trash"
      | "inbox"
      | "delete"
      | "read"
      | "unread"
      | "star"
      | "unstar",
    targets?: MailListItem[],
  ) {
    const selected =
      targets || messages.filter((message) => checked.has(selectionKey(message)));
    if (selected.length === 0 || !mailbox) return;

    setBulkBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/mail/bulk", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mailbox,
          action,
          ids: selected.map((item) => item.id),
          threadKeys: selected.map((item) => item.threadKey).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Bulk action failed.");

      const affectedKeys = new Set(selected.map(selectionKey));
      for (const item of selected) detailCacheRef.current.delete(item.id);

      const removesFromCurrentView =
        action === "delete" ||
        (action === "trash" && folder !== "trash") ||
        (action === "archive" && folder !== "archive" && folder !== "all") ||
        (action === "inbox" && (folder === "archive" || folder === "trash")) ||
        (action === "read" && folder === "unread") ||
        (action === "unstar" && folder === "starred");

      if (removesFromCurrentView) {
        setMessages((prev) =>
          prev.filter((item) => !affectedKeys.has(selectionKey(item))),
        );
        if (selectedThreadKey && affectedKeys.has(selectedThreadKey))
          closeReading();
      } else {
        setMessages((prev) =>
          prev.map((item) => {
            if (!affectedKeys.has(selectionKey(item))) return item;
            if (action === "read") {
              return {
                ...item,
                readAt: new Date().toISOString(),
                unreadCount: 0,
              };
            }
            if (action === "unread") {
              return {
                ...item,
                readAt: null,
                unreadCount: Math.max(1, item.unreadCount || 1),
              };
            }
            if (action === "star") return { ...item, starred: true };
            if (action === "unstar") return { ...item, starred: false };
            return item;
          }),
        );
      }

      const unreadDelta = selected.reduce((sum, item) => {
        const itemUnread =
          item.unreadCount ??
          (item.folder === "INBOX" &&
          item.direction === "INBOUND" &&
          !item.readAt
            ? 1
            : 0);
        if (
          action === "read" ||
          action === "archive" ||
          action === "trash" ||
          action === "delete"
        ) {
          return sum - itemUnread;
        }
        if (action === "unread" && itemUnread === 0) return sum + 1;
        return sum;
      }, 0);

      setCounts((prev) => ({
        unread: Math.max(0, prev.unread + unreadDelta),
        drafts:
          folder === "drafts" && (action === "trash" || action === "delete")
            ? Math.max(0, prev.drafts - selected.length)
            : prev.drafts,
        archive:
          action === "archive"
            ? prev.archive + selected.length
            : folder === "archive" &&
                (action === "inbox" ||
                  action === "trash" ||
                  action === "delete")
              ? Math.max(0, prev.archive - selected.length)
              : prev.archive,
      }));

      setChecked(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk action failed.");
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleSend(event: FormEvent, asDraft = false) {
    event.preventDefault();
    if (sending || !mailbox) return;
    setSending(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("mailbox", mailbox);
      form.set("to", composeTo);
      form.set("cc", composeCc);
      form.set("bcc", composeBcc);
      form.set("subject", composeSubject);
      form.set("text", composeBody);
      if (asDraft) form.set("draft", "true");
      if (draftId) form.set("draftId", draftId);
      if (replyToId) form.set("replyToId", replyToId);
      if (forwardOfId) form.set("forwardOfId", forwardOfId);
      if (!asDraft) {
        for (const item of composeFiles) form.append("files", item.file);
      }

      const res = await fetch("/api/mail/send", {
        method: "POST",
        credentials: "same-origin",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error || (asDraft ? "Draft failed." : "Send failed."),
        );
      }

      const wasReply = Boolean(replyToId);
      setComposeOpen(false);
      setComposeTo("");
      setComposeCc("");
      setComposeBcc("");
      setShowCcBcc(false);
      setComposeSubject("");
      setComposeBody("");
      setComposeFiles([]);
      setDraftId(null);
      setReplyToId(null);
      setForwardOfId(null);

      if (selectedId) detailCacheRef.current.delete(selectedId);

      if (asDraft) {
        setFolder("drafts");
        await loadMessages(activeMailbox, "drafts", search, {
          clearCache: true,
        });
      } else if (wasReply && selectedThreadKey) {
        await loadMessages(activeMailbox, folder, search, { clearCache: true });
        if (data.message?.id) {
          setSelectedId(data.message.id);
          await loadDetail(data.message.id, settings.markReadOnOpen, true);
        } else if (selectedId) {
          await loadDetail(selectedId, settings.markReadOnOpen, true);
        }
      } else {
        setFolder("sent");
        await loadMessages(activeMailbox, "sent", search, { clearCache: true });
        if (data.message?.id) {
          setSelectedId(data.message.id);
          await loadDetail(data.message.id, settings.markReadOnOpen, true);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed.");
    } finally {
      setSending(false);
    }
  }

  async function handleReply(event: FormEvent) {
    event.preventDefault();
    if (!detail || !mailbox || (!replyText.trim() && replyFiles.length === 0)) {
      return;
    }

    const target = replyTarget || detail;
    const recipient =
      target.direction === "INBOUND"
        ? target.fromAddress
        : target.toAddresses[0] || detail.fromAddress;

    setSending(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("mailbox", mailbox);
      form.set("to", recipient);
      form.set(
        "subject",
        replySubject(conversationSubject || detail.subject),
      );
      form.set("text", replyText.trim());
      form.set("replyToId", target.id);
      for (const item of replyFiles) form.append("files", item.file);

      const res = await fetch("/api/mail/send", {
        method: "POST",
        credentials: "same-origin",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Reply failed.");

      const sentMsg: MailDetail | undefined = data.message;
      setReplyText("");
      setReplyFiles([]);

      if (sentMsg) {
        if (selectedId) detailCacheRef.current.delete(selectedId);
        const appended: ThreadItem = {
          id: sentMsg.id,
          direction: "OUTBOUND",
          folder: "SENT",
          fromAddress: sentMsg.fromAddress,
          toAddresses: sentMsg.toAddresses,
          ccAddresses: sentMsg.ccAddresses,
          subject: sentMsg.subject,
          textBody: sentMsg.textBody,
          htmlBody: sentMsg.htmlBody,
          hasAttachments: sentMsg.hasAttachments,
          attachments: sentMsg.attachments,
          createdAt: sentMsg.createdAt,
          readAt: sentMsg.readAt,
          starred: false,
        };
        setThread((prev) => {
          const next = [...prev, appended];
          setExpandedIds((exp) => new Set([...exp, appended.id]));
          if (detail) setCachedDetail(detail.id, { detail, thread: next });
          return next;
        });
        setMessages((prev) =>
          prev.map((item) =>
            item.threadKey === sentMsg.threadKey
              ? {
                  ...item,
                  snippet: sentMsg.snippet || item.snippet,
                  messageCount: (item.messageCount || 1) + 1,
                  latestAt: sentMsg.createdAt,
                }
              : item,
          ),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reply failed.");
    } finally {
      setSending(false);
    }
  }

  async function toggleStar(message: MailListItem | ThreadItem) {
    const nextStarred = !message.starred;
    setMessages((prev) =>
      prev.map((item) =>
        item.id === message.id || item.threadKey === selectedThreadKey
          ? { ...item, starred: nextStarred }
          : item,
      ),
    );
    setThread((prev) =>
      prev.map((item) =>
        item.id === message.id ? { ...item, starred: nextStarred } : item,
      ),
    );
    if (detail?.id === message.id) {
      setDetail((prev) => (prev ? { ...prev, starred: nextStarred } : prev));
    }

    try {
      await patchMessage(message.id, { starred: nextStarred });
      detailCacheRef.current.delete(message.id);
    } catch (err) {
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id ? { ...item, starred: !nextStarred } : item,
        ),
      );
      setError(err instanceof Error ? err.message : "Could not update star.");
    }
  }

  async function toggleRead(message: MailListItem) {
    const nextRead = !message.readAt;
    try {
      await patchMessage(message.id, { read: nextRead });
      detailCacheRef.current.delete(message.id);
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? {
                ...item,
                readAt: nextRead ? new Date().toISOString() : null,
                unreadCount: nextRead ? 0 : 1,
              }
            : item,
        ),
      );
      if (detail?.id === message.id) {
        setDetail((prev) =>
          prev
            ? { ...prev, readAt: nextRead ? new Date().toISOString() : null }
            : prev,
        );
      }
      setCounts((prev) => ({
        ...prev,
        unread: Math.max(0, prev.unread + (nextRead ? -1 : 1)),
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update read state.",
      );
    }
  }

  async function moveToTrash(message: MailListItem | ThreadItem) {
    try {
      const permanent =
        ("folder" in message && message.folder === "TRASH") ||
        detail?.folder === "TRASH";
      const res = await fetch(
        `/api/mail/${message.id}${permanent ? "?permanent=1" : ""}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Delete failed.");

      detailCacheRef.current.delete(message.id);
      if (thread.length > 1 && selectedId) {
        const remaining = thread.filter((item) => item.id !== message.id);
        if (remaining.length > 0) {
          setThread(remaining);
          return;
        }
      }

      setMessages((prev) =>
        prev.filter(
          (item) =>
            item.id !== message.id && item.threadKey !== selectedThreadKey,
        ),
      );
      closeReading();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  function selectFolder(key: FolderKey) {
    closeReading();
    setChecked(new Set());
    setMenuKey(null);
    if (key !== "settings") setLoadingList(true);
    setFolder(key);
    setNavOpen(false);
  }

  function changeMailbox(nextMailbox: string) {
    closeReading();
    setChecked(new Set());
    setMenuKey(null);
    detailCacheRef.current.clear();
    if (folder !== "settings") setLoadingList(true);
    setMailbox(nextMailbox);
  }

  function toggleChecked(key: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleSelectAll() {
    if (allChecked) setChecked(new Set());
    else setChecked(new Set(allVisibleKeys));
  }

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleHtml(id: string) {
    setHtmlIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleQuoted(id: string) {
    setQuotedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (mailboxes.length === 0) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-paper-2 px-4 text-ink">
        <p className="font-sans text-2xl font-semibold tracking-[-0.02em]">
          No mailbox assigned
        </p>
        <p className="text-center text-sm text-muted">
          No @{domain} mailbox is assigned to {userEmail} yet.
        </p>
        {isAdmin ? (
          <Link
            href="/mail/manage"
            className="rounded-full border border-ink bg-ink px-5 py-2.5 text-xs font-medium text-paper transition hover:bg-neutral-800 active:scale-[0.98]"
          >
            Manage mailboxes
          </Link>
        ) : null}
      </div>
    );
  }

  const rowPad = settings.compact ? "py-2.5" : "py-3.5";

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-paper">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <Link href="/mail" className="flex min-w-0 items-center gap-3">
          <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white">
            <Image
              src="/brand/yba-logo.png"
              alt=""
              width={36}
              height={36}
              className="size-full object-cover"
              quality={100}
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-white">
              Yas Beauty
            </span>
            <span className="mt-0.5 block font-serif text-xs italic text-neutral-400">
              Studio Mail
            </span>
          </span>
        </Link>
        {navOpen ? (
          <button
            type="button"
            onClick={() => setNavOpen(false)}
            aria-label="Close folders"
            className="rounded-full p-1.5 text-neutral-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <XIcon className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="space-y-3 px-4 pb-4">
        <button
          type="button"
          onClick={() => {
            openCompose();
            setNavOpen(false);
          }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold tracking-[-0.01em] text-ink transition hover:bg-neutral-200 active:scale-[0.98]"
        >
          <PencilIcon className="size-3.5" />
          Compose
        </button>

        <div>
          <label className="sr-only" htmlFor="mail-active-box">
            Active mailbox
          </label>
          <select
            id="mail-active-box"
            value={activeMailbox}
            onChange={(e) => changeMailbox(e.target.value)}
            style={{ backgroundImage: WHITE_CHEVRON_BG }}
            className="w-full truncate rounded-xl border border-white/12 bg-white/[0.06] py-2 pl-3 text-[12px] text-neutral-100 outline-none transition hover:border-white/25 focus:border-white/40"
          >
            {mailboxes.map((box) => (
              <option
                key={box.localPart}
                value={box.localPart}
                className="bg-ink text-paper"
              >
                {box.address}
              </option>
            ))}
          </select>
        </div>
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {FOLDERS.filter((item) => item.section === "main").map((item) => {
          const Icon = item.icon;
          const active = folder === item.key;
          const badge = folderBadge[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => selectFolder(item.key)}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition ${
                active
                  ? "bg-white/12 font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]"
                  : "text-neutral-400 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <Icon
                  className={`size-4 shrink-0 ${
                    active ? "text-white" : "text-neutral-500"
                  }`}
                />
                {item.label}
              </span>
              {badge ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                    active
                      ? "bg-white text-ink"
                      : "bg-white/12 text-neutral-200"
                  }`}
                >
                  {badge}
                </span>
              ) : null}
            </button>
          );
        })}

        <div className="pt-4">
          <p className="px-3.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-500">
            More
          </p>
          <div className="space-y-1">
            {FOLDERS.filter((item) => item.section === "more").map((item) => {
              const Icon = item.icon;
              const active = folder === item.key;
              const badge = folderBadge[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectFolder(item.key)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] transition ${
                    active
                      ? "bg-white/12 font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]"
                      : "text-neutral-400 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon
                      className={`size-4 shrink-0 ${
                        active ? "text-white" : "text-neutral-500"
                      }`}
                    />
                    {item.label}
                  </span>
                  {badge ? (
                    <span className="text-xs tabular-nums text-neutral-400">
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {isAdmin ? (
        <div className="mt-auto shrink-0 space-y-2 border-t border-white/10 px-4 py-4">
          <Link
            href="/mail/manage"
            className="flex items-center gap-2.5 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-neutral-300 transition hover:border-white hover:text-white"
          >
            <UsersIcon className="size-3.5 shrink-0" />
            Manage mailboxes
          </Link>
          <Link
            href="/admin"
            className="flex items-center justify-between rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-neutral-300 transition hover:border-white hover:text-white"
          >
            <span className="inline-flex items-center gap-2.5">
              <LayoutDashboardIcon className="size-3.5 shrink-0" />
              Studio Admin
            </span>
            <span aria-hidden>→</span>
          </Link>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-paper-2 text-ink">
      <aside className="hidden w-[16.5rem] shrink-0 border-r border-white/10 lg:block">
        {sidebar}
      </aside>

      {navOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setNavOpen(false)}
            aria-label="Close folders"
          />
          <aside className="relative z-10 w-[min(100%,17.5rem)] shadow-2xl">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-white/95 px-3 py-2.5 backdrop-blur-md sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-ink lg:hidden"
              onClick={() => setNavOpen(true)}
              aria-label="Open folders"
            >
              <MenuIcon className="size-4" />
            </button>
            <div className="hidden min-w-0 items-center gap-2 text-xs text-muted sm:flex">
              <span className="truncate font-medium text-ink">
                {folderTitle(folder)}
              </span>
              <span className="text-neutral-300">/</span>
              <span className="truncate">{activeBox?.address}</span>
            </div>
          </div>

          <form
            className="relative flex-1 sm:max-w-md"
            onSubmit={(event) => {
              event.preventDefault();
              closeReading();
              setChecked(new Set());
              setLoadingList(true);
              setSearch(query.trim());
            }}
          >
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search mail…"
              className="w-full rounded-full border border-line bg-paper-2/70 py-1.5 pl-9 pr-8 text-xs text-ink outline-none transition placeholder:text-neutral-400 focus:border-ink focus:bg-white sm:text-sm"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearch("");
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"
              >
                <XIcon className="size-3.5" />
              </button>
            ) : null}
          </form>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                void loadMessages(mailbox, folder, search, { clearCache: true })
              }
              className="flex size-8 items-center justify-center rounded-full text-neutral-600 transition hover:bg-paper-2 hover:text-ink"
              title="Refresh"
              aria-label="Refresh"
            >
              <RefreshCwIcon
                className={`size-4 ${loadingList ? "animate-spin" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={() => selectFolder("settings")}
              className={`flex size-8 items-center justify-center rounded-full transition ${
                showingSettings
                  ? "bg-ink text-paper"
                  : "text-neutral-600 hover:bg-paper-2 hover:text-ink"
              }`}
              title="Settings"
              aria-label="Settings"
            >
              <SettingsIcon className="size-4" />
            </button>
            <span
              title={userEmail}
              className="ml-0.5 flex size-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-paper uppercase"
            >
              {userEmail[0] || "Y"}
            </span>
          </div>
        </header>

        {error ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-2.5 text-xs text-red-700"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded-full p-1 hover:bg-red-100"
              aria-label="Dismiss error"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        ) : null}

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <section
            className={`min-h-0 min-w-0 overflow-y-auto bg-white ${
              reading
                ? "hidden w-full md:block md:w-[340px] md:shrink-0 md:border-r md:border-line xl:w-[380px]"
                : "w-full"
            }`}
          >
            {!showingSettings ? (
              <div className="sticky top-0 z-10 border-b border-line bg-white/95 backdrop-blur-md">
                <div className="flex items-center justify-between px-3 py-2.5 sm:px-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="flex size-7 items-center justify-center rounded-full text-neutral-500 transition hover:bg-paper-2 hover:text-ink"
                      aria-label={allChecked ? "Deselect all" : "Select all"}
                    >
                      {allChecked ? (
                        <CheckSquareIcon className="size-4 text-ink" />
                      ) : (
                        <SquareIcon className="size-4" />
                      )}
                    </button>
                    <p className="truncate text-xs text-muted">
                      <span className="font-semibold text-ink">
                        {folderTitle(folder)}
                      </span>
                      {counts.unread > 0 &&
                      (folder === "inbox" || folder === "unread")
                        ? ` · ${counts.unread} unread`
                        : messages.length > 0
                          ? ` · ${messages.length}`
                          : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCompose()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-paper lg:hidden"
                  >
                    <PencilIcon className="size-3.5" />
                    Compose
                  </button>
                </div>

                {someChecked ? (
                  <div className="flex flex-wrap items-center gap-1 border-t border-line bg-paper-2/70 px-3 py-1.5">
                    <span className="px-2 text-xs font-medium text-neutral-700">
                      {checked.size} selected
                    </span>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void runBulk("archive")}
                      className="rounded-full p-1.5 text-neutral-600 hover:bg-neutral-200 hover:text-ink disabled:opacity-50"
                      title="Archive"
                    >
                      <ArchiveIcon className="size-4" />
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() =>
                        void runBulk(folder === "trash" ? "delete" : "trash")
                      }
                      className="rounded-full p-1.5 text-neutral-600 hover:bg-neutral-200 hover:text-ink disabled:opacity-50"
                      title={folder === "trash" ? "Delete forever" : "Trash"}
                    >
                      <Trash2Icon className="size-4" />
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void runBulk("read")}
                      className="rounded-full p-1.5 text-neutral-600 hover:bg-neutral-200 hover:text-ink disabled:opacity-50"
                      title="Mark read"
                    >
                      <MailOpenIcon className="size-4" />
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void runBulk("unread")}
                      className="rounded-full p-1.5 text-neutral-600 hover:bg-neutral-200 hover:text-ink disabled:opacity-50"
                      title="Mark unread"
                    >
                      <MailIcon className="size-4" />
                    </button>
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void runBulk("star")}
                      className="rounded-full p-1.5 text-neutral-600 hover:bg-neutral-200 hover:text-ink disabled:opacity-50"
                      title="Star"
                    >
                      <StarIcon className="size-4" />
                    </button>
                    {folder === "archive" || folder === "trash" ? (
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => void runBulk("inbox")}
                        className="rounded-full px-3 py-1 text-xs font-medium text-ink hover:bg-neutral-200 disabled:opacity-50"
                      >
                        Move to inbox
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {showingSettings ? (
              <div className="min-h-full bg-paper-2 px-5 py-8 sm:px-8">
                <div className="mx-auto max-w-2xl space-y-6">
                  <div>
                    <p className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-[11px] font-medium tracking-[0.04em] text-neutral-600">
                      Preferences
                    </p>
                    <h1 className="mt-3 font-sans text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">
                      Mail settings
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                      Saved in this browser for {userEmail}.
                    </p>
                  </div>

                  <div className="space-y-4 rounded-2xl border border-line bg-white p-6">
                    <div>
                      <label className="text-xs font-medium text-neutral-700">
                        Default mailbox
                      </label>
                      <select
                        value={settings.defaultMailbox}
                        onChange={(e) =>
                          persistSettings({
                            ...settings,
                            defaultMailbox: e.target.value,
                          })
                        }
                        className="mt-2 w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink"
                      >
                        {mailboxes.map((box) => (
                          <option key={box.localPart} value={box.localPart}>
                            {box.address} ({box.label})
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-line pt-4">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          Compact message rows
                        </p>
                        <p className="text-xs text-muted">
                          Fit more conversations on screen.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.compact}
                        onChange={(e) =>
                          persistSettings({
                            ...settings,
                            compact: e.target.checked,
                          })
                        }
                        className="size-4 accent-ink"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-line pt-4">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          Mark as read when opened
                        </p>
                        <p className="text-xs text-muted">
                          Clear unread indicators automatically when viewing a
                          thread.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.markReadOnOpen}
                        onChange={(e) =>
                          persistSettings({
                            ...settings,
                            markReadOnOpen: e.target.checked,
                          })
                        }
                        className="size-4 accent-ink"
                      />
                    </label>
                  </div>

                  {isAdmin ? (
                    <div className="rounded-2xl border border-line bg-white p-6">
                      <h2 className="font-sans text-lg font-semibold tracking-[-0.02em] text-ink">
                        Team mailboxes
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        Create @{domain} inboxes or assign them to staff Clerk
                        accounts.
                      </p>
                      <Link
                        href="/mail/manage"
                        className="mt-4 inline-flex rounded-full border border-ink bg-ink px-5 py-2.5 text-xs font-medium text-paper transition hover:bg-neutral-800 active:scale-[0.98]"
                      >
                        Manage mailboxes
                      </Link>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : loadingList ? (
              <MailListSkeleton compact={settings.compact} stacked={reading} />
            ) : messages.length === 0 ? (
              <div className="px-6 py-24 text-center">
                <p className="text-sm font-medium text-ink">
                  No conversations in {folderTitle(folder)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Messages for {activeBox?.address} will appear here.
                </p>
              </div>
            ) : (
              <>
                <ul>
                  {messages.map((message) => {
                    const key = selectionKey(message);
                    const isChecked = checked.has(key);
                    const unread =
                      (message.unreadCount && message.unreadCount > 0) ||
                      (message.folder === "INBOX" &&
                        message.direction === "INBOUND" &&
                        !message.readAt);
                    const count = message.messageCount || 1;
                    const participants =
                      message.participants && message.participants.length > 0
                        ? message.participants
                        : message.folder === "SENT" ||
                            message.folder === "DRAFTS"
                          ? message.toAddresses
                          : [message.fromAddress];
                    const participantLabel = (value: string) =>
                      value === "me" ? "You" : displayName(value);
                    const orderedParticipants = [
                      ...participants.filter((value) => value !== "me"),
                      ...participants.filter((value) => value === "me"),
                    ];
                    const isSentOrDraftView =
                      folder === "sent" || folder === "drafts";
                    const who = isSentOrDraftView
                      ? `To: ${orderedParticipants
                          .filter((value) => value !== "me")
                          .map(participantLabel)
                          .slice(0, 3)
                          .join(", ")}`
                      : orderedParticipants
                          .map(participantLabel)
                          .slice(0, 3)
                          .join(", ");
                    const rawPreview = cleanSnippetPreview(message.snippet);
                    const preview =
                      rawPreview &&
                      message.direction === "OUTBOUND" &&
                      !isSentOrDraftView
                        ? `You: ${rawPreview}`
                        : rawPreview;
                    const active =
                      selectedThreadKey === message.threadKey ||
                      selectedId === message.id;
                    const menuOpen = menuKey === key;

                    const rowSurface = active
                      ? "bg-paper-2 shadow-[inset_3px_0_0_#0a0a0a]"
                      : isChecked
                        ? "bg-paper-2/80"
                        : unread
                          ? "bg-paper-2/40 shadow-[inset_3px_0_0_#0a0a0a]"
                          : "hover:bg-paper-2/50";

                    const actionMenu = menuOpen ? (
                      <div
                        data-mail-menu
                        className="absolute right-0 top-8 z-30 w-44 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink hover:bg-paper-2"
                          onClick={() => {
                            setMenuKey(null);
                            void runBulk(unread ? "read" : "unread", [message]);
                          }}
                        >
                          {unread ? (
                            <MailOpenIcon className="size-3.5 text-muted" />
                          ) : (
                            <MailIcon className="size-3.5 text-muted" />
                          )}
                          {unread ? "Mark read" : "Mark unread"}
                        </button>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink hover:bg-paper-2"
                          onClick={() => {
                            setMenuKey(null);
                            void toggleStar(message);
                          }}
                        >
                          <StarIcon className="size-3.5 text-muted" />
                          {message.starred ? "Unstar" : "Star"}
                        </button>
                        {message.folder === "ARCHIVE" ||
                        message.folder === "TRASH" ? (
                          <button
                            type="button"
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink hover:bg-paper-2"
                            onClick={() => {
                              setMenuKey(null);
                              void runBulk("inbox", [message]);
                            }}
                          >
                            <InboxIcon className="size-3.5 text-muted" />
                            Move to inbox
                          </button>
                        ) : message.folder !== "DRAFTS" ? (
                          <button
                            type="button"
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink hover:bg-paper-2"
                            onClick={() => {
                              setMenuKey(null);
                              void runBulk("archive", [message]);
                            }}
                          >
                            <ArchiveIcon className="size-3.5 text-muted" />
                            Archive
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-red-700 hover:bg-red-50"
                          onClick={() => {
                            setMenuKey(null);
                            void runBulk(
                              folder === "trash" ? "delete" : "trash",
                              [message],
                            );
                          }}
                        >
                          <Trash2Icon className="size-3.5" />
                          {folder === "trash" ? "Delete forever" : "Trash"}
                        </button>
                      </div>
                    ) : null;

                    return (
                      <li key={key} className="group relative border-b border-line/70">
                        {reading ? (
                          <div
                            className={`flex cursor-pointer items-start gap-2 px-3 ${rowPad} transition ${rowSurface}`}
                            onClick={() => {
                              setMenuKey(null);
                              if (message.folder === "DRAFTS") {
                                void openDraft(message);
                              } else {
                                openThread(message);
                              }
                            }}
                          >
                            <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
                              <button
                                type="button"
                                className="flex size-6 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-200 hover:text-ink"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleChecked(key);
                                }}
                                aria-label={isChecked ? "Deselect" : "Select"}
                              >
                                {isChecked ? (
                                  <CheckSquareIcon className="size-3.5 text-ink" />
                                ) : (
                                  <SquareIcon className="size-3.5 opacity-60 group-hover:opacity-100" />
                                )}
                              </button>
                              <button
                                type="button"
                                className="flex size-6 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-200"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void toggleStar(message);
                                }}
                                aria-label={message.starred ? "Unstar" : "Star"}
                              >
                                <StarIcon
                                  className={`size-3.5 ${
                                    message.starred
                                      ? "fill-amber-500 text-amber-500"
                                      : "group-hover:text-neutral-700"
                                  }`}
                                />
                              </button>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p
                                  className={`truncate text-[13px] ${
                                    unread
                                      ? "font-semibold text-ink"
                                      : "font-medium text-neutral-800"
                                  }`}
                                >
                                  {who || "(no recipient)"}
                                  {useThreads && count > 1 ? (
                                    <span className="ml-1.5 text-[11px] font-medium text-muted">
                                      {count}
                                    </span>
                                  ) : null}
                                </p>
                                <div className="relative flex shrink-0 items-center gap-1">
                                  {message.hasAttachments ? (
                                    <PaperclipIcon
                                      className="size-3 text-muted"
                                      aria-label="Has attachments"
                                    />
                                  ) : null}
                                  <span
                                    className={`text-[11px] tabular-nums ${
                                      unread
                                        ? "font-semibold text-ink"
                                        : "text-muted"
                                    } ${menuOpen ? "hidden" : "group-hover:hidden"}`}
                                  >
                                    {formatWhen(
                                      message.latestAt ||
                                        message.updatedAt ||
                                        message.createdAt,
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    data-mail-menu
                                    className={`flex size-6 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-200 hover:text-ink ${
                                      menuOpen
                                        ? "bg-neutral-200 text-ink"
                                        : "hidden group-hover:flex"
                                    }`}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setMenuKey((prev) =>
                                        prev === key ? null : key,
                                      );
                                    }}
                                    aria-label="Message options"
                                    aria-expanded={menuOpen}
                                  >
                                    <MoreVerticalIcon className="size-3.5" />
                                  </button>
                                  {actionMenu}
                                </div>
                              </div>
                              <p
                                className={`mt-0.5 truncate text-[13px] ${
                                  unread
                                    ? "font-semibold text-ink"
                                    : "font-medium text-neutral-700"
                                }`}
                              >
                                {message.subject || "(no subject)"}
                              </p>
                              {preview ? (
                                <p className="mt-0.5 truncate text-xs text-muted">
                                  {preview}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`grid cursor-pointer grid-cols-[28px_28px_minmax(0,1fr)_auto] items-center gap-1 px-2 ${rowPad} transition sm:grid-cols-[28px_28px_172px_minmax(0,1fr)_auto] sm:gap-2.5 sm:px-4 ${rowSurface}`}
                            onClick={() => {
                              setMenuKey(null);
                              if (message.folder === "DRAFTS") {
                                void openDraft(message);
                              } else {
                                openThread(message);
                              }
                            }}
                          >
                            <button
                              type="button"
                              className="flex size-7 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-200 hover:text-ink"
                              onClick={(event) => {
                                event.stopPropagation();
                                toggleChecked(key);
                              }}
                              aria-label={isChecked ? "Deselect" : "Select"}
                            >
                              {isChecked ? (
                                <CheckSquareIcon className="size-4 text-ink" />
                              ) : (
                                <SquareIcon className="size-4 opacity-60 group-hover:opacity-100" />
                              )}
                            </button>

                            <button
                              type="button"
                              className="flex size-7 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-200"
                              onClick={(event) => {
                                event.stopPropagation();
                                void toggleStar(message);
                              }}
                              aria-label={message.starred ? "Unstar" : "Star"}
                            >
                              <StarIcon
                                className={`size-4 ${
                                  message.starred
                                    ? "fill-amber-500 text-amber-500"
                                    : "group-hover:text-neutral-700"
                                }`}
                              />
                            </button>

                            <p
                              className={`hidden truncate text-sm sm:block ${
                                unread
                                  ? "font-semibold text-ink"
                                  : "text-neutral-700"
                              }`}
                            >
                              {who || "(no recipient)"}
                              {useThreads && count > 1 ? (
                                <span className="ml-1.5 text-xs font-medium text-muted">
                                  {count}
                                </span>
                              ) : null}
                            </p>

                            <div className="min-w-0">
                              <p className="truncate text-sm sm:hidden">
                                <span
                                  className={
                                    unread
                                      ? "font-semibold text-ink"
                                      : "font-medium text-neutral-800"
                                  }
                                >
                                  {who || "(no recipient)"}
                                </span>
                                {useThreads && count > 1 ? (
                                  <span className="ml-1 text-xs text-muted">
                                    {count}
                                  </span>
                                ) : null}
                              </p>
                              <p className="truncate text-sm">
                                <span
                                  className={
                                    unread
                                      ? "font-semibold text-ink"
                                      : "font-medium text-neutral-800"
                                  }
                                >
                                  {message.subject || "(no subject)"}
                                </span>
                                {preview ? (
                                  <span className="text-muted">
                                    {" — "}
                                    {preview}
                                  </span>
                                ) : null}
                              </p>
                            </div>

                            <div className="relative flex shrink-0 items-center gap-1 pl-1">
                              {message.hasAttachments ? (
                                <PaperclipIcon
                                  className="size-3.5 text-muted"
                                  aria-label="Has attachments"
                                />
                              ) : null}
                              <span
                                className={`min-w-[3.25rem] text-right text-[11px] tabular-nums ${
                                  unread
                                    ? "font-semibold text-ink"
                                    : "text-muted"
                                } ${menuOpen ? "hidden sm:inline" : "group-hover:hidden"}`}
                              >
                                {formatWhen(
                                  message.latestAt ||
                                    message.updatedAt ||
                                    message.createdAt,
                                )}
                              </span>
                              <button
                                type="button"
                                data-mail-menu
                                className={`flex size-7 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-200 hover:text-ink ${
                                  menuOpen
                                    ? "bg-neutral-200 text-ink"
                                    : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                }`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setMenuKey((prev) =>
                                    prev === key ? null : key,
                                  );
                                }}
                                aria-label="Message options"
                                aria-expanded={menuOpen}
                              >
                                <MoreVerticalIcon className="size-4" />
                              </button>
                              {actionMenu}
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {nextCursor ? (
                  <div className="flex justify-center py-5">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() =>
                        void loadMessages(mailbox, folder, search, {
                          cursor: nextCursor,
                        })
                      }
                      className="rounded-full border border-line-strong bg-white px-5 py-2 text-xs font-medium text-neutral-700 transition hover:border-ink hover:text-ink disabled:opacity-50"
                    >
                      {loadingMore ? "Loading…" : "Load older messages"}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </section>

          {reading ? (
            <section className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-paper-2">
              {loadingDetail && !detail ? (
                <div className="px-6 py-10 text-sm text-muted">
                  Loading conversation…
                </div>
              ) : (
                <>
                  <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-white/95 px-4 py-2 backdrop-blur-md sm:px-6">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={closeReading}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-paper-2 md:hidden"
                      >
                        <ArrowLeftIcon className="size-4" />
                        Back
                      </button>
                      {detail ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void runBulk("archive", [detail])}
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-paper-2 hover:text-ink"
                            title="Archive"
                          >
                            <ArchiveIcon className="size-3.5" />
                            <span className="hidden sm:inline">Archive</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void runBulk(
                                detail.folder === "TRASH" ? "delete" : "trash",
                                [detail],
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-paper-2 hover:text-ink"
                            title={
                              detail.folder === "TRASH"
                                ? "Delete forever"
                                : "Trash"
                            }
                          >
                            <Trash2Icon className="size-3.5" />
                            <span className="hidden sm:inline">
                              {detail.folder === "TRASH" ? "Delete" : "Trash"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleRead(detail)}
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-paper-2 hover:text-ink"
                            title={detail.readAt ? "Mark unread" : "Mark read"}
                          >
                            {detail.readAt ? (
                              <MailIcon className="size-3.5" />
                            ) : (
                              <MailOpenIcon className="size-3.5" />
                            )}
                            <span className="hidden sm:inline">
                              {detail.readAt ? "Unread" : "Read"}
                            </span>
                          </button>
                        </>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={closeReading}
                      className="hidden rounded-full p-1.5 text-neutral-500 transition hover:bg-paper-2 hover:text-ink md:inline-flex"
                      aria-label="Close conversation"
                    >
                      <XIcon className="size-4" />
                    </button>
                  </div>

                  <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-7">
                    <div className="mb-5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-sans text-xl font-semibold tracking-[-0.025em] text-ink sm:text-2xl">
                          {conversationSubject || "(no subject)"}
                        </h2>
                        {thread.length > 1 ? (
                          <span className="rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                            {thread.length} messages
                          </span>
                        ) : null}
                      </div>
                      {conversationOthers.length > 0 ? (
                        <p className="mt-1 text-xs text-muted">
                          Between{" "}
                          <span className="font-medium text-ink">
                            You ({activeBox?.address})
                          </span>{" "}
                          and{" "}
                          <span className="font-medium text-ink">
                            {conversationOthers.join(", ")}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-3">
                      {thread.map((item, index) => {
                        const expanded = expandedIds.has(item.id);
                        const showHtml = htmlIds.has(item.id);
                        const showQuoted = quotedIds.has(item.id);
                        const isLast = index === thread.length - 1;
                        const isMine = item.direction === "OUTBOUND";
                        const who = senderLabel(item, activeBox?.address);
                        const { body: bodyText, quoted: quotedText } =
                          splitQuotedReply(item.textBody || "");
                        const avatarLetter = (
                          isMine ? "Y" : item.fromAddress[0] || "?"
                        ).toUpperCase();

                        if (!expanded) {
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleExpanded(item.id)}
                              className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition hover:border-line-strong ${
                                isMine
                                  ? "border-line-strong border-l-[3px] border-l-ink bg-paper-2/70"
                                  : "border-line bg-white"
                              }`}
                            >
                              <div
                                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                  isMine
                                    ? "bg-ink text-paper"
                                    : "bg-paper-3 text-ink"
                                }`}
                              >
                                {avatarLetter}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <p className="truncate text-sm font-medium text-ink">
                                      {who}
                                    </p>
                                    <span
                                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                        isMine
                                          ? "bg-ink text-paper"
                                          : "border border-line bg-paper-2 text-neutral-700"
                                      }`}
                                    >
                                      {isMine ? "Sent" : "Received"}
                                    </span>
                                  </div>
                                  <span className="shrink-0 text-[11px] tabular-nums text-muted">
                                    {formatWhen(item.createdAt)}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs text-muted">
                                  {bodyText
                                    .replace(/\s+/g, " ")
                                    .slice(0, 100) || "(no preview)"}
                                </p>
                              </div>
                              <ChevronDownIcon className="size-4 shrink-0 text-muted" />
                            </button>
                          );
                        }

                        const parsedAttachments = parseMailAttachments(
                          item.attachments,
                        );

                        return (
                          <article
                            key={item.id}
                            className={`rounded-2xl border px-5 py-5 sm:px-6 sm:py-6 ${
                              isMine
                                ? "border-line-strong border-l-[3px] border-l-ink bg-paper-2/70"
                                : "border-line bg-white"
                            }`}
                          >
                            <div className="flex items-start gap-3.5">
                              <div
                                className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                  isMine
                                    ? "bg-ink text-paper"
                                    : "bg-paper-3 text-ink"
                                }`}
                              >
                                {avatarLetter}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="text-sm font-semibold text-ink">
                                        {who}
                                      </p>
                                      <span
                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                          isMine
                                            ? "bg-ink text-paper"
                                            : "border border-line bg-paper-2 text-neutral-700"
                                        }`}
                                      >
                                        {isMine ? "Sent" : "Received"}
                                      </span>
                                      <span className="truncate text-xs text-muted">
                                        &lt;{item.fromAddress}&gt;
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-xs text-muted">
                                      <span className="font-medium text-neutral-600">
                                        To:
                                      </span>{" "}
                                      {isMine
                                        ? item.toAddresses.join(", ") ||
                                          "(none)"
                                        : `You (${
                                            activeBox?.address ||
                                            item.toAddresses.join(", ")
                                          })`}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {item.htmlBody ? (
                                      <button
                                        type="button"
                                        onClick={() => toggleHtml(item.id)}
                                        className="mr-1 rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-neutral-600 transition hover:border-line-strong hover:text-ink"
                                      >
                                        {showHtml ? "Plain text" : "HTML"}
                                      </button>
                                    ) : null}
                                    <span className="pr-1 text-xs tabular-nums text-muted">
                                      {formatFullWhen(item.createdAt)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => void toggleStar(item)}
                                      className="rounded-full p-1.5 text-neutral-400 hover:bg-paper-2"
                                      aria-label={
                                        item.starred ? "Unstar" : "Star"
                                      }
                                    >
                                      <StarIcon
                                        className={`size-3.5 ${
                                          item.starred
                                            ? "fill-amber-500 text-amber-500"
                                            : ""
                                        }`}
                                      />
                                    </button>
                                    {!isLast ? (
                                      <button
                                        type="button"
                                        onClick={() => toggleExpanded(item.id)}
                                        className="rounded-full p-1.5 text-neutral-400 hover:bg-paper-2"
                                        aria-label="Collapse"
                                      >
                                        <ChevronUpIcon className="size-3.5" />
                                      </button>
                                    ) : null}
                                  </div>
                                </div>

                                <div className="mt-4">
                                  {showHtml && item.htmlBody ? (
                                    <iframe
                                      title={`Email HTML ${item.id}`}
                                      sandbox=""
                                      srcDoc={item.htmlBody}
                                      className="min-h-[260px] w-full rounded-xl border border-line bg-white"
                                    />
                                  ) : (
                                    <>
                                      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-neutral-800">
                                        {bodyText || "(empty body)"}
                                      </pre>
                                      {quotedText ? (
                                        <div className="mt-3">
                                          <button
                                            type="button"
                                            onClick={() => toggleQuoted(item.id)}
                                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-neutral-500 transition hover:border-line-strong hover:text-ink"
                                            aria-expanded={showQuoted}
                                          >
                                            {showQuoted
                                              ? "Hide quoted reply"
                                              : "••• Quoted reply"}
                                          </button>
                                          {showQuoted ? (
                                            <pre className="mt-2 whitespace-pre-wrap border-l-2 border-line-strong pl-3 font-sans text-xs leading-relaxed text-muted">
                                              {quotedText}
                                            </pre>
                                          ) : null}
                                        </div>
                                      ) : null}
                                    </>
                                  )}

                                  {parsedAttachments.length > 0 ? (
                                    <div className="mt-4">
                                      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted">
                                        <PaperclipIcon className="size-3.5" />
                                        Attachments
                                      </p>
                                      <AttachmentList
                                        messageId={item.id}
                                        items={parsedAttachments}
                                      />
                                    </div>
                                  ) : null}
                                </div>

                                {isLast ? (
                                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const to =
                                          item.direction === "INBOUND"
                                            ? item.fromAddress
                                            : item.toAddresses[0] || "";
                                        openCompose({
                                          to,
                                          subject: replySubject(item.subject),
                                          replyToId: item.id,
                                        });
                                      }}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 py-1.5 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98]"
                                    >
                                      <ReplyIcon className="size-3.5" />
                                      Reply
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openReplyAll(item)}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 py-1.5 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98]"
                                    >
                                      <ReplyAllIcon className="size-3.5" />
                                      Reply all
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openForward(item)}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 py-1.5 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98]"
                                    >
                                      <ForwardIcon className="size-3.5" />
                                      Forward
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void moveToTrash(item)}
                                      className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-red-700 transition hover:border-red-300 hover:bg-red-50 active:scale-[0.98]"
                                    >
                                      <Trash2Icon className="size-3.5" />
                                      {detail?.folder === "TRASH"
                                        ? "Delete"
                                        : "Trash"}
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {detail ? (
                      <form
                        onSubmit={handleReply}
                        className="mt-4 rounded-2xl border border-line bg-white p-5 sm:p-6"
                      >
                        <p className="mb-2.5 text-xs text-muted">
                          Reply as{" "}
                          <strong className="font-medium text-ink">
                            {activeBox?.address}
                          </strong>
                        </p>
                        <textarea
                          rows={4}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write your reply…"
                          className="w-full resize-y rounded-xl border border-line-strong bg-white px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/5"
                        />
                        {replyFiles.length > 0 ? (
                          <div className="mt-3">
                            <PendingFileList
                              items={replyFiles}
                              onRemove={(id) =>
                                setReplyFiles((prev) =>
                                  prev.filter((item) => item.id !== id),
                                )
                              }
                            />
                          </div>
                        ) : null}
                        <input
                          ref={replyFileRef}
                          type="file"
                          multiple
                          className="hidden"
                          onChange={(event) => {
                            const files = event.target.files;
                            if (!files?.length) return;
                            setReplyFiles((prev) =>
                              stagePendingFiles(files, prev),
                            );
                            event.target.value = "";
                          }}
                        />
                        <div className="mt-3.5 flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            disabled={
                              sending ||
                              (!replyText.trim() && replyFiles.length === 0)
                            }
                            className="inline-flex items-center justify-center rounded-full border border-ink bg-ink px-5 py-2 text-xs font-medium text-paper transition hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {sending ? "Sending…" : "Send reply"}
                          </button>
                          <button
                            type="button"
                            disabled={replyFiles.length >= MAX_MAIL_ATTACHMENTS}
                            onClick={() => replyFileRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 py-2 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98] disabled:opacity-45"
                          >
                            <PaperclipIcon className="size-3.5" />
                            Attach
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                </>
              )}
            </section>
          ) : null}
        </div>
      </div>

      {composeOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/45 p-0 backdrop-blur-[2px] sm:p-5">
          <form
            onSubmit={(event) => handleSend(event, false)}
            className="flex h-[min(92dvh,660px)] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-line bg-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between bg-ink px-5 py-3.5 text-paper">
              <h3 className="text-xs font-medium tracking-[-0.01em] text-white">
                {draftId
                  ? "Edit draft"
                  : forwardOfId
                    ? "Forward message"
                    : replyToId
                      ? "Reply"
                      : "New message"}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowCcBcc((prev) => !prev)}
                  className="rounded-full px-2.5 py-1 text-[11px] text-neutral-300 transition hover:bg-white/10 hover:text-white"
                >
                  Cc / Bcc
                </button>
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="rounded-full p-1 text-neutral-300 transition hover:bg-white/10 hover:text-white"
                  aria-label="Close composer"
                >
                  <XIcon className="size-4" />
                </button>
              </div>
            </div>

            <p className="border-b border-line bg-paper-2/60 px-5 py-2 text-xs text-muted">
              From{" "}
              <strong className="font-medium text-ink">
                {activeBox?.address}
              </strong>
            </p>
            <input
              type="text"
              value={composeTo}
              onChange={(e) => setComposeTo(e.target.value)}
              placeholder="To (comma-separated)"
              className="border-b border-line bg-transparent px-5 py-3 text-sm text-ink outline-none placeholder:text-neutral-400"
            />
            {showCcBcc ? (
              <>
                <input
                  type="text"
                  value={composeCc}
                  onChange={(e) => setComposeCc(e.target.value)}
                  placeholder="Cc"
                  className="border-b border-line bg-transparent px-5 py-3 text-sm text-ink outline-none placeholder:text-neutral-400"
                />
                <input
                  type="text"
                  value={composeBcc}
                  onChange={(e) => setComposeBcc(e.target.value)}
                  placeholder="Bcc"
                  className="border-b border-line bg-transparent px-5 py-3 text-sm text-ink outline-none placeholder:text-neutral-400"
                />
              </>
            ) : null}
            <input
              value={composeSubject}
              onChange={(e) => setComposeSubject(e.target.value)}
              placeholder="Subject"
              className="border-b border-line bg-transparent px-5 py-3 text-sm text-ink outline-none placeholder:text-neutral-400"
            />
            <textarea
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
              placeholder="Write your message…"
              className="min-h-0 flex-1 resize-none bg-transparent px-5 py-3.5 text-sm leading-relaxed text-ink outline-none placeholder:text-neutral-400"
            />
            {composeFiles.length > 0 ? (
              <div className="border-t border-line px-5 py-3">
                <PendingFileList
                  items={composeFiles}
                  onRemove={(id) =>
                    setComposeFiles((prev) =>
                      prev.filter((item) => item.id !== id),
                    )
                  }
                />
              </div>
            ) : null}
            <input
              ref={composeFileRef}
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                const files = event.target.files;
                if (!files?.length) return;
                setComposeFiles((prev) => stagePendingFiles(files, prev));
                event.target.value = "";
              }}
            />
            <div className="flex items-center gap-2 border-t border-line bg-paper-2/60 px-5 py-3">
              <button
                type="submit"
                disabled={sending}
                className="rounded-full border border-ink bg-ink px-5 py-2 text-xs font-medium text-paper transition hover:bg-neutral-800 active:scale-[0.98] disabled:opacity-45"
              >
                {sending ? "Sending…" : "Send"}
              </button>
              <button
                type="button"
                disabled={composeFiles.length >= MAX_MAIL_ATTACHMENTS}
                onClick={() => composeFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 py-2 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98] disabled:opacity-45"
              >
                <PaperclipIcon className="size-3.5" />
                Attach
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={(event) => handleSend(event, true)}
                className="ml-auto rounded-full border border-line-strong bg-white px-4 py-2 text-xs font-medium text-ink transition hover:border-ink hover:bg-paper-2 active:scale-[0.98] disabled:opacity-45"
              >
                Save draft
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
