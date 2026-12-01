import Script from "next/script";
import "./globals.css";
import { AuthProvider } from "./AuthProvider";
import NavBar from "./NavBar";

export const metadata = {
  title: "Bill Splitter",
  description: "Split a bill between friends, item by item.",
};

// Apply a saved theme before first paint so the page doesn't flash.
const themeScript = `try{var t=localStorage.getItem("bill-splitter-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
      </head>
      <body>
        <AuthProvider>
          <NavBar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
