import "./globals.css";
import "driver.js/dist/driver.css";
import Providers from "../components/Providers";

export const metadata = {
  title: "Expensy — Smart Expense Tracker & Financial Manager",
  description: "Track your expenses, investments, and loans effortlessly.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  userScalable: false
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" data-ui-style="minimalism" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var isGuest = localStorage.getItem('expensy_guest_session');
                var cached = !isGuest ? localStorage.getItem('expensy_cached_user') : null;
                var currentUid = null;
                if (cached) {
                  try {
                    var u = JSON.parse(cached);
                    currentUid = u ? (u.rawUid || u.canonicalId || u.uid) : null;
                  } catch(e) {}
                }
                var theme = 'light';
                if (currentUid) {
                  theme = localStorage.getItem('expensy_theme_mode_' + currentUid) || localStorage.getItem('expensy_theme_mode') || localStorage.getItem('theme') || 'light';
                } else {
                  theme = localStorage.getItem('expensy_theme_mode_guest') || localStorage.getItem('expensy_theme_mode') || localStorage.getItem('theme') || 'light';
                }
                if (theme !== 'dark' && theme !== 'light') theme = 'light';
                document.documentElement.setAttribute('data-theme', theme);
                
                var uiStyle = (currentUid && localStorage.getItem('expensy_ui_style_' + currentUid)) || localStorage.getItem('expensy_ui_style') || 'minimalism';
                document.documentElement.setAttribute('data-ui-style', uiStyle);
                
                var iconPath = '/logo.png';
                if (cached) {
                  try {
                    var u = JSON.parse(cached);
                    if (u && !u.isGuest && (u.isPaidPremium || u.isDeveloper || (u.email && u.email.toLowerCase() === 'amitkumarsingh24688@gmail.com'))) {
                      iconPath = '/logo-premium.png';
                    }
                  } catch(e) {}
                }
                var link = document.querySelector("link[rel*='icon']") || document.createElement('link');
                link.type = 'image/png';
                link.rel = 'shortcut icon';
                link.href = iconPath;
                document.getElementsByTagName('head')[0].appendChild(link);

                if (typeof navigator === 'undefined' || navigator.onLine !== false) {
                  setTimeout(function() {
                    try {
                      if (!document.getElementById('expensy-google-fonts')) {
                        var fontLink = document.createElement('link');
                        fontLink.id = 'expensy-google-fonts';
                        fontLink.rel = 'stylesheet';
                        fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700;800;900&family=Inter:wght@400;500;600;700;800&display=swap';
                        document.head.appendChild(fontLink);
                      }
                    } catch(e) {}
                  }, 0);
                }

                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.getRegistrations().then(function(registrations) {
                    for (var i = 0; i < registrations.length; i++) {
                      var reg = registrations[i];
                      var swUrl = (reg.active && reg.active.scriptURL) || (reg.waiting && reg.waiting.scriptURL) || (reg.installing && reg.installing.scriptURL) || '';
                      if (swUrl.indexOf('/sw.js') === -1) {
                        reg.unregister();
                      }
                    }
                  });
                }
                if (typeof caches !== 'undefined') {
                  caches.keys().then(function(names) {
                    for (var i = 0; i < names.length; i++) {
                      if (names[i] !== 'expensy-cache-v1') {
                        caches.delete(names[i]);
                      }
                    }
                  });
                }
              } catch(e) {}
            `,
          }}
        />
        <link rel="icon" href="/logo.png" id="app-favicon" />
        <link rel="apple-touch-icon" href="/logo.png" id="app-apple-touch-icon" />
      </head>
      <body suppressHydrationWarning>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
