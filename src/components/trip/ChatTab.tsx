import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { ref as sRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import type { Trip, ChatMessage } from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { Avatar } from "@/components/Avatar";
import { Send, ImagePlus, Loader2 } from "lucide-react";
import { fmtDate } from "@/lib/utils";

export default function ChatTab({ trip }: { trip: Trip }) {
  const me = useAuthStore((s) => s.user)!;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [imagePreview, setImagePreview] = useState<{ url: string; sender: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, "trips", trip.id, "messages"),
      orderBy("createdAt", "asc"),
      limit(500),
    );
    const unsubscribeMessages = onSnapshot(q, (snap) => {
      const ordered = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, "id">) }))
        .sort((a, b) => {
          const aTime = a.createdAt?.seconds ?? 0;
          const bTime = b.createdAt?.seconds ?? 0;
          return aTime === bTime ? a.id.localeCompare(b.id) : aTime - bTime;
        });
      setMessages(ordered);
      markMessagesRead(ordered);
    });

    const unsubscribeTyping = onSnapshot(collection(db, "trips", trip.id, "typing"), (snap) => {
      const observers = snap.docs
        .filter((d) => d.id !== me.uid)
        .map((d) => (d.data() as { userName?: string }).userName ?? "Someone");
      setTypingUsers(Array.from(new Set(observers)));
    });

    return () => {
      unsubscribeMessages();
      unsubscribeTyping();
      void setTypingStatus(false);
    };
  }, [me.uid, trip.id]);

  useEffect(() => {
    if (!scrollRef.current) return;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    });
  }, [messages.length]);

  const setTypingStatus = async (active: boolean) => {
    const typingDoc = doc(db, "trips", trip.id, "typing", me.uid);
    try {
      if (active) {
        await setDoc(typingDoc, {
          userId: me.uid,
          userName: me.fullName,
          senderPhoto: me.photoURL ?? null,
          updatedAt: serverTimestamp(),
        });
      } else {
        await deleteDoc(typingDoc);
      }
    } catch (err) {
      console.warn("Typing indicator error:", err);
    }
  };

  const scheduleTypingStop = () => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      void setTypingStatus(false);
    }, 1800);
  };

  const markMessagesRead = async (currentMessages: ChatMessage[]) => {
    const unread = currentMessages.filter(
      (msg) => msg.senderId !== me.uid && !msg.readBy?.includes(me.uid),
    );
    for (const msg of unread) {
      try {
        const messageRef = doc(db, "trips", trip.id, "messages", msg.id);
        await updateDoc(messageRef, {
          readBy: [...new Set([...(msg.readBy ?? []), me.uid])],
        });
      } catch (err) {
        if ((err as Error).message.includes("No document to update")) continue;
        console.warn("Could not mark message as read:", err);
      }
    }
  };

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setText("");
    setIsTyping(false);
    void setTypingStatus(false);
    try {
      await addDoc(collection(db, "trips", trip.id, "messages"), {
        tripId: trip.id,
        senderId: me.uid,
        senderName: me.fullName,
        senderPhoto: me.photoURL ?? null,
        text: trimmed,
        createdAt: serverTimestamp(),
        readBy: [me.uid],
      });
    } catch (err) {
      console.error("Failed to send message:", err);
      setText(trimmed);
    }
  };

  const sendImage = async (file: File) => {
    setBusy(true);
    try {
      const r = sRef(storage, `trips/${trip.id}/chat/${Date.now()}_${file.name}`);
      await uploadBytes(r, file);
      const url = await getDownloadURL(r);
      await addDoc(collection(db, "trips", trip.id, "messages"), {
        tripId: trip.id,
        senderId: me.uid,
        senderName: me.fullName,
        senderPhoto: me.photoURL ?? null,
        imageURL: url,
        createdAt: serverTimestamp(),
        readBy: [me.uid],
      });
    } catch (err) {
      console.error("Failed to upload image:", err);
    } finally {
      setBusy(false);
    }
  };

  const handleInputChange = (value: string) => {
    setText(value);
    if (!isTyping) {
      setIsTyping(true);
      void setTypingStatus(true);
    }
    scheduleTypingStop();
  };

  const groupedMessages = messages.reduce(
    (acc, msg, idx) => {
      const prev = messages[idx - 1];
      if (prev && prev.senderId === msg.senderId) {
        acc[acc.length - 1].messages.push(msg);
      } else {
        acc.push({
          sender: msg.senderName,
          senderId: msg.senderId,
          senderPhoto: msg.senderPhoto,
          messages: [msg],
        });
      }
      return acc;
    },
    [] as Array<{
      sender: string;
      senderId: string;
      senderPhoto?: string;
      messages: ChatMessage[];
    }>,
  );

  return (
    <div className="glass flex h-[68vh] flex-col rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-xl">
      <div className="border-b border-white/10 px-6 py-4">
        <h3 className="text-sm font-semibold text-white uppercase tracking-wide">Trip Chat</h3>
        <p className="text-xs text-white/50 mt-1">
          {trip.memberIds.length} members • Realtime sync
        </p>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-6 scroll-smooth">
        <AnimatePresence mode="popLayout">
          {groupedMessages.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center h-full"
            >
              <div className="text-center">
                <div className="text-4xl mb-2">👋</div>
                <p className="text-sm text-white/70">No messages yet</p>
                <p className="text-xs text-white/50 mt-1">Start the conversation.</p>
              </div>
            </motion.div>
          )}
          {groupedMessages.map((group, gIdx) => {
            const mine = group.senderId === me.uid;
            return (
              <motion.div
                key={`${group.senderId}-${gIdx}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22 }}
                className={`flex gap-3 ${mine ? "justify-end" : "justify-start"}`}
              >
                {!mine && (
                  <Avatar name={group.sender} src={group.senderPhoto} size={32} className="mt-1" />
                )}
                <div
                  className={`flex flex-col gap-2 max-w-[70%] ${mine ? "items-end" : "items-start"}`}
                >
                  {!mine && (
                    <span className="text-xs font-medium text-white/70 px-1">{group.sender}</span>
                  )}
                  {group.messages.map((m, mIdx) => {
                    const readCount = m.readBy?.length ? m.readBy.length - 1 : 0;
                    const readLabel = mine
                      ? readCount > 0
                        ? `Seen by ${readCount}`
                        : "Sent"
                      : undefined;
                    return (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: mIdx * 0.03 }}
                        className={`rounded-2xl px-4 py-2.5 text-sm backdrop-blur-sm ${
                          mine
                            ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/20"
                            : "bg-white/10 text-white border border-white/20"
                        }`}
                      >
                        {m.imageURL && (
                          <motion.div
                            whileHover={{ scale: 1.03 }}
                            onClick={() =>
                              setImagePreview({ url: m.imageURL!, sender: group.sender })
                            }
                            className="cursor-pointer mb-2 overflow-hidden rounded-2xl"
                          >
                            <img
                              src={m.imageURL}
                              alt="shared"
                              className="w-full max-h-72 object-cover transition-transform duration-300"
                            />
                          </motion.div>
                        )}
                        {m.text && <div className="whitespace-pre-wrap break-words">{m.text}</div>}
                        <div
                          className={`mt-1 flex items-center justify-between text-xs opacity-70 ${mine ? "text-blue-100" : "text-white/50"}`}
                        >
                          <span>{fmtDate(m.createdAt as { seconds: number } | null)}</span>
                          {readLabel ? <span>{readLabel}</span> : null}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
          {typingUsers.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 text-xs text-white/60"
            >
              <div className="h-2.5 w-2.5 rounded-full bg-white/70 animate-pulse" />
              <span>
                {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form
        onSubmit={send}
        className="border-t border-white/10 p-4 flex items-center gap-2 bg-white/[0.02]"
      >
        <label
          className="cursor-pointer hover:text-blue-400 transition-colors text-white/70"
          title="Send image"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) sendImage(f);
              e.target.value = "";
            }}
            disabled={busy}
          />
        </label>
        <input
          className="flex-1 bg-white/10 border border-white/20 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
          placeholder="Type a message..."
          value={text}
          onChange={(e) => handleInputChange(e.target.value)}
          onBlur={() => {
            setIsTyping(false);
            void setTypingStatus(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <motion.button
          type="submit"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          disabled={!text.trim() || busy}
          className="p-2.5 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <Send size={18} />
        </motion.button>
      </form>

      <AnimatePresence>
        {imagePreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setImagePreview(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl max-h-[90vh] rounded-2xl overflow-hidden border border-white/20"
            >
              <img
                src={imagePreview.url}
                alt={imagePreview.sender}
                className="w-full h-full object-contain"
              />
              <div className="bg-black/40 px-4 py-3 text-sm text-white/80">
                Shared by {imagePreview.sender}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
