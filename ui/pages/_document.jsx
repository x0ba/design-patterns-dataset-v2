import { Html, Head, Main, NextScript } from 'next/document'
export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="stylesheet" href="/style.css" />
        <link rel="preload" href="/state" as="fetch" crossOrigin="anonymous" />
        <link rel="preload" href="/book" as="fetch" crossOrigin="anonymous" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
