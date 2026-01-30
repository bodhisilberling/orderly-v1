'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Coffee, ArrowLeft, Printer, Download, Loader2 } from 'lucide-react'
import Link from 'next/link'

interface Table {
  id: string
  code: string
  display_name: string
  active: boolean
}

export default function QRCodesPage() {
  const router = useRouter()
  const params = useParams()
  const slug = params.slug as string
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [restaurantName, setRestaurantName] = useState('')
  const printRef = useRef<HTMLDivElement>(null)

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      const res = await fetch(`/api/staff/auth?slug=${slug}`)
      if (!res.ok) {
        router.push(`/r/${slug}/staff/login`)
        return
      }
      const data = await res.json()
      setRestaurantName(data.restaurantName || '')
      setAuthenticated(true)
    }
    checkAuth()
  }, [router, slug])

  // Fetch tables
  useEffect(() => {
    const fetchTables = async () => {
      if (!authenticated) return
      
      try {
        const res = await fetch(`/api/tables?slug=${slug}`)
        if (res.ok) {
          const data = await res.json()
          setTables(data.tables)
        }
      } catch (err) {
        console.error('Failed to fetch tables:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchTables()
  }, [authenticated, slug])

  const getTableUrl = (tableCode: string) => {
    if (typeof window === 'undefined') return ''
    return `${window.location.origin}/r/${slug}/t/${tableCode}`
  }

  const handlePrintAll = () => {
    const printContent = printRef.current
    if (!printContent) return

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Codes - ${restaurantName}</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: system-ui, -apple-system, sans-serif; }
            .page { 
              display: grid; 
              grid-template-columns: repeat(2, 1fr); 
              gap: 20px; 
              padding: 20px;
            }
            .qr-card {
              border: 2px solid #000;
              border-radius: 12px;
              padding: 24px;
              text-align: center;
              page-break-inside: avoid;
            }
            .qr-card h2 {
              font-size: 24px;
              margin-bottom: 16px;
            }
            .qr-card svg {
              width: 180px;
              height: 180px;
            }
            .qr-card p {
              margin-top: 16px;
              font-size: 14px;
              color: #666;
            }
            .restaurant-name {
              font-size: 12px;
              color: #999;
              margin-top: 8px;
            }
            @media print {
              .page { padding: 10px; }
              .qr-card { border-width: 1px; }
            }
          </style>
        </head>
        <body>
          <div class="page">
            ${tables.map(table => `
              <div class="qr-card">
                <h2>${table.display_name}</h2>
                ${document.getElementById(`qr-${table.code}`)?.innerHTML || ''}
                <p>Scan to order</p>
                <p class="restaurant-name">${restaurantName}</p>
              </div>
            `).join('')}
          </div>
          <script>window.onload = () => { window.print(); window.close(); }</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const handleDownloadQR = (tableCode: string, displayName: string) => {
    const svg = document.getElementById(`qr-svg-${tableCode}`)
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()
    
    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx?.drawImage(img, 0, 0)
      
      const a = document.createElement('a')
      a.download = `qr-${displayName.toLowerCase().replace(/\s+/g, '-')}.png`
      a.href = canvas.toDataURL('image/png')
      a.click()
    }
    
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center gap-2">
            <Link href={`/r/${slug}/staff/orders`} className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <Coffee className="h-6 w-6 text-primary" />
            <div>
              <span className="font-semibold text-lg text-foreground">{restaurantName}</span>
              <Badge variant="secondary" className="ml-2">QR Codes</Badge>
            </div>
          </div>
          <Button onClick={handlePrintAll} disabled={loading || tables.length === 0}>
            <Printer className="h-4 w-4 mr-2" />
            Print All
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-6xl mx-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : tables.length === 0 ? (
          <div className="text-center py-12">
            <Coffee className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No tables configured</p>
          </div>
        ) : (
          <div ref={printRef} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => (
              <Card key={table.id} className="text-center">
                <CardHeader>
                  <CardTitle className="text-2xl font-bold">
                    {table.display_name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div id={`qr-${table.code}`} className="flex justify-center">
                    <QRCodeSVG
                      id={`qr-svg-${table.code}`}
                      value={getTableUrl(table.code)}
                      size={180}
                      level="H"
                      includeMargin
                      className="rounded-lg"
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Scan to order at this table
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownloadQR(table.code, table.display_name)}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download PNG
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
