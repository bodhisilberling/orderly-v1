'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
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
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [baseUrl, setBaseUrl] = useState('')

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      const res = await fetch('/api/staff/auth')
      if (!res.ok) {
        router.push('/staff/login')
        return
      }
      setAuthenticated(true)
    }
    checkAuth()
  }, [router])

  // Get base URL
  useEffect(() => {
    setBaseUrl(window.location.origin)
  }, [])

  // Fetch tables
  useEffect(() => {
    if (!authenticated) return

    const fetchTables = async () => {
      try {
        const res = await fetch('/api/tables')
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
  }, [authenticated])

  const handlePrintAll = () => {
    window.print()
  }

  const handleDownloadSingle = (tableCode: string) => {
    const svg = document.getElementById(`qr-${tableCode}`)
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()
    
    img.onload = () => {
      canvas.width = 400
      canvas.height = 400
      ctx?.fillRect(0, 0, 400, 400)
      ctx!.fillStyle = 'white'
      ctx?.fillRect(0, 0, 400, 400)
      ctx?.drawImage(img, 50, 50, 300, 300)
      
      const link = document.createElement('a')
      link.download = `table-${tableCode}-qr.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    }
    
    img.crossOrigin = 'anonymous'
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
      {/* Header - hidden when printing */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3 print:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/staff/orders">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Coffee className="h-6 w-6 text-primary" />
              <span className="font-semibold text-lg text-foreground">ORDERLY</span>
              <Badge variant="secondary">QR Codes</Badge>
            </div>
          </div>
          <Button onClick={handlePrintAll} className="gap-2">
            <Printer className="h-4 w-4" />
            Print All
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="p-4 md:p-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : tables.length === 0 ? (
          <div className="text-center py-12">
            <Coffee className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No tables found</p>
          </div>
        ) : (
          <>
            <p className="text-muted-foreground mb-6 print:hidden">
              Print these QR codes and place them on each table. Diners can scan to access the menu and place orders.
            </p>
            
            {/* QR Code Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 print:grid-cols-2 print:gap-4">
              {tables.map((table) => (
                <Card 
                  key={table.id} 
                  className="print:break-inside-avoid print:shadow-none print:border-2"
                >
                  <CardHeader className="text-center pb-2">
                    <CardTitle className="text-2xl font-bold">
                      {table.display_name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center gap-4">
                    <div className="bg-white p-4 rounded-lg">
                      <QRCodeSVG
                        id={`qr-${table.code}`}
                        value={`${baseUrl}/r/rbrewery/t/${table.code}`}
                        size={180}
                        level="H"
                        includeMargin={false}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-foreground">
                        Scan to Order
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        R&apos;Brewery
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadSingle(table.code)}
                      className="gap-2 print:hidden"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>

      {/* Print styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 1cm;
          }
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  )
}
