import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { ref as sRef, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import type { Trip, Memory } from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { Spinner } from "@/components/Loader";
import { Images, Upload, ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { fmtDate } from "@/lib/utils";

export default function MemoriesTab({ trip }: { trip: Trip }) {
  const me = useAuthStore((s) => s.user)!;
  const [memories, setMemories] = useState<Memory[]>([]);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "trips", trip.id, "memories"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => {
      setMemories(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Memory, "id">) })));
      setLoading(false);
    });
  }, [trip.id]);

  const upload = async (file: File) => {
    setBusy(true);
    setProgress(0);
    try {
      const storageRef = sRef(storage, `trips/${trip.id}/memories/${Date.now()}_${file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        "state_changed",
        (snapshot) => {
          const percent = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          setProgress(percent);
        },
        (error) => {
          console.error("Upload failed:", error);
          setBusy(false);
          setProgress(0);
        },
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          await addDoc(collection(db, "trips", trip.id, "memories"), {
            tripId: trip.id,
            imageURL: url,
            caption: caption.trim(),
            uploaderId: me.uid,
            uploaderName: me.fullName,
            createdAt: serverTimestamp(),
          });
          setCaption("");
          setBusy(false);
          setProgress(0);
        },
      );
    } catch (err) {
      console.error("Upload failed:", err);
      setBusy(false);
      setProgress(0);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      upload(file);
    }
  };

  const selectedMemory = selectedIdx !== null ? memories[selectedIdx] : null;

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl border border-white/10 overflow-hidden"
      >
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`p-6 transition-all ${dragActive ? "bg-blue-500/10 border-blue-500/50" : ""}`}
        >
          <div className="flex flex-col gap-4">
            <input
              type="text"
              className="w-full bg-white/10 border border-white/20 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              placeholder="Add a caption for this photo (optional)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <label className="relative group cursor-pointer">
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded-full text-white font-medium transition-all shadow-lg shadow-blue-500/20"
              >
                {busy ? (
                  <>
                    <Spinner size={16} />
                    <span>{progress > 0 ? `Uploading ${progress}%` : "Uploading..."}</span>
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    <span>Upload Photo</span>
                  </>
                )}
              </motion.div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload(f);
                  e.target.value = "";
                }}
                disabled={busy}
              />
            </label>
            {busy && progress > 0 && (
              <div className="h-2 rounded-full overflow-hidden bg-white/10">
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
            <p className="text-xs text-white/50 text-center">Or drag and drop a photo here</p>
          </div>
        </div>
      </motion.div>

      {loading ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-2xl p-12 text-center border border-white/10"
        >
          <div className="text-4xl mb-4">📤</div>
          <p className="text-sm text-white/60">Loading memories...</p>
        </motion.div>
      ) : memories.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-2xl p-12 text-center border border-white/10"
        >
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="text-5xl mb-4"
          >
            📸
          </motion.div>
          <h3 className="text-lg font-semibold text-white mb-2">No memories yet</h3>
          <p className="text-sm text-white/60">
            Upload the first photo of your trip to create lasting memories!
          </p>
        </motion.div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wide">
              {memories.length} Photos
            </h3>
          </div>
          <motion.div layout className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {memories.map((m, idx) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => setSelectedIdx(idx)}
                  className="group cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-2xl aspect-square border border-white/10 hover:border-white/30 transition-all">
                    <img
                      src={m.imageURL}
                      alt={m.caption ?? ""}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-end justify-between p-3">
                      <div className="text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                        <Download size={16} />
                      </div>
                      <div className="w-full">
                        {m.caption && (
                          <p className="text-xs text-white font-medium line-clamp-1">{m.caption}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <Avatar name={m.uploaderName} size={16} className="w-4 h-4" />
                          <span className="text-[10px] text-white/70">{m.uploaderName}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {selectedMemory && selectedIdx !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedIdx(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full flex flex-col gap-4"
            >
              <div className="relative bg-black/40 backdrop-blur-xl rounded-2xl border border-white/20 overflow-hidden">
                <img
                  src={selectedMemory.imageURL}
                  alt={selectedMemory.caption ?? ""}
                  className="w-full max-h-[70vh] object-contain"
                />
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedIdx(null)}
                  className="absolute top-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white transition-all"
                >
                  <X size={20} />
                </motion.button>
                {memories.length > 1 && (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() =>
                        setSelectedIdx((selectedIdx - 1 + memories.length) % memories.length)
                      }
                      className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white transition-all"
                    >
                      <ChevronLeft size={24} />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedIdx((selectedIdx + 1) % memories.length)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white transition-all"
                    >
                      <ChevronRight size={24} />
                    </motion.button>
                  </>
                )}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    name={selectedMemory.uploaderName}
                    src={trip.members[selectedMemory.uploaderId]?.photoURL}
                    size={40}
                  />
                  <div>
                    <p className="text-sm font-medium text-white">{selectedMemory.uploaderName}</p>
                    <p className="text-xs text-white/60">
                      {fmtDate(selectedMemory.createdAt as { seconds: number } | null)}
                    </p>
                  </div>
                </div>
                {selectedMemory.caption && (
                  <p className="text-sm text-white/80 text-right max-w-xs">
                    {selectedMemory.caption}
                  </p>
                )}
              </motion.div>

              {memories.length > 1 && (
                <div className="flex justify-center gap-1">
                  {memories.map((_, idx) => (
                    <motion.div
                      key={idx}
                      className={`h-1 rounded-full transition-all ${idx === selectedIdx ? "bg-blue-500 w-6" : "bg-white/30 w-2 hover:bg-white/50"}`}
                      whileHover={{ scale: 1.2 }}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
