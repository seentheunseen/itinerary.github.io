// Shown when this browser has no Firebase config yet (same choices as the old
// setup screen: connect a database, or try the offline demo).
import { useState, type FormEvent } from "react";
import { ArrowLeft, Database } from "lucide-react";
import { Field } from "@/components/field";
import { ThemeMenu } from "@/components/theme-menu";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { makeConfig } from "@/lib/firebase";
import type { FirebaseConfig } from "@/lib/types";

export function FirebaseForm({ onConnect, submitLabel, initial }: { onConnect: (c: FirebaseConfig) => void; submitLabel: string; initial?: { apiKey: string; databaseURL: string } }) {
  const [apiKey, setApiKey] = useState(initial?.apiKey ?? "");
  const [url, setUrl] = useState(initial?.databaseURL ?? "");
  const [tried, setTried] = useState(false);
  const urlOk = /^https:\/\/.+/.test(url.trim());
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!apiKey.trim() || !urlOk) return;
    onConnect(makeConfig(apiKey.trim(), url.trim()));
  };
  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <Field label="API key" error={tried && !apiKey.trim() ? "Enter the apiKey from your Firebase web app" : ""}>
        <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="AIzaSy…" autoComplete="off" spellCheck={false} />
      </Field>
      <Field label="Database URL" error={tried && !urlOk ? "Enter the databaseURL, starting with https://" : ""}>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://your-project.firebaseio.com" inputMode="url" spellCheck={false} />
      </Field>
      <Button type="submit" size="lg" className="h-11">
        {submitLabel}
      </Button>
    </form>
  );
}

export function SetupScreen({ onConnect, onDemo }: { onConnect: (c: FirebaseConfig) => void; onDemo: () => void }) {
  const steps = [
    <>Open the <a className="font-medium underline underline-offset-4" href="https://console.firebase.google.com" target="_blank" rel="noreferrer">Firebase console</a></>,
    <>Create a project and add a web app</>,
    <>Turn on Realtime Database</>,
    <>Copy its <code className="rounded bg-muted px-1 py-0.5 text-[13px]">apiKey</code> and <code className="rounded bg-muted px-1 py-0.5 text-[13px]">databaseURL</code> below</>,
  ];
  return (
    <div className="min-h-svh">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-2">
        <Button asChild variant="ghost" className="h-10 gap-1.5 px-2.5">
          <a href="../"><ArrowLeft aria-hidden /> Trips</a>
        </Button>
        <ThemeMenu />
      </div>
      <main className="mx-auto max-w-lg px-4 pt-6 pb-16">
        <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
          <Database className="size-6" aria-hidden />
        </span>
        <h1 className="text-[2rem] leading-tight font-bold tracking-tight">Connect your trip database</h1>
        <p className="mt-2 text-muted-foreground">Trips sync live between your devices through Firebase. Setup takes about two minutes.</p>
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Firebase setup</CardTitle>
            <CardDescription>
              <ol className="mt-2 grid gap-2">
                {steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
                    <span className="pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FirebaseForm onConnect={onConnect} submitLabel="Connect and open trip" />
          </CardContent>
        </Card>
        <div className="mt-6 text-center">
          <Button variant="link" onClick={onDemo}>
            Try the demo instead (offline, nothing is saved)
          </Button>
        </div>
      </main>
    </div>
  );
}
