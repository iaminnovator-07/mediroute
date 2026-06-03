/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Mail,
  Lock,
  Loader2,
  Apple,
  Sparkles,
  Building2,
  User,
  KeyRound,
  MapPin,
  Phone,
  Siren,
} from "lucide-react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  OAuthProvider,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp, collection } from "firebase/firestore";
import {
  db,
  auth,
  googleProvider,
  getPatientDoc,
  getPatientProfileDoc,
  getPharmacyDoc,
  getPharmacyProfileDoc,
} from "@/lib/firebase";
import { DEMO_ACCOUNTS, setDemoUser, useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const nav = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<"patient" | "pharmacy">("patient");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [emergencySupport, setEmergencySupport] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authLoading || loading) return;
    if (user && user.role) {
      nav({ to: user.role === "pharmacy" ? "/pharmacy-dashboard" : "/dashboard" });
    }
  }, [user, authLoading, nav, loading]);

  function tryDemo(e: string, p: string): boolean {
    const match = DEMO_ACCOUNTS.find((a) => a.email === e && a.password === p);
    if (!match) return false;
    setDemoUser(match.user);
    toast.success(`Welcome back, ${match.user.displayName}`, {
      description: `Logged in as ${match.user.role === "pharmacy" ? "Pharmacy Partner" : "Patient"}.`,
    });
    nav({ to: match.user.role === "pharmacy" ? "/pharmacy-dashboard" : "/dashboard" });
    return true;
  }

  // Helper to initialize full Firestore structure for new users
  async function initializeUserNode(uid: string, userRole: "patient" | "pharmacy", data: any) {
    const rootRef = userRole === "patient" ? getPatientProfileDoc(uid) : getPharmacyProfileDoc(uid);

    if (userRole === "patient") {
      await setDoc(rootRef, {
        profile: {
          name: data.displayName || "",
          email: data.email || "",
          phone: data.phone || "",
          photoURL: data.photoURL || "",
          role: "patient",
          createdAt: serverTimestamp(),
        },
        active_location: {
          lat: 19.218,
          lng: 72.978,
          updatedAt: serverTimestamp(),
        },
        analytics: {
          totalRequests: 0,
          emergencyRequests: 0,
        },
        settings: {
          darkMode: true,
          notifications: true,
        },
      });
    } else {
      await setDoc(rootRef, {
        profile: {
          pharmacyName: data.name || data.displayName || "",
          ownerName: data.ownerName || "",
          email: data.email || "",
          phone: data.phone || "",
          role: "pharmacy",
          verified: true,
          createdAt: serverTimestamp(),
        },
        active_location: {
          lat: 19.22,
          lng: 72.98,
          updatedAt: serverTimestamp(),
        },
        analytics: {
          totalOrders: 0,
          emergencyOrders: 0,
          monthlyRevenue: 0,
        },
        settings: {
          emergencyMode: true,
          autoAccept: false,
        },
      });
    }
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      // Demo accounts work instantly even without Firebase config
      if (tryDemo(email.trim(), password)) {
        setLoading(false);
        return;
      }

      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const displayName = name || email.split("@")[0];
        await updateProfile(cred.user, { displayName });

        const commonData = {
          email: cred.user.email,
          displayName,
        };

        const pharmacySpecific =
          role === "pharmacy"
            ? {
                name: name,
                ownerName,
                phone,
                address: address || "MediRoute Network Station",
                emergency: emergencySupport,
                hours: "24 Hours Open",
                rating: 4.8,
              }
            : {
                phone,
              };

        await initializeUserNode(cred.user.uid, role, { ...commonData, ...pharmacySpecific });
        toast.success(`Account registered successfully as ${role}`);
        nav({ to: role === "pharmacy" ? "/pharmacy-dashboard" : "/dashboard" });
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, password);

        // Dynamically check role of logged in user to redirect
        const patientSnap = await getDoc(getPatientProfileDoc(cred.user.uid));
        if (patientSnap.exists()) {
          toast.success("Welcome back, Patient");
          nav({ to: "/dashboard" });
        } else {
          const pharmacySnap = await getDoc(getPharmacyProfileDoc(cred.user.uid));
          if (pharmacySnap.exists()) {
            toast.success("Welcome back, Pharmacy Partner");
            nav({ to: "/pharmacy-dashboard" });
          } else {
            toast.warning("Profile not found. Please complete signup.");
            setMode("signup");
          }
        }
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(roleType: "patient" | "pharmacy") {
    const acct = DEMO_ACCOUNTS.find((a) => a.user.role === roleType);
    if (!acct) return;
    setEmail(acct.email);
    setPassword(acct.password);
    setRole(roleType);
  }

  async function handleGoogle() {
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const uid = cred.user.uid;

      // Auto-detect role for social logins
      const patientSnap = await getDoc(getPatientProfileDoc(uid));
      if (patientSnap.exists()) {
        toast.success("Social Login successful (Patient)");
        nav({ to: "/dashboard" });
        return;
      }

      const pharmacySnap = await getDoc(getPharmacyProfileDoc(uid));
      if (pharmacySnap.exists()) {
        toast.success("Social Login successful (Pharmacy)");
        nav({ to: "/pharmacy-dashboard" });
        return;
      }

      // First-time Social Signup
      if (mode === "signup") {
        const commonData = {
          email: cred.user.email,
          displayName: cred.user.displayName || cred.user.email?.split("@")[0] || "New User",
          photoURL: cred.user.photoURL || "",
        };
        await initializeUserNode(uid, role, commonData);
        toast.success(`Account initialized as ${role}`);
        nav({ to: role === "pharmacy" ? "/pharmacy-dashboard" : "/dashboard" });
      } else {
        toast.error("Account not found. Please switch to Signup mode.");
        setMode("signup");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleMicrosoft() {
    setLoading(true);
    try {
      const provider = new OAuthProvider("microsoft.com");
      const cred = await signInWithPopup(auth, provider);
      // Microsoft logic shares the same structure as handleGoogle for role initialization
      handleGoogle();
    } catch (err) {
      toast.error("Microsoft connection failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleApple() {
    setLoading(true);
    try {
      const provider = new OAuthProvider("apple.com");
      const cred = await signInWithPopup(auth, provider);
      // Apple logic shares the same structure as handleGoogle for role initialization
      handleGoogle();
    } catch (err) {
      toast.error("Apple connection failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 py-16 overflow-hidden bg-[oklch(0.08_0.03_265)]">
      <div className="absolute inset-0 grid-bg opacity-20 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <div className="absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full gradient-primary opacity-20 blur-[140px]" />
      <div className="absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-emerald opacity-15 blur-[140px]" />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative w-full max-w-md glass-holo rounded-3xl p-8"
      >
        <Link to="/" className="flex items-center gap-2 mb-8">
          <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center glow-blue">
            <Activity className="h-4 w-4 text-white" strokeWidth={2.8} />
          </div>
          <div className="leading-tight">
            <div className="text-[10px] tracking-[0.3em] text-white/50">SYGNIX</div>
            <div className="text-sm font-semibold text-white">MediRoute AI</div>
          </div>
        </Link>

        <h1 className="font-display text-3xl font-bold text-white tracking-tight">
          {mode === "signin" ? "Welcome back." : "Create your account."}
        </h1>
        <p className="mt-2 text-sm text-white/60">
          {mode === "signin"
            ? "Real-time medicine accessibility, on demand."
            : "Find medicines before time runs out."}
        </p>

        {/* Role Selection: ONLY during signup */}
        {mode === "signup" && (
          <div className="mt-8 space-y-3">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest ml-1">
              Choose Your Role
            </p>
            <div className="grid grid-cols-2 gap-4">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setRole("patient")}
                className={`relative cursor-pointer p-4 rounded-2xl border transition-all duration-300 ${
                  role === "patient"
                    ? "glass-strong border-electric ring-1 ring-electric/30 shadow-glow-blue"
                    : "glass border-white/5 grayscale opacity-70 hover:grayscale-0 hover:opacity-100"
                }`}
              >
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${role === "patient" ? "gradient-primary text-white" : "bg-white/10 text-white/40"}`}
                >
                  <User className="h-5 w-5" />
                </div>
                <div className="text-sm font-bold text-white">Patient</div>
                <div className="text-[10px] text-white/50 leading-tight mt-1">
                  Get real-time medicine alerts.
                </div>
                {role === "patient" && (
                  <motion.div
                    layoutId="role-active"
                    className="absolute top-3 right-3 h-2 w-2 rounded-full bg-electric shadow-[0_0_8px_#60A5FA]"
                  />
                )}
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setRole("pharmacy")}
                className={`relative cursor-pointer p-4 rounded-2xl border transition-all duration-300 ${
                  role === "pharmacy"
                    ? "glass-strong border-emergency ring-1 ring-emergency/30 shadow-glow-red"
                    : "glass border-white/5 grayscale opacity-70 hover:grayscale-0 hover:opacity-100"
                }`}
              >
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${role === "pharmacy" ? "gradient-emergency text-white" : "bg-white/10 text-white/40"}`}
                >
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="text-sm font-bold text-white">Pharmacy</div>
                <div className="text-[10px] text-white/50 leading-tight mt-1">
                  Manage inventory & requests.
                </div>
                {role === "pharmacy" && (
                  <motion.div
                    layoutId="role-active"
                    className="absolute top-3 right-3 h-2 w-2 rounded-full bg-emergency shadow-[0_0_8px_#EF4444]"
                  />
                )}
              </motion.div>
            </div>
          </div>
        )}

        {/* Quick Seeder Controls: Only during signin */}
        {mode === "signin" && (
          <div className="mt-6 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("patient")}
              className="glass rounded-xl p-3 text-left hover:border-electric/50 transition group"
            >
              <div className="flex items-center gap-1.5 text-[9px] tracking-wider text-electric uppercase font-mono">
                <Sparkles className="h-3 w-3 animate-pulse" /> Patient Demo
              </div>
              <div className="text-xs text-white/80 mt-1 truncate">demo@mediroute.ai</div>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("pharmacy")}
              className="glass rounded-xl p-3 text-left hover:border-emergency/50 transition group"
            >
              <div className="flex items-center gap-1.5 text-[9px] tracking-wider text-emergency uppercase font-mono">
                <Sparkles className="h-3 w-3 animate-pulse" /> Partner Demo
              </div>
              <div className="text-xs text-white/80 mt-1 truncate font-mono">
                pharmacy@mediroute.ai
              </div>
            </button>
          </div>
        )}

        {/* Social Authentication Matrix */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <button
            onClick={handleGoogle}
            disabled={loading}
            className="glass rounded-xl py-3 px-3 text-xs text-white flex flex-col items-center justify-center gap-1.5 hover:bg-white/10 transition disabled:opacity-50"
          >
            <GoogleIcon />
            <span className="font-mono text-[9px] tracking-wider uppercase">Google</span>
          </button>
          <button
            onClick={handleApple}
            disabled={loading}
            className="glass rounded-xl py-3 px-3 text-xs text-white flex flex-col items-center justify-center gap-1.5 hover:bg-white/10 transition disabled:opacity-50"
          >
            <Apple className="h-4 w-4" />
            <span className="font-mono text-[9px] tracking-wider uppercase">Apple</span>
          </button>
          <button
            onClick={handleMicrosoft}
            disabled={loading}
            className="glass rounded-xl py-3 px-3 text-xs text-white flex flex-col items-center justify-center gap-1.5 hover:bg-white/10 transition disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4 text-emerald" />
            <span className="font-mono text-[9px] tracking-wider uppercase">Microsoft</span>
          </button>
        </div>

        <div className="my-5 flex items-center gap-3 text-xs text-white/30">
          <div className="h-px flex-1 bg-white/10" />
          or connect via credentials
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3">
          {mode === "signup" && (
            <div className="space-y-3">
              <Field
                icon={
                  role === "pharmacy" ? (
                    <Building2 className="h-4 w-4" />
                  ) : (
                    <Activity className="h-4 w-4" />
                  )
                }
                type="text"
                placeholder={role === "pharmacy" ? "Pharmacy Name" : "Display Name"}
                value={name}
                onChange={setName}
                required
              />
              {role === "pharmacy" && (
                <>
                  <Field
                    icon={<User className="h-4 w-4" />}
                    type="text"
                    placeholder="Owner Name"
                    value={ownerName}
                    onChange={setOwnerName}
                    required
                  />
                  <Field
                    icon={<MapPin className="h-4 w-4" />}
                    type="text"
                    placeholder="Full Address"
                    value={address}
                    onChange={setAddress}
                    required
                  />
                </>
              )}
              <Field
                icon={<Phone className="h-4 w-4" />}
                type="tel"
                placeholder="Phone Number"
                value={phone}
                onChange={setPhone}
                required
              />
              {role === "pharmacy" && (
                <div className="glass rounded-xl p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Siren className="h-4 w-4 text-emergency" />
                    <span className="text-xs text-white/60">Emergency 24/7 Support</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmergencySupport(!emergencySupport)}
                    className={`h-5 w-10 rounded-full relative transition-colors ${emergencySupport ? "bg-emergency" : "bg-white/10"}`}
                  >
                    <motion.div
                      animate={{ x: emergencySupport ? 22 : 2 }}
                      className="absolute top-1 h-3 w-3 rounded-full bg-white"
                    />
                  </button>
                </div>
              )}
            </div>
          )}
          <Field
            icon={<Mail className="h-4 w-4" />}
            type="email"
            placeholder="you@domain.com"
            value={email}
            onChange={setEmail}
            required
          />
          <Field
            icon={<Lock className="h-4 w-4" />}
            type="password"
            placeholder="Password"
            value={password}
            onChange={setPassword}
            required
          />
          <button
            type="submit"
            disabled={loading}
            className={`w-full mt-2 text-white rounded-xl py-3 text-sm font-semibold transition disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer ${
              role === "pharmacy"
                ? "gradient-emergency shadow-glow-red hover:shadow-[0_0_40px_oklch(0.70_0.22_25/0.8)]"
                : "gradient-primary shadow-glow-blue hover:shadow-[0_0_40px_oklch(0.72_0.19_240/0.8)]"
            }`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "signin" ? "Sign in" : `Register as ${role}`}
          </button>
        </form>

        <button
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-5 w-full text-center text-xs text-white/50 hover:text-white"
        >
          {mode === "signin"
            ? "Don't have an account? Sign up"
            : "Already have an account? Sign in"}
        </button>
      </motion.div>
    </div>
  );
}

function Field({
  icon,
  type,
  placeholder,
  value,
  onChange,
  required,
}: {
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">{icon}</span>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full glass rounded-xl pl-10 pr-3 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-electric/60 transition"
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18A10.99 10.99 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.83z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}
