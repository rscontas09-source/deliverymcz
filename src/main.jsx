import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { LojaProvider } from './lib/loja.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(<LojaProvider><App /></LojaProvider>)
