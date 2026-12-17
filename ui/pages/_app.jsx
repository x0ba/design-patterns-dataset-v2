import localFont from 'next/font/local'
import ToolHints from '../ToolHints'
import './workspace.css'
import './workbench.css'
import './design.css'
import './model.css'

const sans = localFont({
  src: [
    {
      path: '../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2',
      weight: '400',
    },
    {
      path: '../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2',
      weight: '500',
    },
    {
      path: '../../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2',
      weight: '600',
    },
  ],
  display: 'optional',
})
const mono = localFont({
  src: '../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
  display: 'optional',
  adjustFontFallback: false,
})
export default function App({ Component, pageProps }) {
  return (
    <>
      <style jsx global>{`
        :root {
          --sans: ${sans.style.fontFamily};
          --mono: ${mono.style.fontFamily};
        }
      `}</style>
      <Component {...pageProps} />
      <ToolHints />
    </>
  )
}
import './graphs.css'
