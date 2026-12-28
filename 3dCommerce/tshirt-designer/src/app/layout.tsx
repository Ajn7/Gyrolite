import type {Metadata} from "next";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-400-italic.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-500-italic.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-600-italic.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-700-italic.css";
import "@fontsource/inter/latin-800.css";
import "@fontsource/inter/latin-800-italic.css";
import "@fontsource/montserrat/latin-400.css";
import "@fontsource/montserrat/latin-400-italic.css";
import "@fontsource/montserrat/latin-700.css";
import "@fontsource/montserrat/latin-700-italic.css";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-400-italic.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-700-italic.css";
import "@fontsource/oswald/latin-400.css";
import "@fontsource/oswald/latin-700.css";
import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/playfair-display/latin-400.css";
import "@fontsource/playfair-display/latin-400-italic.css";
import "@fontsource/playfair-display/latin-700.css";
import "@fontsource/playfair-display/latin-700-italic.css";
import "@fontsource/lobster/latin-400.css";
import "@fontsource/roboto-mono/latin-400.css";
import "@fontsource/roboto-mono/latin-400-italic.css";
import "@fontsource/roboto-mono/latin-700.css";
import "@fontsource/roboto-mono/latin-700-italic.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-400-italic.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-500-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "GYROLITe — Custom 3D T-Shirt Designer",
  description:
    "Design custom T-shirts and preview them live on a realistic interactive 3D shirt.",
};

export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en"><body className="font-sans bg-white text-neutral-900 antialiased">{children}</body></html>;
}
