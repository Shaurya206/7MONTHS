import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { anniversary } from './config/anniversary.js'
import './index.css'

document.title = anniversary.pageTitle
document.querySelector('meta[name="description"]')?.setAttribute('content', anniversary.metaDescription)
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', anniversary.palette.cream)

for (const [family, source] of [['Anniversary Display', anniversary.fontPaths.display], ['Anniversary Sans', anniversary.fontPaths.body]]) {
  const font = new FontFace(family, `url(${source})`, { weight: '400 700' })
  document.fonts.add(font)
  font.load().catch(() => {})
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
