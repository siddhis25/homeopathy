import { motion } from "framer-motion";
import { ArrowRight, BookOpenText, HardDrive, LockKeyhole, Mail, ShieldCheck, Stethoscope, WifiOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { LogoMark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import { IS_PREVIEW } from "@/app/router";
import { api, API_URL } from "@/lib/api";
import { getState, setSession, updateSettings, useAppState } from "@/store/store";
import { syncNow } from "@/sync/engine";

const features = [
  { icon: Stethoscope, title: "Guided consultations", text: "Structured case-taking with live repertorization and ranked remedies." },
  { icon: BookOpenText, title: "Clinical knowledge", text: "Materia medica, repertory and clinic protocols linked together." },
  { icon: WifiOff, title: "Works offline", text: "Every record is saved on this device first and synced when online." },
];

export default function LoginPage() {
  const session = useAppState((s) => s.session);
  const online = useAppState((s) => s.online);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const [email, setEmail] = useState("doctor@homeoguide.app");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  if (session) return <Navigate to={from} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(undefined);
    try {
      const res = await api.login(email, password);
      updateSettings({ doctor: { ...getState().settings.doctor, ...res.doctor } });
      setSession({ mode: "server", token: res.token, doctor: res.doctor, signedInAt: new Date().toISOString() });
      toast.success(`Welcome back, ${res.doctor.name}`);
      void syncNow();
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const continueOffline = () => {
    setSession({ mode: "local", doctor: getState().settings.doctor, signedInAt: new Date().toISOString() });
    navigate(from, { replace: true });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r bg-surface-muted lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" aria-hidden />
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-primary/10 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 left-10 size-96 rounded-full bg-secondary/10 blur-3xl" aria-hidden />
        <div className="relative flex items-center gap-3">
          <LogoMark className="size-10" />
          <div>
            <p className="text-lg font-semibold tracking-tight">HomeoGuide</p>
            <p className="text-xs text-subtle">Clinical decision support for homeopathy</p>
          </div>
        </div>
        <div className="relative max-w-lg space-y-8">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Every consultation, <span className="text-primary">clearer and faster.</span>
          </h1>
          <ul className="space-y-5">
            {features.map(({ icon: Icon, title, text }, i) => (
              <motion.li key={title} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border bg-surface text-primary shadow-sm">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-muted-foreground">{text}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-subtle">
          <ShieldCheck className="size-4" aria-hidden /> Patient data stays on this device unless you connect a clinic server.
        </p>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm space-y-8">
          {IS_PREVIEW ? (
            <p role="note" className="rounded-xl border border-secondary/30 bg-secondary-soft px-4 py-3 text-sm text-foreground">
              <strong>Demo preview.</strong> No server is connected here. Choose <em>Continue with offline workspace</em> to explore with sample patients. Anything you add stays in this browser.
            </p>
          ) : null}
          <div className="space-y-2">
            <LogoMark className="size-10 lg:hidden" />
            <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
            <p className="text-sm text-muted-foreground">Connect to your clinic server to sync records across devices.</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Email" htmlFor="email" required>
              <Input id="email" type="email" autoComplete="username" leading={<Mail />} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Password" htmlFor="password" required error={error}>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                leading={<LockKeyhole />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "password-error" : undefined}
                required
              />
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!online}>
              Sign in <ArrowRight />
            </Button>
            {!online ? <p className="text-center text-xs text-warning-foreground">You're offline. Use the offline workspace below.</p> : null}
          </form>

          <div className="flex items-center gap-3 text-xs text-subtle">
            <Separator className="flex-1" /> or <Separator className="flex-1" />
          </div>

          <Button variant="outline" size="lg" className="w-full" onClick={continueOffline}>
            <HardDrive /> Continue with offline workspace
          </Button>
          <p className="text-center text-xs text-subtle">
            Server: <span className="font-mono">{API_URL}</span>
          </p>
        </motion.div>
      </main>
    </div>
  );
}
