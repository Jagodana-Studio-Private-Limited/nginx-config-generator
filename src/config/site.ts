export const siteConfig = {
  name: "Nginx Config Generator",
  title: "Nginx Config Generator — Free Online Nginx Configuration Builder",
  description:
    "Generate production-ready nginx configuration files instantly. Build server blocks, reverse proxy, SSL/TLS, load balancer, and redirect configs with a visual form — no syntax knowledge required.",
  url: "https://nginx-config-generator.tools.jagodana.com",
  ogImage: "/opengraph-image",

  // Header
  headerIcon: "Server",
  brandAccentColor: "#0ea5e9",

  // SEO
  keywords: [
    "nginx config generator",
    "nginx configuration builder",
    "nginx reverse proxy generator",
    "nginx server block generator",
    "nginx ssl config generator",
    "nginx load balancer config",
    "online nginx configurator",
    "free nginx config tool",
  ],
  applicationCategory: "DeveloperApplication",

  // Theme
  themeColor: "#0369a1",

  // Branding
  creator: "Jagodana",
  creatorUrl: "https://jagodana.com",
  twitterHandle: "@jagodana",

  // Social Profiles
  socialProfiles: [
    "https://twitter.com/jagodana",
  ],

  // Links
  links: {
    github:
      "https://github.com/Jagodana-Studio-Private-Limited/nginx-config-generator",
    website: "https://jagodana.com",
  },

  // Footer
  footer: {
    about:
      "Free online tool to generate production-ready nginx configuration files. Supports server blocks, reverse proxy, SSL, load balancing, and redirects — all without writing a single line by hand.",
    featuresTitle: "Features",
    features: [
      "Reverse proxy config",
      "SSL/TLS termination",
      "Load balancer setup",
      "HTTP → HTTPS redirects",
    ],
  },

  // Hero Section
  hero: {
    badge: "Free Nginx Config Builder",
    titleLine1: "Generate Nginx Configs",
    titleGradient: "In Seconds",
    subtitle:
      "Stop Googling nginx syntax. Pick your use-case, fill in the fields, and get a ready-to-paste nginx server block — with SSL, reverse proxy, load balancing, and more.",
  },

  // Feature Cards
  featureCards: [
    {
      icon: "🔀",
      title: "Reverse Proxy",
      description:
        "Route traffic to any backend — Node, Docker, FastAPI, or any HTTP service — with a single click.",
    },
    {
      icon: "🔒",
      title: "SSL / TLS Ready",
      description:
        "Generates the correct ssl_certificate, ssl_protocols, and HSTS headers for modern HTTPS.",
    },
    {
      icon: "⚖️",
      title: "Load Balancer",
      description:
        "Round-robin, least-connections, or IP-hash upstream blocks for multiple backend servers.",
    },
  ],

  // Related Tools
  relatedTools: [
    {
      name: "Docker Run → Compose",
      url: "https://docker-run-to-compose-converter.tools.jagodana.com",
      icon: "🐳",
      description: "Convert docker run commands to Docker Compose YAML.",
    },
    {
      name: "htaccess Generator",
      url: "https://htaccess-generator.tools.jagodana.com",
      icon: "⚙️",
      description: "Generate Apache .htaccess rules visually.",
    },
    {
      name: "Security Headers Generator",
      url: "https://security-headers-generator.tools.jagodana.com",
      icon: "🛡️",
      description: "Build CSP, HSTS, and X-Frame-Options headers.",
    },
    {
      name: "HTTP Cache Headers Generator",
      url: "https://http-cache-headers-generator.tools.jagodana.com",
      icon: "⚡",
      description: "Generate Cache-Control and Vary headers.",
    },
    {
      name: "SSL Checker",
      url: "https://ssl-checker.tools.jagodana.com",
      icon: "🔐",
      description: "Check SSL certificate validity and expiration.",
    },
    {
      name: "Curl to Fetch",
      url: "https://curl-to-fetch.tools.jagodana.com",
      icon: "🌐",
      description: "Convert cURL commands to JavaScript fetch calls.",
    },
  ],

  // HowTo Steps
  howToSteps: [
    {
      name: "Choose Configuration Type",
      text: "Select the nginx use-case: static site, reverse proxy, SSL redirect, or load balancer.",
      url: "",
    },
    {
      name: "Fill in the Fields",
      text: "Enter your domain, backend address, SSL cert paths, and any custom options.",
      url: "",
    },
    {
      name: "Copy and Paste",
      text: "Copy the generated nginx config and paste it into /etc/nginx/sites-available/ on your server.",
      url: "",
    },
  ],
  howToTotalTime: "PT1M",

  // FAQ
  faq: [
    {
      question: "What is nginx and what is it used for?",
      answer:
        "Nginx is a high-performance web server, reverse proxy, and load balancer. It's commonly used to serve static files, proxy requests to application servers (Node.js, Python, Ruby, etc.), terminate SSL, and distribute traffic across multiple backends.",
    },
    {
      question: "Do I need to know nginx syntax to use this tool?",
      answer:
        "No. This tool generates valid nginx configuration from a visual form. Just fill in your domain, backend URL, and options — the tool handles the syntax, directives, and best-practice settings automatically.",
    },
    {
      question: "Where do I put the generated nginx config file?",
      answer:
        "On Ubuntu/Debian, save it to /etc/nginx/sites-available/your-domain and symlink it: sudo ln -s /etc/nginx/sites-available/your-domain /etc/nginx/sites-enabled/. Then run sudo nginx -t to verify syntax and sudo systemctl reload nginx to apply.",
    },
    {
      question: "Does this tool support Let's Encrypt / Certbot SSL paths?",
      answer:
        "Yes. When you enable SSL, the generated config uses the standard Certbot paths (/etc/letsencrypt/live/yourdomain/fullchain.pem and privkey.pem), so it works out-of-the-box after running certbot --nginx.",
    },
  ],

  pages: {
    "/": {
      title:
        "Nginx Config Generator — Free Online Nginx Configuration Builder",
      description:
        "Generate production-ready nginx configuration files instantly. Build server blocks, reverse proxy, SSL/TLS, load balancer, and redirect configs with a visual form.",
      changeFrequency: "weekly" as const,
      priority: 1,
    },
  },
} as const;

export type SiteConfig = typeof siteConfig;
