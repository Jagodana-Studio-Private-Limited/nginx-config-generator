"use client";

import { useState, useCallback } from "react";
import { Copy, Check, Server, RefreshCw, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { motion } from "framer-motion";

type ConfigType = "reverse_proxy" | "static" | "load_balancer" | "redirect";
type LbMethod = "round_robin" | "least_conn" | "ip_hash";

interface BackendServer {
  id: string;
  address: string;
  weight: number;
}

interface FormState {
  configType: ConfigType;
  serverName: string;
  listenPort: string;
  enableSSL: boolean;
  sslCertPath: string;
  sslKeyPath: string;
  forceHttps: boolean;
  rootPath: string;
  indexFile: string;
  proxyPass: string;
  proxyTimeout: string;
  proxyHeaders: boolean;
  wsSupport: boolean;
  redirectTo: string;
  redirectCode: "301" | "302";
  lbMethod: LbMethod;
  backends: BackendServer[];
  gzip: boolean;
  accessLog: string;
  errorLog: string;
  clientMaxBodySize: string;
}

const defaultForm: FormState = {
  configType: "reverse_proxy",
  serverName: "example.com",
  listenPort: "80",
  enableSSL: false,
  sslCertPath: "/etc/letsencrypt/live/example.com/fullchain.pem",
  sslKeyPath: "/etc/letsencrypt/live/example.com/privkey.pem",
  forceHttps: true,
  rootPath: "/var/www/html",
  indexFile: "index.html index.htm",
  proxyPass: "http://127.0.0.1:3000",
  proxyTimeout: "60",
  proxyHeaders: true,
  wsSupport: false,
  redirectTo: "https://www.example.com",
  redirectCode: "301",
  lbMethod: "round_robin",
  backends: [
    { id: "1", address: "127.0.0.1:3001", weight: 1 },
    { id: "2", address: "127.0.0.1:3002", weight: 1 },
  ],
  gzip: true,
  accessLog: "/var/log/nginx/access.log",
  errorLog: "/var/log/nginx/error.log",
  clientMaxBodySize: "10m",
};

function generateConfig(f: FormState): string {
  const lines: string[] = [];
  const domain = f.serverName || "example.com";

  if (f.enableSSL && f.forceHttps) {
    lines.push(`server {`);
    lines.push(`    listen 80;`);
    lines.push(`    listen [::]:80;`);
    lines.push(`    server_name ${domain} www.${domain};`);
    lines.push(``);
    lines.push(`    return 301 https://$host$request_uri;`);
    lines.push(`}`);
    lines.push(``);
  }

  lines.push(`server {`);

  if (f.enableSSL) {
    lines.push(`    listen 443 ssl http2;`);
    lines.push(`    listen [::]:443 ssl http2;`);
  } else {
    const port = f.listenPort || "80";
    lines.push(`    listen ${port};`);
    lines.push(`    listen [::]:${port};`);
  }

  lines.push(`    server_name ${domain} www.${domain};`);
  lines.push(``);

  if (f.enableSSL) {
    lines.push(`    # SSL Configuration`);
    lines.push(`    ssl_certificate     ${f.sslCertPath};`);
    lines.push(`    ssl_certificate_key ${f.sslKeyPath};`);
    lines.push(`    ssl_protocols       TLSv1.2 TLSv1.3;`);
    lines.push(`    ssl_ciphers         HIGH:!aNULL:!MD5;`);
    lines.push(`    ssl_session_cache   shared:SSL:10m;`);
    lines.push(`    ssl_session_timeout 10m;`);
    lines.push(
      `    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`
    );
    lines.push(``);
  }

  if (f.gzip) {
    lines.push(`    # Gzip Compression`);
    lines.push(`    gzip on;`);
    lines.push(`    gzip_vary on;`);
    lines.push(`    gzip_min_length 1024;`);
    lines.push(`    gzip_proxied expired no-cache no-store private auth;`);
    lines.push(
      `    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml;`
    );
    lines.push(``);
  }

  if (f.accessLog || f.errorLog) {
    lines.push(`    # Logs`);
    if (f.accessLog) lines.push(`    access_log ${f.accessLog};`);
    if (f.errorLog) lines.push(`    error_log  ${f.errorLog};`);
    lines.push(``);
  }

  if (f.clientMaxBodySize) {
    lines.push(`    client_max_body_size ${f.clientMaxBodySize};`);
    lines.push(``);
  }

  if (f.configType === "static") {
    lines.push(`    root  ${f.rootPath || "/var/www/html"};`);
    lines.push(`    index ${f.indexFile || "index.html"};`);
    lines.push(``);
    lines.push(`    location / {`);
    lines.push(`        try_files $uri $uri/ =404;`);
    lines.push(`    }`);
    lines.push(``);
    lines.push(`    # Cache static assets`);
    lines.push(`    location ~* \\.(jpg|jpeg|png|gif|ico|css|js|woff2)$ {`);
    lines.push(`        expires 1y;`);
    lines.push(`        add_header Cache-Control "public, immutable";`);
    lines.push(`    }`);
  } else if (f.configType === "reverse_proxy") {
    const upstream = f.proxyPass || "http://127.0.0.1:3000";
    const timeout = f.proxyTimeout || "60";
    lines.push(`    location / {`);
    lines.push(`        proxy_pass         ${upstream};`);
    lines.push(`        proxy_http_version 1.1;`);
    if (f.wsSupport) {
      lines.push(`        proxy_set_header   Upgrade $http_upgrade;`);
      lines.push(`        proxy_set_header   Connection "upgrade";`);
    } else {
      lines.push(`        proxy_set_header   Connection "";`);
    }
    if (f.proxyHeaders) {
      lines.push(`        proxy_set_header   Host              $host;`);
      lines.push(`        proxy_set_header   X-Real-IP         $remote_addr;`);
      lines.push(
        `        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;`
      );
      lines.push(`        proxy_set_header   X-Forwarded-Proto $scheme;`);
    }
    lines.push(`        proxy_connect_timeout ${timeout}s;`);
    lines.push(`        proxy_read_timeout    ${timeout}s;`);
    lines.push(`        proxy_send_timeout    ${timeout}s;`);
    lines.push(`    }`);
  } else if (f.configType === "redirect") {
    const code = f.redirectCode || "301";
    const target = f.redirectTo || "https://www.example.com";
    lines.push(`    location / {`);
    lines.push(`        return ${code} ${target}$request_uri;`);
    lines.push(`    }`);
  }

  lines.push(`}`);

  if (f.configType === "load_balancer") {
    const upstreamLines: string[] = [];
    upstreamLines.push(`upstream backend {`);
    if (f.lbMethod === "least_conn") {
      upstreamLines.push(`    least_conn;`);
    } else if (f.lbMethod === "ip_hash") {
      upstreamLines.push(`    ip_hash;`);
    } else {
      upstreamLines.push(`    # round-robin (default)`);
    }
    for (const s of f.backends) {
      const w = s.weight > 1 ? ` weight=${s.weight}` : "";
      upstreamLines.push(`    server ${s.address}${w};`);
    }
    upstreamLines.push(`}`);
    upstreamLines.push(``);

    const insertAt = lines.length - 1;
    lines.splice(insertAt, 0, `    location / {`);
    lines.splice(insertAt + 1, 0, `        proxy_pass         http://backend;`);
    lines.splice(insertAt + 2, 0, `        proxy_http_version 1.1;`);
    lines.splice(
      insertAt + 3,
      0,
      `        proxy_set_header   Host            $host;`
    );
    lines.splice(
      insertAt + 4,
      0,
      `        proxy_set_header   X-Real-IP       $remote_addr;`
    );
    lines.splice(
      insertAt + 5,
      0,
      `        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;`
    );
    lines.splice(insertAt + 6, 0, `    }`);

    return [...upstreamLines, ...lines].join("\n");
  }

  return lines.join("\n");
}

function Toggle({
  checked,
  onChange,
  label,
  sublabel,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sublabel?: string;
}) {
  return (
    <div
      className="flex items-center justify-between rounded-lg bg-muted/40 p-3 cursor-pointer"
      onClick={() => onChange(!checked)}
    >
      <div>
        <p className="text-sm font-medium">{label}</p>
        {sublabel && (
          <p className="text-xs text-muted-foreground">{sublabel}</p>
        )}
      </div>
      <div
        className={`relative w-10 h-6 rounded-full transition-colors ${
          checked ? "bg-brand" : "bg-muted-foreground/30"
        }`}
      >
        <div
          className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </div>
    </div>
  );
}

function FieldLabel({
  children,
  htmlFor,
  small,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  small?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block font-medium text-foreground ${small ? "text-xs" : "text-sm"}`}
    >
      {children}
    </label>
  );
}

const CONFIG_TYPES: { value: ConfigType; label: string }[] = [
  { value: "reverse_proxy", label: "Reverse Proxy" },
  { value: "static", label: "Static Site" },
  { value: "load_balancer", label: "Load Balancer" },
  { value: "redirect", label: "Redirect" },
];

const LB_METHODS: { value: LbMethod; label: string }[] = [
  { value: "round_robin", label: "Round Robin (default)" },
  { value: "least_conn", label: "Least Connections" },
  { value: "ip_hash", label: "IP Hash (sticky sessions)" },
];

export function NginxConfigGeneratorTool() {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [copied, setCopied] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const config = generateConfig(form);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(config);
      setCopied(true);
      toast.success("Config copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed — please select and copy manually.");
    }
  }, [config]);

  const handleReset = useCallback(() => {
    setForm(defaultForm);
    toast.info("Form reset to defaults.");
  }, []);

  const addBackend = useCallback(() => {
    setForm((prev) => ({
      ...prev,
      backends: [
        ...prev.backends,
        { id: Date.now().toString(), address: "127.0.0.1:3003", weight: 1 },
      ],
    }));
  }, []);

  const removeBackend = useCallback((id: string) => {
    setForm((prev) => ({
      ...prev,
      backends: prev.backends.filter((b) => b.id !== id),
    }));
  }, []);

  const updateBackendAddr = useCallback((id: string, address: string) => {
    setForm((prev) => ({
      ...prev,
      backends: prev.backends.map((b) =>
        b.id === id ? { ...b, address } : b
      ),
    }));
  }, []);

  const updateBackendWeight = useCallback((id: string, weight: number) => {
    setForm((prev) => ({
      ...prev,
      backends: prev.backends.map((b) =>
        b.id === id ? { ...b, weight } : b
      ),
    }));
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="max-w-5xl mx-auto"
    >
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: Form */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-border/50 bg-card p-6 space-y-5">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
              <Server className="h-5 w-5 text-brand" />
              <h2 className="font-semibold text-base">Configuration Options</h2>
            </div>

            {/* Config Type */}
            <div className="space-y-1.5">
              <FieldLabel>Configuration Type</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                {CONFIG_TYPES.map((ct) => (
                  <button
                    key={ct.value}
                    type="button"
                    onClick={() => set("configType", ct.value)}
                    className={`px-3 py-2 text-sm rounded-lg border transition-colors text-left ${
                      form.configType === ct.value
                        ? "border-brand bg-brand/10 text-brand font-medium"
                        : "border-border/50 bg-muted/30 text-muted-foreground hover:border-brand/40"
                    }`}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Domain */}
            <div className="space-y-1.5">
              <FieldLabel htmlFor="serverName">Domain Name</FieldLabel>
              <Input
                id="serverName"
                placeholder="example.com"
                value={form.serverName}
                onChange={(e) => set("serverName", e.target.value)}
              />
            </div>

            {/* SSL Toggle */}
            <Toggle
              checked={form.enableSSL}
              onChange={(v) => set("enableSSL", v)}
              label="Enable SSL / HTTPS"
              sublabel="Uses Let's Encrypt paths by default"
            />

            {form.enableSSL && (
              <div className="space-y-3 pl-3 border-l-2 border-brand/30">
                <div className="space-y-1">
                  <FieldLabel htmlFor="sslCert" small>
                    SSL Certificate Path
                  </FieldLabel>
                  <Input
                    id="sslCert"
                    className="text-xs font-mono"
                    value={form.sslCertPath}
                    onChange={(e) => set("sslCertPath", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <FieldLabel htmlFor="sslKey" small>
                    SSL Key Path
                  </FieldLabel>
                  <Input
                    id="sslKey"
                    className="text-xs font-mono"
                    value={form.sslKeyPath}
                    onChange={(e) => set("sslKeyPath", e.target.value)}
                  />
                </div>
                <Toggle
                  checked={form.forceHttps}
                  onChange={(v) => set("forceHttps", v)}
                  label="Force HTTP → HTTPS redirect"
                />
              </div>
            )}

            {!form.enableSSL && (
              <div className="space-y-1.5">
                <FieldLabel htmlFor="port">Listen Port</FieldLabel>
                <Input
                  id="port"
                  placeholder="80"
                  value={form.listenPort}
                  onChange={(e) => set("listenPort", e.target.value)}
                />
              </div>
            )}

            {/* Type-specific fields */}
            {form.configType === "reverse_proxy" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="proxyPass">Proxy Pass URL</FieldLabel>
                  <Input
                    id="proxyPass"
                    placeholder="http://127.0.0.1:3000"
                    className="font-mono text-sm"
                    value={form.proxyPass}
                    onChange={(e) => set("proxyPass", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="timeout">Timeout (seconds)</FieldLabel>
                  <Input
                    id="timeout"
                    type="number"
                    min={1}
                    max={600}
                    value={form.proxyTimeout}
                    onChange={(e) => set("proxyTimeout", e.target.value)}
                  />
                </div>
                <Toggle
                  checked={form.proxyHeaders}
                  onChange={(v) => set("proxyHeaders", v)}
                  label="Forward proxy headers"
                  sublabel="X-Real-IP, X-Forwarded-For, etc."
                />
                <Toggle
                  checked={form.wsSupport}
                  onChange={(v) => set("wsSupport", v)}
                  label="WebSocket support"
                  sublabel="Adds Upgrade + Connection headers"
                />
              </div>
            )}

            {form.configType === "static" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="root">Root Directory</FieldLabel>
                  <Input
                    id="root"
                    className="font-mono text-sm"
                    placeholder="/var/www/html"
                    value={form.rootPath}
                    onChange={(e) => set("rootPath", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="index">Index Files</FieldLabel>
                  <Input
                    id="index"
                    className="font-mono text-sm"
                    placeholder="index.html index.htm"
                    value={form.indexFile}
                    onChange={(e) => set("indexFile", e.target.value)}
                  />
                </div>
              </div>
            )}

            {form.configType === "redirect" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="redirectTo">Redirect To</FieldLabel>
                  <Input
                    id="redirectTo"
                    className="font-mono text-sm"
                    placeholder="https://www.example.com"
                    value={form.redirectTo}
                    onChange={(e) => set("redirectTo", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <FieldLabel>Redirect Code</FieldLabel>
                  <div className="flex gap-2">
                    {(["301", "302"] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => set("redirectCode", code)}
                        className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                          form.redirectCode === code
                            ? "border-brand bg-brand/10 text-brand font-medium"
                            : "border-border/50 bg-muted/30 text-muted-foreground hover:border-brand/40"
                        }`}
                      >
                        {code}{" "}
                        {code === "301" ? "Permanent" : "Temporary"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {form.configType === "load_balancer" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <FieldLabel>Load Balancing Method</FieldLabel>
                  <div className="space-y-1">
                    {LB_METHODS.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => set("lbMethod", m.value)}
                        className={`w-full px-3 py-2 text-sm rounded-lg border transition-colors text-left ${
                          form.lbMethod === m.value
                            ? "border-brand bg-brand/10 text-brand font-medium"
                            : "border-border/50 bg-muted/30 text-muted-foreground hover:border-brand/40"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <FieldLabel>Backend Servers</FieldLabel>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1"
                      onClick={addBackend}
                    >
                      <Plus className="h-3 w-3" /> Add
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {form.backends.map((b) => (
                      <div key={b.id} className="flex gap-2 items-center">
                        <Input
                          className="font-mono text-xs flex-1"
                          placeholder="127.0.0.1:3001"
                          value={b.address}
                          onChange={(e) =>
                            updateBackendAddr(b.id, e.target.value)
                          }
                        />
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          className="w-16 text-xs text-center"
                          title="Weight"
                          value={b.weight}
                          onChange={(e) =>
                            updateBackendWeight(
                              b.id,
                              parseInt(e.target.value, 10) || 1
                            )
                          }
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => removeBackend(b.id)}
                          disabled={form.backends.length <= 1}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Advanced Options */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                <span
                  className={`inline-block transition-transform ${
                    showAdvanced ? "rotate-90" : ""
                  }`}
                >
                  ▶
                </span>{" "}
                Advanced Options
              </button>
              {showAdvanced && (
                <div className="mt-3 space-y-3 pl-3 border-l-2 border-border/40">
                  <Toggle
                    checked={form.gzip}
                    onChange={(v) => set("gzip", v)}
                    label="Enable gzip compression"
                  />
                  <div className="space-y-1">
                    <FieldLabel htmlFor="clientMax" small>
                      client_max_body_size
                    </FieldLabel>
                    <Input
                      id="clientMax"
                      className="text-xs"
                      placeholder="10m"
                      value={form.clientMaxBodySize}
                      onChange={(e) => set("clientMaxBodySize", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <FieldLabel htmlFor="accessLog" small>
                      access_log path
                    </FieldLabel>
                    <Input
                      id="accessLog"
                      className="text-xs font-mono"
                      value={form.accessLog}
                      onChange={(e) => set("accessLog", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <FieldLabel htmlFor="errorLog" small>
                      error_log path
                    </FieldLabel>
                    <Input
                      id="errorLog"
                      className="text-xs font-mono"
                      value={form.errorLog}
                      onChange={(e) => set("errorLog", e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2 text-muted-foreground"
              onClick={handleReset}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset to Defaults
            </Button>
          </div>
        </div>

        {/* Right: Output */}
        <div className="space-y-3">
          <div className="rounded-2xl border border-border/50 bg-card overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-muted/30">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-400" />
                <span className="w-3 h-3 rounded-full bg-yellow-400" />
                <span className="w-3 h-3 rounded-full bg-green-400" />
                <span className="ml-2 text-xs text-muted-foreground font-mono truncate max-w-[160px]">
                  sites-available/{form.serverName || "example.com"}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1.5 shrink-0"
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-green-500" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </Button>
            </div>
            <pre className="min-h-[480px] font-mono text-xs overflow-auto p-4 leading-relaxed bg-[oklch(0.12_0_0)] text-[oklch(0.88_0_0)] dark:bg-[oklch(0.1_0_0)]">
              {config}
            </pre>
          </div>

          <div className="rounded-xl border border-brand/20 bg-brand/5 p-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">How to apply:</strong> Save
              this to{" "}
              <code className="text-[10px] bg-muted px-1 py-0.5 rounded">
                /etc/nginx/sites-available/{form.serverName || "example.com"}
              </code>
              , then symlink it, verify with{" "}
              <code className="text-[10px] bg-muted px-1 py-0.5 rounded">
                nginx -t
              </code>
              , and reload with{" "}
              <code className="text-[10px] bg-muted px-1 py-0.5 rounded">
                systemctl reload nginx
              </code>
              .
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
