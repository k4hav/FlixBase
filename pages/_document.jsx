import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
 <Head>
  {/* Fonts */}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800;900&family=Inter:ital,wght@0,300;0,400;0,500;0,600;1,300&display=swap" rel="stylesheet" />

  {/* Favicon */}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="shortcut icon" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/icons/icon-192.png" />
  <link rel="manifest" href="/site.webmanifest" />

  {/* Theme */}
  <meta name="theme-color" content="#0d0d0f" />
  <meta name="msapplication-TileColor" content="#0d0d0f" />

  {/* Primary SEO */}
  <meta name="author" content="FlixBase" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="googlebot" content="index, follow" />

  {/* Open Graph */}
  <meta property="og:site_name" content="FlixBase" />
  <meta property="og:locale" content="en_IN" />

  {/* Twitter */}

  {/* Mobile */}
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="FlixBase" />
  <meta name="application-name" content="FlixBase" />


  {/* JSON-LD Structured Data */}
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "FlixBase",
      "url": "https://flix-base.vercel.app",
      "description": "Free movie download website. Watch and download Bollywood, Hollywood, Hindi dubbed movies, web series and anime online for free.",
      "inLanguage": ["en", "hi"],
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://flix-base.vercel.app/?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    })}}
  />
</Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
