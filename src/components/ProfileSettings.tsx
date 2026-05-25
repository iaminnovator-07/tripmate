import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Bell,
  Shield,
  Smartphone,
  CreditCard,
  History,
  Palette,
  LogOut,
  Lock,
  Mail,
  Copy,
  Check,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { auth, db, storage } from "../lib/firebase";
import { doc, getDoc, setDoc, collection, onSnapshot } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { ref as sRef, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { initials } from "../lib/utils";
import { buildUpiUri } from "../lib/upi";
import { useNavigate } from "react-router-dom";
import type { Trip, AppUser } from "@/lib/types";

const tabVariants = {
  hidden: { opacity: 0, x: 20 },
  visible: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export const ProfileSettings = () => {
  const user = auth.currentUser;
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Personal Info");
  const [fullName, setFullName] = useState(user?.displayName || "");
  const [upiId, setUpiId] = useState("");
  const [photoURL, setPhotoURL] = useState(user?.photoURL || "");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState(true);
  const [smartSettlement, setSmartSettlement] = useState(true);
  const [publicProfile, setPublicProfile] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [showBadges, setShowBadges] = useState(true);
  const [compactView, setCompactView] = useState(false);
  const [chatNotifications, setChatNotifications] = useState(true);
  const [photoNotifications, setPhotoNotifications] = useState(true);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const ownedTrips = trips.filter((trip) => trip.ownerId === user?.uid).length;
  const memberTrips = trips.length - ownedTrips;
  const totalMembers = trips.reduce((sum, trip) => sum + (trip.memberIds?.length ?? 0), 0);
  const latestTrip = trips[0]?.name || "No trips yet";

  // Load profile data
  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const data = snap.data() as AppUser;
        if (data.upiId) setUpiId(data.upiId);
        if (data.fullName) setFullName(data.fullName);
        if (data.photoURL) setPhotoURL(data.photoURL);
        if (data.settings) {
          setNotification(data.settings.notificationEnabled ?? true);
          setSmartSettlement(data.settings.smartSettlement ?? true);
          setPublicProfile(data.settings.publicProfile ?? false);
          setTheme(data.settings.theme ?? "dark");
          setShowBadges(data.settings.showBadges ?? true);
          setCompactView(data.settings.compactView ?? false);
          setChatNotifications(data.settings.chatNotifications ?? true);
          setPhotoNotifications(data.settings.photoNotifications ?? true);
        }
      }
    };
    void fetchProfile();
  }, [user]);

  // Load trips for history
  useEffect(() => {
    if (!user) return;
    const q = collection(db, "trips");
    return onSnapshot(q, (snap) => {
      const all = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Trip, "id">) }));
      const filtered = all.filter((trip) => {
        const isOwner = trip.ownerId === user.uid;
        const isMember = trip.members && trip.members[user.uid];
        return isOwner || !!isMember;
      });
      setTrips(filtered);
    });
  }, [user]);

  const upiUri = useMemo(() => {
    const trimmed = upiId.trim();
    return trimmed
      ? buildUpiUri({
          upiId: trimmed,
          name: fullName || "Sygnix user",
          note: "Pay via Sygnix",
        })
      : "";
  }, [upiId, fullName]);

  const saveChanges = async () => {
    if (!user) return;
    const formattedUpi = upiId.trim();
    if (formattedUpi && !formattedUpi.includes("@")) {
      setError("Enter a valid UPI ID like name@bank");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          fullName: fullName.trim(),
          upiId: formattedUpi || null,
          email: user.email,
          photoURL: photoURL || null,
          uid: user.uid,
          settings: {
            notificationEnabled: notification,
            smartSettlement: smartSettlement,
            publicProfile: publicProfile,
            theme: theme,
            showBadges: showBadges,
            compactView: compactView,
            chatNotifications,
            photoNotifications,
          },
        },
        { merge: true },
      );
      await user.updateProfile({ displayName: fullName.trim(), photoURL: photoURL || undefined });
    } catch (e) {
      console.error(e);
      setError("Unable to save profile settings. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const uploadProfilePhoto = async (file: File) => {
    if (!user) return;
    setUploadingPhoto(true);
    setUploadProgress(0);
    const extension = file.name.split(".").pop();
    const photoRef = sRef(storage, `users/${user.uid}/profile-${Date.now()}.${extension}`);
    const uploadTask = uploadBytesResumable(photoRef, file);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        setUploadProgress(progress);
      },
      (error) => {
        console.error("Profile upload failed:", error);
        setUploadingPhoto(false);
      },
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        setPhotoURL(url);
        setUploadingPhoto(false);
        setUploadProgress(0);
      },
    );
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/");
    } catch (e) {
      console.error(e);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#0f0f1e] to-[#0a0a0a] text-white">
      {/* Header */}
      <div className="border-b border-white/10 bg-white/[0.02] backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
          <p className="text-sm text-white/60 mt-1">
            Manage your profile, payments, and preferences
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="grid gap-4 mb-8 md:grid-cols-3">
          <div className="glass rounded-3xl p-6 border border-white/10 shadow-2xl shadow-black/20">
            <p className="text-sm uppercase tracking-[0.3em] text-blue-300/80 mb-4">
              Activity summary
            </p>
            <h2 className="text-3xl font-black mb-3">Your TripPulse</h2>
            <p className="text-sm text-white/60 leading-6">
              Keep your profile, payments, and teams moving smoothly.
            </p>
          </div>
          <div className="glass rounded-3xl p-6 border border-white/10 shadow-2xl shadow-black/20 flex flex-col justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-white/50">Latest Trip</p>
              <h3 className="text-2xl font-bold mt-3 text-white">{latestTrip}</h3>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/5 p-4 border border-white/10">
                <p className="text-sm text-white/60">Trips Owned</p>
                <p className="text-2xl font-semibold mt-2">{ownedTrips}</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-4 border border-white/10">
                <p className="text-sm text-white/60">Member Trips</p>
                <p className="text-2xl font-semibold mt-2">{memberTrips}</p>
              </div>
            </div>
          </div>
          <div className="glass rounded-3xl p-6 border border-white/10 shadow-2xl shadow-black/20 flex flex-col justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-white/50">Network size</p>
              <h3 className="text-2xl font-bold mt-3 text-white">{totalMembers}</h3>
            </div>
            <p className="text-sm text-white/60 mt-6">
              Sygnix helps you keep every member in sync without the spreadsheet noise.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-[280px_1fr] gap-8">
          {/* Sidebar Navigation */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-2"
          >
            <nav className="sticky top-24 space-y-2">
              {[
                { id: "Personal Info", icon: User, label: "Personal Info" },
                { id: "Payments & UPI", icon: CreditCard, label: "Payments & UPI" },
                { id: "Appearance", icon: Palette, label: "Appearance" },
                { id: "Notifications", icon: Bell, label: "Notifications" },
                { id: "Trip History", icon: History, label: "Trip History" },
                { id: "Security", icon: Shield, label: "Security" },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <motion.button
                    key={tab.id}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeTab === tab.id
                        ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={18} />
                    <span>{tab.label}</span>
                  </motion.button>
                );
              })}
            </nav>
          </motion.div>

          {/* Main Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Personal Info Tab */}
              {activeTab === "Personal Info" && (
                <div className="space-y-6">
                  {/* Profile Card */}
                  <div className="glass rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center gap-6 mb-8">
                      <div className="relative group">
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-2xl font-bold shadow-lg overflow-hidden">
                          {photoURL ? (
                            <img
                              src={photoURL}
                              alt="Profile"
                              className="rounded-full w-full h-full object-cover"
                            />
                          ) : (
                            initials(fullName)
                          )}
                        </div>
                        <label className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer text-xs font-bold text-white">
                          Change
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) uploadProfilePhoto(file);
                            }}
                          />
                        </label>
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold">{fullName || "User"}</h2>
                        <p className="text-white/60">{user?.email}</p>
                        <p className="text-xs text-white/40 mt-1">
                          UID: {user?.uid?.slice(0, 8)}...
                        </p>
                        <p className="text-xs text-white/50 mt-2">
                          {uploadingPhoto
                            ? `Uploading ${uploadProgress}%`
                            : "Click the avatar to update your photo"}
                        </p>
                      </div>
                    </div>

                    {uploadingPhoto && (
                      <div className="h-2 rounded-full overflow-hidden bg-white/10 mb-4">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-white/70 uppercase tracking-widest">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full mt-2 px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-white/70 uppercase tracking-widest">
                          Email Address
                        </label>
                        <div className="w-full mt-2 px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white/60 cursor-not-allowed opacity-60">
                          {user?.email}
                        </div>
                        <p className="text-xs text-white/40 mt-2">
                          Email cannot be changed. Contact support if needed.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Save Button */}
                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={saveChanges}
                      disabled={loading}
                      className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-500/20"
                    >
                      {loading ? "Saving..." : "Save Changes"}
                    </motion.button>
                    <button
                      onClick={() => setFullName(user?.displayName || "")}
                      className="px-6 py-3 bg-white/10 border border-white/20 rounded-xl font-medium hover:bg-white/20 transition-all"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              )}

              {/* Payments & UPI Tab */}
              {activeTab === "Payments & UPI" && (
                <div className="space-y-6">
                  <div className="glass rounded-2xl p-6 border border-white/10">
                    <div className="mb-6">
                      <h3 className="text-lg font-bold mb-2">UPI Payment ID</h3>
                      <p className="text-sm text-white/60">
                        Add your UPI ID for quick payment settlements with trip members.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-white/70 uppercase tracking-widest">
                          UPI ID
                        </label>
                        <div className="relative mt-2">
                          <Smartphone
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40"
                            size={18}
                          />
                          <input
                            type="text"
                            placeholder="yourname@okhdfcbank"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all outline-none"
                          />
                        </div>
                        <p className="text-xs text-white/50 mt-2">
                          Format: name@bankname (e.g., john@okhdfcbank)
                        </p>
                      </div>

                      {upiId && (
                        <>
                          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                            <div className="flex items-center justify-between mb-3">
                              <p className="text-sm font-medium text-white">Your Payment ID:</p>
                              <button
                                onClick={() => copyToClipboard(upiId)}
                                className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
                              >
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                {copied ? "Copied!" : "Copy"}
                              </button>
                            </div>
                            <code className="text-sm text-white/80 break-all">{upiId}</code>
                          </div>
                          <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-5 text-center">
                            <p className="text-sm text-white/60 mb-4">Your UPI QR code</p>
                            <div className="mx-auto mb-4 inline-block rounded-3xl bg-black p-4">
                              <QRCodeSVG
                                value={upiUri}
                                size={170}
                                bgColor="#0b1220"
                                fgColor="#ffffff"
                              />
                            </div>
                            <a
                              href={upiUri}
                              className="mx-auto block w-full max-w-xs rounded-full bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-400"
                            >
                              Open UPI app
                            </a>
                            <p className="mt-3 text-xs text-white/50">
                              Scan this QR in any UPI app or tap open on mobile.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">
                      {error}
                    </div>
                  )}

                  <div className="glass rounded-2xl p-6 border border-white/10">
                    <h3 className="text-lg font-bold mb-4">Payment Methods</h3>
                    <div className="space-y-3">
                      <div className="p-4 bg-white/10 border border-white/20 rounded-xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                            <Smartphone size={18} className="text-blue-400" />
                          </div>
                          <div>
                            <p className="font-medium text-white">UPI</p>
                            <p className="text-xs text-white/50">Mobile payments</p>
                          </div>
                        </div>
                        {upiId && (
                          <div className="text-xs px-3 py-1 bg-green-500/20 text-green-400 rounded-full">
                            Connected
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={saveChanges}
                      disabled={loading}
                      className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-500/20"
                    >
                      {loading ? "Saving..." : "Save Changes"}
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Appearance Tab */}
              {activeTab === "Appearance" && (
                <div className="space-y-6">
                  <div className="glass rounded-2xl p-6 border border-white/10">
                    <h3 className="text-lg font-bold mb-6">Theme Preference</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { id: "dark", label: "Dark", icon: "🌙" },
                        { id: "light", label: "Light", icon: "☀️" },
                      ].map((option) => (
                        <motion.button
                          key={option.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setTheme(option.id as "dark" | "light")}
                          className={`p-6 rounded-xl border-2 transition-all ${
                            theme === option.id
                              ? "border-blue-500 bg-blue-500/10 text-white"
                              : "border-white/20 bg-white/10 text-white/60 hover:border-white/30"
                          }`}
                        >
                          <div className="text-3xl mb-2">{option.icon}</div>
                          <p className="font-medium">{option.label}</p>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div className="glass rounded-2xl p-6 border border-white/10">
                    <h3 className="text-lg font-bold mb-4">Display Options</h3>
                    <div className="space-y-3">
                      <label className="flex items-center gap-3 p-4 bg-white/10 border border-white/20 rounded-xl cursor-pointer hover:bg-white/20 transition-all">
                        <input
                          type="checkbox"
                          checked={showBadges}
                          onChange={(e) => setShowBadges(e.target.checked)}
                          className="w-4 h-4 accent-blue-500"
                        />
                        <span className="text-sm font-medium">Show profile badges</span>
                      </label>
                      <label className="flex items-center gap-3 p-4 bg-white/10 border border-white/20 rounded-xl cursor-pointer hover:bg-white/20 transition-all">
                        <input
                          type="checkbox"
                          checked={compactView}
                          onChange={(e) => setCompactView(e.target.checked)}
                          className="w-4 h-4 accent-blue-500"
                        />
                        <span className="text-sm font-medium">Compact list view</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={saveChanges}
                      disabled={loading}
                      className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-500/20"
                    >
                      {loading ? "Saving..." : "Save Changes"}
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Notifications Tab */}
              {activeTab === "Notifications" && (
                <div className="space-y-6">
                  <div className="glass rounded-2xl p-6 border border-white/10">
                    <h3 className="text-lg font-bold mb-6">Notification Preferences</h3>
                    <div className="space-y-4">
                      <ToggleItem
                        title="Expense Notifications"
                        desc="Get alerted when friends add expenses to trips"
                        checked={notification}
                        onChange={setNotification}
                      />
                      <ToggleItem
                        title="Settlement Reminders"
                        desc="Receive payment reminders for pending settlements"
                        checked={smartSettlement}
                        onChange={setSmartSettlement}
                      />
                      <ToggleItem
                        title="Chat Notifications"
                        desc="Get notified for new messages in trip chats"
                        checked={chatNotifications}
                        onChange={setChatNotifications}
                      />
                      <ToggleItem
                        title="Photo Uploads"
                        desc="Notifications when friends upload trip photos"
                        checked={photoNotifications}
                        onChange={setPhotoNotifications}
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={saveChanges}
                      disabled={loading}
                      className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-500/20"
                    >
                      {loading ? "Saving..." : "Save Changes"}
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Trip History Tab */}
              {activeTab === "Trip History" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Your Trips</h3>
                    <p className="text-sm text-white/60">All trips you're a member of or owner</p>
                  </div>

                  {trips.length === 0 ? (
                    <div className="glass rounded-2xl p-12 text-center border border-white/10">
                      <History size={40} className="mx-auto text-white/30 mb-3" />
                      <p className="text-white/60">No trips yet</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {trips.map((trip) => (
                        <motion.div
                          key={trip.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="glass rounded-2xl p-6 border border-white/10 hover:border-white/20 transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-bold text-white mb-1">{trip.name}</h4>
                              <p className="text-sm text-white/60 mb-3">{trip.description}</p>
                              <div className="flex items-center gap-4 text-xs text-white/50">
                                <span>{trip.memberIds.length} members</span>
                                {trip.budget && <span>Budget: ₹{trip.budget}</span>}
                                {trip.startDate && <span>{trip.startDate}</span>}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="inline-block px-3 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-full">
                                {trip.ownerId === user?.uid ? "Owner" : "Member"}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Security Tab */}
              {activeTab === "Security" && (
                <div className="space-y-6">
                  <div className="glass rounded-2xl p-6 border border-white/10">
                    <h3 className="text-lg font-bold mb-6">Account Security</h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-white/10 border border-white/20 rounded-xl">
                        <div className="flex items-center gap-3 mb-2">
                          <Mail size={18} className="text-blue-400" />
                          <p className="font-medium text-white">Email Address</p>
                        </div>
                        <p className="text-sm text-white/60">{user?.email}</p>
                        <button className="text-xs text-blue-400 hover:text-blue-300 mt-2">
                          Change email
                        </button>
                      </div>

                      <div className="p-4 bg-white/10 border border-white/20 rounded-xl">
                        <div className="flex items-center gap-3 mb-2">
                          <Lock size={18} className="text-blue-400" />
                          <p className="font-medium text-white">Password</p>
                        </div>
                        <p className="text-sm text-white/60">Last changed 3 months ago</p>
                        <button className="text-xs text-blue-400 hover:text-blue-300 mt-2">
                          Change password
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="glass rounded-2xl p-6 border border-red-500/20 bg-red-500/5">
                    <h3 className="text-lg font-bold text-red-400 mb-4">Danger Zone</h3>
                    <div className="space-y-3">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleLogout}
                        className="w-full px-6 py-3 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded-xl font-medium text-red-400 transition-all flex items-center justify-center gap-2"
                      >
                        <LogOut size={18} />
                        Logout
                      </motion.button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

function ToggleItem({
  title,
  desc,
  checked,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between p-4 bg-white/10 border border-white/20 rounded-xl cursor-pointer hover:bg-white/20 transition-all">
      <div>
        <p className="font-medium text-white">{title}</p>
        <p className="text-xs text-white/60">{desc}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 accent-blue-500 cursor-pointer"
      />
    </label>
  );
}
